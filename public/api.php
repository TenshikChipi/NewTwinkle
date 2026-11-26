<?php
declare(strict_types=1);

try {
    require dirname(__DIR__) . '/src/bootstrap.php';
    $action = $_GET['action'] ?? 'session';
    $method = $_SERVER['REQUEST_METHOD'];
    $reads = ['session', 'items', 'outfits', 'image'];
    $writes = ['register', 'login', 'logout', 'profile', 'item.save', 'item.delete', 'item.favorite', 'outfit.save', 'outfit.delete'];
    if (!in_array($action, array_merge($reads, $writes), true)) fail('Метод не найден.', 404);
    if (($method !== 'GET' || !in_array($action, $reads, true)) && ($method !== 'POST' || !in_array($action, $writes, true))) {
        header('Allow: ' . (in_array($action, $reads, true) ? 'GET' : 'POST'));
        fail('Метод запроса не поддерживается.', 405);
    }
    $data = [];
    if ($method === 'POST') {
        if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 6 * 1024 * 1024) fail('Максимальный размер запроса — 6 МБ.', 413);
        if (!hash_equals(csrf(), $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '')) fail('Сессия обновилась. Перезагрузите страницу и повторите действие.', 403);
        if (str_contains($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')) {
            try { $data = json_decode(file_get_contents('php://input'), true, 32, JSON_THROW_ON_ERROR); }
            catch (JsonException) { fail('Некорректный запрос.', 400); }
            if (!is_array($data) || array_is_list($data) && $data !== []) fail('Некорректный запрос.', 400);
        } else $data = $_POST;
    }
    if ($action === 'session') respond(['user' => current_user(), 'csrf' => csrf()]);
    if ($action === 'register' || $action === 'login') {
        rate_limit('auth-ip', $_SERVER['REMOTE_ADDR'] ?? 'unknown', 40);
        $email = mb_strtolower(field($data, 'email', 254));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Укажите корректный email.');
        rate_limit('auth-email', $email, 12);
        $password = $data['password'] ?? null;
        if (!is_string($password) || str_contains($password, "\0") || strlen($password) > 72 || strlen($password) < 1) fail('Пароль должен содержать не более 72 байт.');
        if ($action === 'register') {
            $name = field($data, 'name', 50, 2);
            if (mb_strlen($password) < 8) fail('Придумайте пароль минимум из 8 символов.');
            try { query('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)', [$name, $email, password_hash($password, PASSWORD_DEFAULT)]); }
            catch (PDOException $e) {
                if ($e->getCode() === '23000') fail('Не удалось создать аккаунт с этим email. Попробуйте войти.', 409);
                throw $e;
            }
            sign_in((int) db()->lastInsertId());
        } else {
            $user = query('SELECT * FROM users WHERE email = ?', [$email])->fetch();
            $hash = $user['password_hash'] ?? '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.';
            if (!password_verify($password, $hash) || !$user) fail('Неверный email или пароль.', 401);
            if (password_needs_rehash($hash, PASSWORD_DEFAULT)) query('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash($password, PASSWORD_DEFAULT), $user['id']]);
            sign_in((int) $user['id']);
        }
        respond(['user' => current_user(), 'csrf' => csrf()], $action === 'register' ? 201 : 200);
    }
    if ($action === 'logout') {
        $_SESSION = [];
        session_regenerate_id(true);
        respond(['user' => null, 'csrf' => csrf()]);
    }
    $user = require_user();
    $uid = (int) $user['id'];
    if ($action === 'profile') {
        $type = choice($data, 'color_type', ['spring', 'summer', 'autumn', 'winter']);
        query('UPDATE users SET color_type = ? WHERE id = ?', [$type, $uid]);
        respond(['user' => current_user()]);
    }
    if ($action === 'items') respond(['items' => items($uid)]);
    if ($action === 'image') {
        $id = record_id($_GET['id'] ?? null);
        $image = query('SELECT image FROM items WHERE id = ? AND user_id = ?', [$id, $uid])->fetchColumn();
        if (!$image) fail('Фото не найдено.', 404);
        header('Content-Type: image/webp');
        header('Content-Length: ' . strlen($image));
        header('Content-Disposition: inline; filename="item.webp"');
        echo $image;
        exit;
    }
    if ($action === 'item.save') {
        $id = empty($data['id']) ? null : record_id($data['id']);
        if ($id) own_item($id, $uid);
        elseif ((int) query('SELECT COUNT(*) FROM items WHERE user_id = ?', [$uid])->fetchColumn() >= 300) fail('В гардеробе уже 300 вещей. Удалите ненужные, чтобы добавить новые.');
        $name = field($data, 'name', 80);
        $category = choice($data, 'category', ['top', 'bottom', 'dress', 'outerwear', 'shoes', 'accessory']);
        $season = choice($data, 'season', ['all', 'spring', 'summer', 'autumn', 'winter']);
        $color = field($data, 'color', 7);
        if (!preg_match('/^#[0-9a-fA-F]{6}$/', $color)) fail('Выберите цвет вещи.');
        $image = uploaded_image();
        if ($id) {
            query('UPDATE items SET name = ?, category = ?, color = ?, season = ? WHERE id = ? AND user_id = ?', [$name, $category, $color, $season, $id, $uid]);
            if ($image !== null) query('UPDATE items SET image = ? WHERE id = ? AND user_id = ?', [$image, $id, $uid]);
        } else {
            query('INSERT INTO items (user_id, name, category, color, season, image) VALUES (?, ?, ?, ?, ?, ?)', [$uid, $name, $category, $color, $season, $image]);
            $id = (int) db()->lastInsertId();
        }
        respond(['id' => $id, 'items' => items($uid)]);
    }
    if ($action === 'item.delete' || $action === 'item.favorite') {
        $id = record_id($data['id'] ?? null);
        own_item($id, $uid);
        if ($action === 'item.delete') {
            db()->beginTransaction();
            query('DELETE FROM items WHERE id = ? AND user_id = ?', [$id, $uid]);
            query('DELETE FROM outfits WHERE user_id = ? AND NOT EXISTS (SELECT 1 FROM outfit_items WHERE outfit_id = outfits.id)', [$uid]);
            db()->commit();
        } else query('UPDATE items SET favorite = 1 - favorite WHERE id = ? AND user_id = ?', [$id, $uid]);
        respond(['items' => items($uid)]);
    }
    if ($action === 'outfits') {
        $outfits = query('SELECT id, name FROM outfits WHERE user_id = ? ORDER BY id DESC', [$uid])->fetchAll();
        foreach ($outfits as &$outfit) {
            $outfit['item_ids'] = array_map('intval', query('SELECT item_id FROM outfit_items WHERE outfit_id = ? ORDER BY position', [$outfit['id']])->fetchAll(PDO::FETCH_COLUMN));
        }
        respond(['outfits' => $outfits]);
    }
    if ($action === 'outfit.save') {
        $name = field($data, 'name', 80);
        $ids = $data['item_ids'] ?? null;
        if (!is_array($ids) || count($ids) < 2 || count($ids) > 8 || count(array_unique($ids, SORT_REGULAR)) !== count($ids)) fail('Выберите от 2 до 8 разных вещей.');
        $ids = array_map('record_id', $ids);
        foreach ($ids as $id) own_item($id, $uid);
        if ((int) query('SELECT COUNT(*) FROM outfits WHERE user_id = ?', [$uid])->fetchColumn() >= 100) fail('Сохранено уже 100 образов. Удалите ненужные.');
        db()->beginTransaction();
        query('INSERT INTO outfits (user_id, name) VALUES (?, ?)', [$uid, $name]);
        $id = (int) db()->lastInsertId();
        foreach ($ids as $pos => $itemId) query('INSERT INTO outfit_items (outfit_id, item_id, position) VALUES (?, ?, ?)', [$id, $itemId, $pos]);
        db()->commit();
        respond(['id' => $id], 201);
    }
    if ($action === 'outfit.delete') {
        $id = record_id($data['id'] ?? null);
        if (!query('DELETE FROM outfits WHERE id = ? AND user_id = ?', [$id, $uid])->rowCount()) fail('Образ не найден.', 404);
        respond(['ok' => true]);
    }
} catch (Throwable $e) {
    if (isset($uid) && db()->inTransaction()) db()->rollBack();
    error_log('Twinkle API: ' . $e->getMessage());
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo '{"error":"Не удалось выполнить запрос. Попробуйте ещё раз чуть позже."}';
}
