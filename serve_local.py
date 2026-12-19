"""Serve only the self-contained HTML to the local browser."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

HTML = Path(__file__).resolve().parent / 'delivery' / 'FinModel.html'

class Page(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.headers.get('Host') != f'127.0.0.1:{self.server.server_port}' or self.path != '/':
            self.send_error(404)
            return
        data = HTML.read_bytes()
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Frame-Options', 'DENY')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 0), Page) as server:
        url = f'http://127.0.0.1:{server.server_port}/'
        print('ФинМодель', url, '\nОставьте окно открытым. Для остановки нажмите Ctrl+C.', flush=True)
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
