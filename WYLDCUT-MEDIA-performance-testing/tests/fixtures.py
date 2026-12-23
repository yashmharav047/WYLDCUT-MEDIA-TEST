"""Serve local GitHub Pages assets to a browser in memory, including media ranges."""
import mimetypes
from pathlib import Path
from urllib.parse import urlparse

URL = 'https://local.test/WYLDCUT-MEDIA/'

def fixtures(page, root, requests):
    root = Path(root).resolve()
    def respond(route):
        request = route.request
        if not request.url.startswith(URL):
            route.abort()
            return
        name = urlparse(request.url[len(URL):]).path or 'index.html'
        path = (root / name).resolve()
        if not path.is_relative_to(root) or not path.is_file():
            return route.fulfill(status=404, body='Missing asset')
        data = path.read_bytes()
        mime = mimetypes.guess_type(name)[0] or 'application/octet-stream'
        headers = {'Accept-Ranges': 'bytes'}
        status = 200
        span = request.headers.get('range')
        if span and span.startswith('bytes='):
            start, end = span[6:].split('-')
            lo = int(start or 0)
            hi = min(int(end) if end else len(data)-1, len(data)-1)
            headers['Content-Range'] = f'bytes {lo}-{hi}/{len(data)}'
            status = 206
            data = data[lo:hi+1]
        requests.append((name, len(data)))
        route.fulfill(status=status, headers=headers, content_type=mime, body=data)
    page.route('**/*', respond)
