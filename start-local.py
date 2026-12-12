from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from functools import partial
import webbrowser

if __name__ == '__main__':
    directory = Path(__file__).resolve().parent
    handler = partial(SimpleHTTPRequestHandler, directory=str(directory))
    url = 'http://127.0.0.1:8765/index.html?hub=1'
    try:
        with ThreadingHTTPServer(('127.0.0.1', 8765), handler) as server:
            print('Open', url, '| Ctrl+C to stop', flush=True)
            webbrowser.open(url)
            server.serve_forever()
    except OSError as exc:
        print('Could not start local review:', exc)
        input('Press Enter to close.')
