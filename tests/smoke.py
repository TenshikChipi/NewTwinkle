#!/usr/bin/env python3
"""Integration checks against a disposable PHP server and SQLite database."""
import http.cookiejar
import json
import os
from pathlib import Path
import shutil
import socket
import sqlite3
import subprocess
import tempfile
import time
import urllib.error
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
checks = 0

def check(condition, message):
    global checks
    assert condition, message
    checks += 1
    print('PASS', message)

class Client:
    def __init__(self, base):
        self.base = base
        self.jar = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.jar))
        self.csrf = ''

    def call(self, action, data=None, *, token=True, files=None):
        headers = {}
        payload = None
        if data is not None:
            headers['X-CSRF-Token'] = self.csrf if token else 'invalid'
            if files:
                boundary = 'TwinkleSmokeBoundary'
                parts = []
                for key, value in data.items():
                    parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{key}"\r\n\r\n{value}\r\n'.encode())
                filename, mime, contents = files
                parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="photo"; filename="{filename}"\r\nContent-Type: {mime}\r\n\r\n'.encode() + contents + b'\r\n')
                parts.append(f'--{boundary}--\r\n'.encode())
                payload = b''.join(parts)
                headers['Content-Type'] = 'multipart/form-data; boundary=' + boundary
            else:
                payload = json.dumps(data).encode()
                headers['Content-Type'] = 'application/json'
        req = urllib.request.Request(self.base + '/api.php?action=' + action, payload, headers)
        try:
            response = self.opener.open(req)
        except urllib.error.HTTPError as error:
            response = error
        body = response.read()
        result = json.loads(body) if 'application/json' in response.headers.get('Content-Type', '') else body
        if isinstance(result, dict) and result.get('csrf'):
            self.csrf = result['csrf']
        return response.status, result, response.headers

with tempfile.TemporaryDirectory(prefix='twinkle-test-') as tmp:
    php = shutil.which('php')
    if not php:
        raise SystemExit('Install PHP 8.2+ first.')
    sock = socket.socket()
    sock.bind(('127.0.0.1', 0))
    port = sock.getsockname()[1]
    sock.close()
    base = f'http://127.0.0.1:{port}'
    env = dict(os.environ, TWINKLE_STORAGE=tmp)
    log = open(Path(tmp) / 'server.log', 'w+')
    server = subprocess.Popen([php, '-d', 'upload_max_filesize=5M', '-d', 'post_max_size=6M', '-S', f'127.0.0.1:{port}', '-t', 'public', 'router.php'], cwd=ROOT, env=env, stdout=log, stderr=log)
    try:
        a, b = Client(base), Client(base)
        for _ in range(50):
            try:
                status, result, headers = a.call('session')
                break
            except urllib.error.URLError:
                if server.poll() is not None:
                    raise RuntimeError('PHP server could not start')
                time.sleep(.1)
        else:
            raise RuntimeError('PHP server did not respond')
        check(status == 200 and result['user'] is None, 'anonymous session')
        check('HttpOnly' in headers['Set-Cookie'] and 'SameSite=Lax' in headers['Set-Cookie'], 'session cookie protections')
        check(a.call('items')[0] == 401, 'anonymous private data blocked')
        old_csrf = a.csrf
        credentials = {'name': 'Тестовый пользователь', 'email': 'smoke@example.test', 'password': 'Test-only-strong-2026'}
        check(a.call('register', credentials, token=False)[0] == 403, 'CSRF required for registration')
        status, result, _ = a.call('register', credentials)
        check(status == 201 and result['user']['name'] == credentials['name'], 'register and sign in')
        check(a.csrf != old_csrf, 'CSRF rotated on login')
        check(a.call('profile', {'color_type': 'summer'})[1]['user']['color_type'] == 'summer', 'save color palette')
        check(a.call('profile', {'color_type': 'invalid'})[0] == 422, 'palette validation')
        item = {'name': 'Лавандовый кардиган', 'category': 'outerwear', 'color': '#B7A1CE', 'season': 'spring'}
        status, result, _ = a.call('item.save', item)
        first = result['id']
        check(status == 200 and len(result['items']) == 1, 'create wardrobe item')
        check(a.call('item.save', {**item, 'color': '<script>'})[0] == 422, 'invalid color blocked')
        image = subprocess.check_output([php, '-r', '$im = imagecreatetruecolor(4, 4); imagepng($im);'])
        status, result, _ = a.call('item.save', {**item, 'name': 'Фото футболки', 'category': 'top'}, files=('item.png', 'image/png', image))
        check(status == 200, 'upload valid photo: ' + str(result.get('error', 'ok')))
        second = result['id']
        check(next(i for i in result['items'] if i['id'] == second)['has_image'], 'photo attached')
        status, body, headers = a.call(f'image&id={second}')
        check(status == 200 and headers['Content-Type'] == 'image/webp' and body[:4] == b'RIFF', 'image re-encoded and served privately')
        check(a.call('item.save', item, files=('bad.png', 'image/png', b'<?php echo 1;'))[0] == 422, 'disguised PHP upload rejected')
        check(a.call('item.save', item, files=('bad.svg', 'image/svg+xml', b'<svg xmlns="http://www.w3.org/2000/svg"></svg>'))[0] == 422, 'SVG upload rejected')
        status, result, _ = a.call('item.save', {**item, 'id': first, 'name': 'Обновлённый кардиган'})
        check(status == 200 and next(i for i in result['items'] if i['id'] == first)['name'] == 'Обновлённый кардиган', 'edit own item')
        check(next(i for i in a.call('item.favorite', {'id': first})[1]['items'] if i['id'] == first)['favorite'], 'save favorite')
        status, result, _ = a.call('outfit.save', {'name': 'На прогулку', 'item_ids': [first, second]})
        outfit = result['id']
        check(status == 201, 'save outfit')
        check(a.call('outfits')[1]['outfits'][0]['item_ids'] == [first, second], 'outfit items persist in order')
        check(a.call('outfit.save', {'name': 'Bad', 'item_ids': [first, first]})[0] == 422, 'duplicate outfit items rejected')
        b.call('session')
        check(b.call('register', {**credentials, 'email': 'other@example.test'})[0] == 201, 'second account')
        check(b.call('items')[1]['items'] == [], 'wardrobes isolated')
        check(b.call(f'image&id={second}')[0] == 404, 'other account photo blocked')
        check(b.call('item.save', {**item, 'id': first})[0] == 404, 'other account edit blocked')
        check(b.call('item.delete', {'id': first})[0] == 404, 'other account delete blocked')
        check(b.call('outfit.save', {'name': 'Bad', 'item_ids': [first, second]})[0] == 404, 'other account outfit items blocked')
        check(b.call('outfit.delete', {'id': outfit})[0] == 404, 'other account outfit deletion blocked')
        check(a.call('logout', {})[0] == 200 and a.call('items')[0] == 401, 'logout revokes private access')
        check(a.call('login', {**credentials, 'password': 'incorrect'})[0] == 401, 'wrong password rejected')
        check(a.call('login', credentials)[0] == 200, 'login after logout')
        check(len(a.call('items')[1]['items']) == 2 and a.call('session')[1]['user']['color_type'] == 'summer', 'data persists after login')
        check(a.call('item.delete', {'id': first})[0] == 200 and a.call('outfits')[1]['outfits'][0]['item_ids'] == [second], 'deletion updates saved outfits')
        a.call('item.delete', {'id': second})
        check(a.call('outfits')[1]['outfits'] == [], 'empty outfits cleaned up')
        for path in ['/storage/twinkle.sqlite', '/src/bootstrap.php', '/.git/config', '/assets/../../src/bootstrap.php']:
            try:
                response = urllib.request.urlopen(base + path)
                status = response.status
            except urllib.error.HTTPError as error:
                status = error.code
            check(status == 404, 'private path blocked: ' + path)
        connection = sqlite3.connect(Path(tmp) / 'twinkle.sqlite')
        stored = connection.execute('SELECT password_hash FROM users WHERE email = ?', (credentials['email'],)).fetchone()[0]
        check(stored != credentials['password'] and stored.startswith('$'), 'password stored as hash')
        connection.close()
        for _ in range(13):
            status, _, _ = b.call('login', {'email': 'throttled@example.test', 'password': 'incorrect'})
        check(status == 429, 'login rate limit')
        print(f'\n{checks} checks passed.')
    finally:
        server.terminate()
        server.wait(timeout=5)
        log.close()
