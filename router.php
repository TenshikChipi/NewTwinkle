<?php
declare(strict_types=1);
// Local development only. Production document root must be public/.
$public = realpath(__DIR__ . '/public');
$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/');
$file = realpath($public . ($path === '/' ? '/index.html' : $path));
if (!$file || !str_starts_with($file, $public . DIRECTORY_SEPARATOR) || !is_file($file)
    || str_starts_with(basename($file), '.') || str_contains($path, '/.')) {
    http_response_code(404);
    echo 'Страница не найдена';
    return true;
}
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: strict-origin-when-cross-origin');
if ($file === $public . '/api.php') {
    require $file;
    return true;
}
return false;
