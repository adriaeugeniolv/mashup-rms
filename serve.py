"""Servidor local do mashup em http://localhost:8080, sem cache no navegador
(cada recarga já traz o que o build.py acabou de gerar).

Uso (na pasta mashup):  python serve.py
"""
import functools
import http.server
import os


class SemCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


if __name__ == '__main__':
    pasta = os.path.dirname(os.path.abspath(__file__))
    handler = functools.partial(SemCache, directory=pasta)
    servidor = http.server.ThreadingHTTPServer(('127.0.0.1', 8080), handler)
    print('Mashup em http://localhost:8080 (Ctrl+C para parar)')
    servidor.serve_forever()
