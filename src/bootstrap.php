<?php
declare(strict_types=1);

function respond(array $data, int $status = 200): never {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    exit;
}
function fail(string $message, int $status = 422): never {
    respond(['error' => $message], $status);
}
function db(): PDO {
    static $db;
    if ($db) return $db;
    $dir = getenv('TWINKLE_STORAGE') ?: dirname(__DIR__) . '/storage';
    if (!is_dir($dir) && !mkdir($dir, 0700, true)) throw new RuntimeException('Storage unavailable');
    $db = new PDO('sqlite:' . $dir . '/twinkle.sqlite', null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $db->exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;');
    $db->exec('CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL, color_type TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS items (
        id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name TEXT NOT NULL, category TEXT NOT NULL, color TEXT NOT NULL, season TEXT NOT NULL,
        favorite INTEGER NOT NULL DEFAULT 0, image BLOB,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS outfits (
        id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS outfit_items (
        outfit_id INTEGER NOT NULL REFERENCES outfits(id) ON DELETE CASCADE,
        item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
        position INTEGER NOT NULL, PRIMARY KEY (outfit_id, item_id)
    );
    CREATE TABLE IF NOT EXISTS rate_limits (
        key TEXT PRIMARY KEY, attempts INTEGER NOT NULL, reset_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS items_owner ON items(user_id);
    CREATE INDEX IF NOT EXISTS outfits_owner ON outfits(user_id);');
    return $db;
}
function query(string $sql, array $args = []): PDOStatement {
    $stmt = db()->prepare($sql);
    $stmt->execute($args);
    return $stmt;
}
function csrf(): string {
    return $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
}
function current_user(): ?array {
    if (!isset($_SESSION['user_id'])) return null;
    return query('SELECT id, name, email, color_type FROM users WHERE id = ?', [$_SESSION['user_id']])->fetch() ?: null;
}
function require_user(): array {
    return current_user() ?? fail('Войдите в аккаунт, чтобы сохранить гардероб.', 401);
}
function sign_in(int $id): void {
    session_regenerate_id(true);
    $_SESSION = ['user_id' => $id, 'csrf' => bin2hex(random_bytes(32)), 'last_seen' => time()];
}
function field(array $data, string $key, int $max, int $min = 1): string {
    $value = $data[$key] ?? '';
    if (!is_string($value)) fail('Некорректное значение: ' . $key);
    $value = trim($value);
    if (mb_strlen($value) < $min || mb_strlen($value) > $max) fail('Проверьте поле «' . $key . '»: от ' . $min . ' до ' . $max . ' символов.');
    return $value;
}
function choice(array $data, string $key, array $allowed): string {
    $value = $data[$key] ?? '';
    if (!in_array($value, $allowed, true)) fail('Выберите значение поля «' . $key . '».');
    return $value;
}
function record_id(mixed $id): int {
    if (filter_var($id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]) === false) fail('Некорректный идентификатор.');
    return (int) $id;
}
function rate_limit(string $scope, string $identity, int $max): void {
    $key = hash('sha256', $scope . ':' . $identity);
    $now = time();
    query('DELETE FROM rate_limits WHERE reset_at < ?', [$now]);
    query('INSERT INTO rate_limits (key, attempts, reset_at) VALUES (?, 1, ?)
        ON CONFLICT(key) DO UPDATE SET attempts = attempts + 1', [$key, $now + 900]);
    if ((int) query('SELECT attempts FROM rate_limits WHERE key = ?', [$key])->fetchColumn() > $max) {
        header('Retry-After: 900');
        fail('Слишком много попыток. Попробуйте через 15 минут.', 429);
    }
}
function own_item(int $id, int $userId): array {
    return query('SELECT id, name, category, color, season, favorite FROM items WHERE id = ? AND user_id = ?', [$id, $userId])->fetch()
        ?: fail('Вещь не найдена.', 404);
}
function items(int $userId): array {
    $rows = query('SELECT id, name, category, color, season, favorite, image IS NOT NULL AS has_image FROM items WHERE user_id = ? ORDER BY id DESC', [$userId])->fetchAll();
    foreach ($rows as &$row) {
        $row['favorite'] = (bool) $row['favorite'];
        $row['has_image'] = (bool) $row['has_image'];
    }
    return $rows;
}
function uploaded_image(): ?string {
    $file = $_FILES['photo'] ?? null;
    if (!$file || $file['error'] === UPLOAD_ERR_NO_FILE) return null;
    if ($file['error'] !== UPLOAD_ERR_OK) fail('Фото не загрузилось. Максимальный размер — 5 МБ.');
    if ($file['size'] > 5 * 1024 * 1024 || !is_uploaded_file($file['tmp_name'])) fail('Фото должно быть меньше 5 МБ.');
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    if (!in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)) fail('Выберите фото в формате JPG, PNG или WebP.');
    $size = @getimagesize($file['tmp_name']);
    if (!$size || $size[0] > 6000 || $size[1] > 6000 || $size[0] * $size[1] > 16000000) fail('Слишком большое разрешение. Уменьшите фото до 16 мегапикселей.');
    $image = @imagecreatefromstring(file_get_contents($file['tmp_name']));
    if (!$image) fail('Не удалось прочитать фото. Выберите другое.');
    // Normalize orientation before dropping EXIF and all other original metadata.
    if ($mime === 'image/jpeg' && function_exists('exif_read_data')) {
        $orientation = (int) (@exif_read_data($file['tmp_name'])['Orientation'] ?? 1);
        if (in_array($orientation, [2, 4, 5, 7], true)) imageflip($image, IMG_FLIP_HORIZONTAL);
        $angle = match ($orientation) { 3, 4 => 180, 5, 6 => -90, 7, 8 => 90, default => 0 };
        if ($angle) $image = imagerotate($image, $angle, 0);
    }
    if (max(imagesx($image), imagesy($image)) > 1200) {
        $ratio = 1200 / max(imagesx($image), imagesy($image));
        $image = imagescale($image, max(1, (int) (imagesx($image) * $ratio)), max(1, (int) (imagesy($image) * $ratio)));
    }
    ob_start();
    imagewebp($image, null, 84);
    return ob_get_clean();
}

header('Cache-Control: no-store, private');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: same-origin');
ini_set('display_errors', '0');
ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
$storage = getenv('TWINKLE_STORAGE') ?: dirname(__DIR__) . '/storage';
if (!is_dir($storage . '/sessions')) mkdir($storage . '/sessions', 0700, true);
session_save_path($storage . '/sessions');
session_name('twinkle_session');
session_set_cookie_params([
    'lifetime' => 0, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax',
    'secure' => getenv('TWINKLE_SECURE_COOKIES') === '1' || (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off'),
]);
session_start();
if (isset($_SESSION['last_seen']) && time() - $_SESSION['last_seen'] > 7200) {
    $_SESSION = [];
    session_regenerate_id(true);
}
$_SESSION['last_seen'] = time();
