import type { Lesson } from '../../engine/types'
import type { Dispatch, Endpoint } from '../../engine/dispatch'
import { task } from '../task'

const stops: Endpoint[] = [
  { method: 'GET', path: '/stop/<int:n>', name: 'lookup', read: 'number', reply: 'Stop' },
]
const search: Endpoint = { method: 'GET', path: '/find', name: 'find', read: 'args', reply: 'Seeking' }
const booking: Endpoint = {
  method: 'POST',
  path: '/reserve',
  name: 'reserve',
  read: 'form',
  reply: 'Booked',
}
export const routes: Lesson = {
  id: 'routes',
  version: 1,
  minutes: 9,
  afterFeedback: {
    id: 'editor',
    reason: 'This time the server stays fixed. How can a request reach the right handler?',
  },
  steps: [
    task<Dispatch>({
      id: 'ring',
      role: 'explore',
      title: 'Can you ring the bell?',
      prompt:
        'A web page sent GET /ring to a server. The server replied 405. Try a different method or path in the browser controls. Reach ring() and get Rang back.',
      activity: {
        kind: 'dispatch',
        mode: 'send',
        word: 'Bell',
        routes: [
          { method: 'GET', path: '/show', name: 'show', read: 'fixed', reply: 'Ready' },
          { method: 'POST', path: '/ring', name: 'ring', read: 'fixed', reply: 'Rang' },
        ],
        starter: 'GET /ring none',
        sample: 'POST /ring none',
        fields: [0, 1],
        goal: { name: 'ring', body: 'Rang' },
      },
      action: 'Check request',
      hint: 'A request carries a method like GET and a path like /show. Which part of the request already matches the @app line above ring?',
      guide: 'The path is /ring. The other part of the route says post. Match both.',
      worked:
        'Send POST /ring. Flask calls ring() on the server. The response has status 200 and text Rang.',
      insight: 'The server found the function',
      explain:
        'The browser sends an HTTP request. Flask matches the method and path to a Python function, called a view or handler. The server sends its result back in a response. The browser never needs the Python code.',
    }),
    task<Dispatch>({
      id: 'stop',
      role: 'guide',
      title: 'A stop of your choice',
      prompt:
        'The route has a gap named n for a whole number. Try a few paths. Use the same handler to look up stop 8 and get Stop 8 back.',
      activity: {
        kind: 'dispatch',
        mode: 'send',
        routes: stops,
        word: 'Trip',
        starter: 'GET /stop/eight none',
        sample: 'GET /stop/8 none',
        fields: [1],
        goal: { name: 'lookup', body: 'Stop 8' },
      },
      action: 'Check request',
      hint: 'The angle brackets describe the part you replace with digits.',
      guide: 'Keep /stop/ and put the number after the final slash. No query is needed.',
      worked: 'GET /stop/8 reaches lookup(8).',
      insight: 'Part of the path became a number',
      explain:
        'The <int:n> converter matches digits here and passes an integer as n. A word like eight does not fit, so this app finds no route and answers 404. The same handler can serve many stops.',
    }),
    task<Dispatch>({
      id: 'seat',
      role: 'guide',
      title: 'Where did the name go?',
      prompt:
        'The request reaches reserve(), but it replies Booked missing. Find where the server looks for the item. Send Lark so the response says Booked Lark.',
      activity: {
        kind: 'dispatch',
        mode: 'send',
        word: 'Lark',
        routes: [booking],
        starter: 'POST /reserve args',
        sample: 'POST /reserve form',
        fields: [2],
        goal: { name: 'reserve', body: 'Booked Lark' },
      },
      action: 'Check request',
      hint: 'Watch where item=Lark appears in the browser request as you change the control.',
      guide:
        'The text after ? is the URL query, read through request.args. This function uses request.form to read a submitted form body.',
      worked: 'Choose Form body. The POST now carries item=Lark there.',
      insight: 'A successful status can still hide missing data',
      explain:
        'Finding a route and reading a field are separate steps. Both replies have status 200. Only the second contains the intended value. This sample returns words without making a real reservation.',
    }),
    task<Dispatch>({
      id: 'shout',
      role: 'challenge',
      title: 'Repair the announcement',
      prompt:
        'The browser is fixed. Repair the server so this request reaches shout() and replies Heard Gold. The sender put two different colours in the request. Read the intended one.',
      activity: {
        kind: 'dispatch',
        mode: 'repair',
        request: { method: 'POST', path: '/shout', query: 'Blue', form: 'Gold' },
        routes: [{ method: 'GET', path: '/quiet', name: 'shout', read: 'args', reply: 'Heard' }],
        starter: 'GET /quiet args',
        sample: 'POST /shout form',
        goal: { name: 'shout', body: 'Heard Gold' },
      },
      action: 'Check handler',
      hint: 'First make the route match. Then look at which colour appears after ? and which appears in the body.',
      guide: 'Match POST and /shout on the decorator. Use the field collection that received Gold.',
      worked: 'Use @app.post("/shout") and read request.form.get("item", "missing").',
      insight: 'You repaired the receiving end',
      explain:
        'The path does not include the query. Flask calls the view for POST /shout. It can then read either source. Reading the form body gives Gold while the query still holds Blue.',
    }),
  ],
  reviews: [
    task<Dispatch>({
      id: 'parameter',
      title: 'A number in disguise',
      prompt:
        'The stop display receives a path with leading zeros. Predict the status and the exact successful text. The handler converts its integer back to text.',
      activity: {
        kind: 'dispatch',
        mode: 'predict',
        routes: stops,
        request: { method: 'GET', path: '/stop/012' },
      },
      action: 'Trace request',
      hint: 'Check whether every character in the number segment is a digit.',
      guide:
        'The converter passes the integer 12 to lookup. str writes that integer in its usual decimal form.',
      worked: 'Enter 200 Stop 12.',
      insight: 'The route converted the input',
      explain:
        'Leading zeros in this path do not survive the integer conversion. Treating an identifier as a number can lose information if those zeros matter.',
    }),
    task<Dispatch>({
      id: 'wrong-method',
      title: 'A page that exists',
      prompt:
        'Predict the status for this request. If it succeeds, include its reply. A value in the URL may be a distraction.',
      activity: {
        kind: 'dispatch',
        mode: 'predict',
        routes: [search, booking],
        request: { method: 'POST', path: '/find', query: 'Shell' },
      },
      action: 'Trace request',
      hint: 'Check the path without its query first.',
      guide: 'There is a /find route, but it only handles GET among these two methods.',
      worked: 'Enter 405.',
      insight: 'The server recognises the path',
      explain:
        'The method is not allowed on that path. The presence of an item in the query does not turn a POST into a GET. Neither function runs.',
    }),
    task<Dispatch>({
      id: 'editor',
      title: 'Who receives this note?',
      prompt:
        'Without changing either handler, send a request that reaches find() and returns Seeking Kite. Notice what happens if you send the right data to the other path.',
      activity: {
        kind: 'dispatch',
        mode: 'send',
        routes: [booking, search],
        word: 'Kite',
        starter: 'POST /reserve form',
        sample: 'GET /find args',
        goal: { name: 'find', body: 'Seeking Kite' },
      },
      action: 'Check request',
      hint: 'The browser chooses a path, method and location for the word.',
      guide: 'find() handles GET on /find. It reads the collection of values that follow ? in the URL.',
      worked: 'Use GET, /find and URL query.',
      insight: 'The data and route agree',
      explain:
        'This handler expects a query field called item. The form at the other endpoint uses the same field name for a different purpose.',
    }),
    task<Dispatch>({
      id: 'literally',
      title: 'A named stop',
      prompt:
        'These two routes are all the server knows. Predict the status and any successful text for /stop/bay.',
      activity: {
        kind: 'dispatch',
        mode: 'predict',
        routes: [
          ...stops,
          { method: 'GET', path: '/bay', name: 'bay', read: 'fixed', reply: 'Welcome' },
        ],
        request: { method: 'GET', path: '/stop/bay' },
      },
      action: 'Trace request',
      hint: 'Read each route as a complete pattern.',
      guide: 'The digits converter cannot capture bay. The other route has only one segment, /bay.',
      worked: 'Enter 404.',
      insight: 'Neither complete path fits',
      explain:
        'Having a familiar word in the path is insufficient. No pattern fits, so changing just the method would still leave this path unmatched.',
    }),
  ],
  takeaway:
    'You can follow an HTTP request into a Flask handler and diagnose a mismatch in its method, path or data.',
  bridge: 'After the server sends a reply, what will it remember about the next visit?',
  deeper:
    'GET is intended for retrieving information. Forms can use POST to submit data for processing. This small model focuses on those two methods, literal paths, one integer converter and simple text replies. Flask also supports other methods, redirects, error handlers and much richer responses. A real application must validate inputs before using them.',
}
