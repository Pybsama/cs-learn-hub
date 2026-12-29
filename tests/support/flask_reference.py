"""Test-only local fixtures. The Flask client does not listen on any port."""
import json
import sys

from flask import Flask, request


def make_view(route):
    def view(**params):
        reply = route["reply"]
        source = route["read"]
        if source == "number":
            reply += " " + str(params["n"])
        elif source in ("args", "form"):
            data = request.args if source == "args" else request.form
            reply += " " + data.get("item", "missing")
        return reply, {"X-View": request.endpoint}

    return view


def dispatch(case):
    app = Flask(__name__, static_folder=None)
    app.testing = True
    for route in case["routes"]:
        app.add_url_rule(route["path"], route["name"], make_view(route), methods=[route["method"]])
    client = app.test_client()
    records = []
    for visit in case["requests"]:
        query = {"item": visit["query"]} if "query" in visit else {}
        body = {"item": visit["form"]} if "form" in visit else {}
        response = client.open(visit["path"], method=visit["method"], query_string=query, data=body)
        records.append([response.status_code, response.headers.get("X-View", ""),
                        response.text if response.status_code == 200 else ""])
    return records


def visits(case):
    from flask import session
    import os
    import sqlite3
    app = Flask(__name__, static_folder=None)
    app.testing = True
    app.secret_key = os.urandom(32)
    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE settings (id INTEGER PRIMARY KEY, value TEXT)")
    for pos, field in enumerate(case["fields"]):
        db.execute("INSERT INTO settings VALUES (?, ?)", (pos, field["initial"]))
    plan = case["plan"].split()

    @app.route("/setting/<int:key>", methods=["GET", "POST"])
    def setting(key):
        initial = case["fields"][key]["initial"]
        setting_key = str(key)
        if plan[key] == "session":
            if request.method == "POST":
                session[setting_key] = request.form["value"]
            return session.get(setting_key, initial)
        if plan[key] == "shared":
            if request.method == "POST":
                db.execute("UPDATE settings SET value = ? WHERE id = ?", (request.form["value"], key))
                db.commit()
            return db.execute("SELECT value FROM settings WHERE id = ?", (key,)).fetchone()[0]
        return request.form.get("value", initial)

    clients = [app.test_client(), app.test_client()]
    replies = []
    for row in case["trips"]:
        owner, index, value, fresh = (row + [None, None])[:4]
        if fresh:
            clients[owner] = app.test_client()
        path = f"/setting/{index}"
        client = clients[owner]
        reply = client.get(path) if value is None else client.post(path, data={"value": value})
        replies.append(reply.text)
    db.close()
    return replies


def render(case):
    import sqlite3
    from flask import render_template
    from jinja2 import DictLoader
    app = Flask(__name__, static_folder=None)
    app.testing = True
    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE cards (id INTEGER PRIMARY KEY, title TEXT, room TEXT)")
    for index, pair in enumerate(case["rows"], 1):
        db.execute("INSERT INTO cards VALUES (?, ?, ?)", (index, *pair))

    def read(key):
        return db.execute("SELECT title, room FROM cards WHERE id = ?", (key,)).fetchone()

    app.jinja_loader = DictLoader({"card.html": case["template"]})

    @app.post("/posters/<int:key>")
    def view(key):
        original, room = read(key)
        draft = request.form["title"].strip()
        operation, selected = case["plan"].split()
        if operation == "save":
            db.execute("UPDATE cards SET title=? WHERE id=?", (draft, key))
            db.commit()
        title = {"before": original, "draft": draft, "current": read(key)[0]}[selected]
        return render_template("card.html", title=title, room=room)

    response = app.test_client().post(f'/posters/{case["id"]}', data={"title": case["submitted"]})
    rows = db.execute("SELECT title, room FROM cards ORDER BY id").fetchall()
    db.close()
    return [response.text, rows]


checks = {"dispatch": dispatch, "visits": visits, "render": render}
source = json.load(sys.stdin)
json.dump([checks[source["kind"]](case) for case in source["cases"]], sys.stdout)
