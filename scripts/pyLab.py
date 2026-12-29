"""Run trusted curriculum snippets for the offline Python table, never learner drafts."""

import ast
import contextlib
import csv
import inspect
import io
import json
import os
import random
import re
import sys
import tempfile
import traceback

CSV_READER = type(csv.reader([]))


class Steps(ast.NodeTransformer):
    """Collect loop items, conditions, assignments and results in execution order."""

    def record(self, node, action, value=None):
        call = ast.Call(
            func=ast.Name(id="__hub_step__", ctx=ast.Load()),
            args=[ast.Constant(node.lineno), ast.Constant(action), value or ast.Constant(None)],
            keywords=[],
        )
        return ast.copy_location(call, node)

    def visit(self, node):
        self.generic_visit(node)
        if isinstance(node, (ast.If, ast.While)):
            node.test = self.record(node, "test", node.test)
        elif isinstance(node, (ast.For, ast.ExceptHandler)):
            event = "item" if isinstance(node, ast.For) else "catch"
            node.body.insert(0, ast.Expr(self.record(node, event)))
        elif isinstance(node, (ast.Return, ast.Yield)):
            event = "return" if isinstance(node, ast.Return) else "yield"
            node.value = self.record(node, event, node.value)
        elif isinstance(node, (ast.Break, ast.Continue, ast.Assert, ast.Raise)):
            event = type(node).__name__.lower()
            return [ast.Expr(self.record(node, event)), node]
        elif isinstance(node, (ast.Assign, ast.AugAssign, ast.AnnAssign)):
            return [node, ast.Expr(self.record(node, "store"))]
        elif isinstance(node, ast.Expr) and isinstance(node.value, ast.Call):
            return [node, ast.Expr(self.record(node, "run"))]
        return node


def shown(value):
    # Keep small data values visible, omitting modules and addresses.
    if value is None or isinstance(value, (bool, int, float, str, tuple, list, dict)):
        text = repr(value)
    elif isinstance(value, re.Match):
        text = f"match for {value.group(0)!r}"
    elif isinstance(value, io.StringIO):
        text = "closed" if value.closed else f"cursor at {value.tell()}"
    elif isinstance(value, CSV_READER):
        text = "CSV reader"
    elif isinstance(value, (filter, map)):
        text = f"{type(value).__name__} iterator"
    elif inspect.isgenerator(value):
        state = inspect.getgeneratorstate(value).split("_", 1)[1].lower()
        text = f"generator ({state})"
    elif type(value).__module__ == "__main__" and hasattr(value, "__dict__"):
        text = type(value).__name__ + " instance"
    else:
        return None
    if " at 0x" in text:
        return None
    return text if len(text) <= 96 else text[:95] + "…"


def observe(source, steps=None):
    stream = io.StringIO()
    failure = None

    def output():
        text = stream.getvalue()
        return text[:-1] if text.endswith("\n") else text

    def snapshot(line, event, value):
        frame = sys._getframe(1)
        scope = frame.f_code.co_name
        visible = {}
        for key, item in frame.f_locals.items():
            if key.startswith("__"):
                continue
            if type(item).__module__ == "__main__" and getattr(item, "__dict__", None):
                for name, field in vars(item).items():
                    visible[f"{key}.{name}"] = shown(field)
            else:
                visible[key] = shown(item)
        values = {k: v for k, v in visible.items() if v is not None}
        row = [line, "program" if scope == "<module>" else scope, values, output(), event]
        if event == "test":
            value = bool(value)
        if event in ("test", "return", "yield"):
            row.append(shown(value) or type(value).__name__)
        if event == "catch":
            row.append(sys.exc_info()[0].__name__)
        steps.append(row)
        return value

    # A file exercise can reuse a filename across cases without inheriting data.
    home = os.getcwd()
    with tempfile.TemporaryDirectory() as folder, contextlib.redirect_stdout(stream):
        os.chdir(folder)
        try:
            env = {"__name__": "__main__"}
            if steps is not None:
                source = ast.fix_missing_locations(Steps().visit(ast.parse(source)))
                env["__hub_step__"] = snapshot
            exec(compile(source, "lesson.py", "exec"), env)
        except (Exception, SystemExit) as error:
            # Wrong choices may fail. Only include the class and last learner-visible line.
            lines = [
                frame.lineno
                for frame in traceback.extract_tb(error.__traceback__)
                if frame.filename == "lesson.py"
            ]
            line = error.lineno if isinstance(error, SyntaxError) else lines[-1]
            failure = {"error": type(error).__name__, "line": line}
        finally:
            os.chdir(home)
    if len(output()) > 1000:
        raise ValueError("Keep the output of every case under 1000 characters.")
    return {**failure, "output": output()} if failure else output()


def compare(source, predict):
    # Every case runs unmodified first. Check all replays against that printout.
    result = observe(source)
    if not predict or not isinstance(result, str):
        return {"result": result}
    steps = []
    # The sample lesson predicts facts about any draw. Keep a reproducible
    # illustration in its replay and verify it against an independent draw.
    state = random.getstate()
    random.seed(0)
    replay = observe(source, steps)
    random.setstate(state)
    if replay != result or not steps or steps[-1][3] != result:
        raise ValueError("Recorded steps disagree with the original Python output.\n" + source)
    return {"result": result, "steps": steps}


json.dump([compare(*entry) for entry in json.load(sys.stdin)], sys.stdout)
