"""Servidor local para desenvolvimento e QA (porta 4352; 4321, 4330, 4340, 4391 e 4410 são de outros projetos).

O `python -m http.server` derruba conexões em paralelo e as imagens somem nas
capturas do Chrome headless; com ThreadingHTTPServer e fila alta isso não acontece.
"""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import functools

ROOT = Path(__file__).resolve().parent.parent


class Server(ThreadingHTTPServer):
    request_queue_size = 128
    daemon_threads = True


handler = functools.partial(SimpleHTTPRequestHandler, directory=str(ROOT))
Server(("127.0.0.1", 4352), handler).serve_forever()
