<?php

declare(strict_types=1);

namespace App\Controllers;

use App\AiClient;
use App\AuthMiddleware;
use App\CacheInvalidator;
use App\Database;
use App\HadithSearchHelper;
use App\Response;
use PDO;
use RuntimeException;

final class AdminController
{
    // ---- Hadiths ----

    public static function createHadith(): void
    {
        $body = self::body();
        $required = ['content', 'narrator', 'source'];
        foreach ($required as $field) {
            if (empty(trim($body[$field] ?? ''))) {
                Response::error("$field alanı zorunludur");
            }
        }

        $stmt = Database::connection()->prepare(
            'INSERT INTO hadiths (content, narrator, source, source_raw, explanation, category_id, narrator_id)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        $source = trim($body['source']);
        $explanation = isset($body['explanation']) ? trim((string) $body['explanation']) : '';
        $stmt->execute([
            trim($body['content']),
            trim($body['narrator']),
            $source,
            $source,
            $explanation !== '' ? $explanation : null,
            isset($body['category_id']) ? (int) $body['category_id'] : null,
            isset($body['narrator_id']) ? (int) $body['narrator_id'] : null,
        ]);

        $id = (int) Database::connection()->lastInsertId();
        self::recalcCategoryCount(isset($body['category_id']) ? (int) $body['category_id'] : null);
        CacheInvalidator::hadiths();

        Response::json(['id' => $id], 201);
    }

    public static function updateHadith(array $params): void
    {
        $id = (int) $params['id'];
        $body = self::body();

        $pdo = Database::connection();
        $old = $pdo->prepare('SELECT category_id FROM hadiths WHERE id = ?');
        $old->execute([$id]);
        $oldRow = $old->fetch();
        if (!$oldRow) {
            Response::error('Hadis bulunamadı', 404);
        }

        $fields = [];
        $values = [];
        foreach (['content', 'narrator', 'source'] as $f) {
            if (array_key_exists($f, $body)) {
                $fields[] = "$f = ?";
                $values[] = trim((string) $body[$f]);
            }
        }
        if (array_key_exists('source', $body)) {
            $fields[] = 'source_raw = ?';
            $values[] = trim((string) $body['source']);
        }
        if (array_key_exists('explanation', $body)) {
            $explanation = trim((string) $body['explanation']);
            $fields[] = 'explanation = ?';
            $values[] = $explanation !== '' ? $explanation : null;
        }
        foreach (['category_id', 'narrator_id'] as $f) {
            if (array_key_exists($f, $body)) {
                $fields[] = "$f = ?";
                $values[] = $body[$f] !== null ? (int) $body[$f] : null;
            }
        }

        if ($fields === []) {
            Response::error('Güncellenecek alan yok');
        }

        $values[] = $id;
        $pdo->prepare('UPDATE hadiths SET ' . implode(', ', $fields) . ' WHERE id = ?')->execute($values);

        self::recalcCategoryCount($oldRow['category_id'] ? (int) $oldRow['category_id'] : null);
        if (isset($body['category_id'])) {
            self::recalcCategoryCount((int) $body['category_id']);
        }

        CacheInvalidator::hadiths();

        Response::json(['message' => 'Hadis güncellendi']);
    }

    public static function deleteHadith(array $params): void
    {
        $id = (int) $params['id'];
        $pdo = Database::connection();
        $old = $pdo->prepare('SELECT category_id FROM hadiths WHERE id = ?');
        $old->execute([$id]);
        $oldRow = $old->fetch();

        $pdo->prepare('DELETE FROM hadiths WHERE id = ?')->execute([$id]);
        if ($oldRow) {
            self::recalcCategoryCount($oldRow['category_id'] ? (int) $oldRow['category_id'] : null);
        }

        CacheInvalidator::hadiths();

        Response::json(['message' => 'Hadis silindi']);
    }

    public static function listHadiths(): void
    {
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $pageSize = min(200, max(1, (int) ($_GET['pageSize'] ?? 50)));
        $offset = ($page - 1) * $pageSize;
        $idFilter = isset($_GET['id']) && $_GET['id'] !== '' ? (int) $_GET['id'] : null;
        $query = trim($_GET['q'] ?? '');

        $pdo = Database::connection();
        $where = [];
        $params = [];

        if ($idFilter !== null && $idFilter > 0) {
            $where[] = 'id = ?';
            $params[] = $idFilter;
        } elseif ($query !== '') {
            [$searchWhere, $searchParams] = HadithSearchHelper::buildFilter($query, '', $pdo);
            $where[] = $searchWhere;
            $params = array_merge($params, $searchParams);
        }

        $whereSql = $where !== [] ? 'WHERE ' . implode(' AND ', $where) : '';

        $countStmt = $pdo->prepare("SELECT COUNT(*) FROM hadiths $whereSql");
        $countStmt->execute($params);
        $count = (int) $countStmt->fetchColumn();

        $stmt = $pdo->prepare("SELECT * FROM hadiths $whereSql ORDER BY id DESC LIMIT ? OFFSET ?");
        $bindIndex = 1;
        foreach ($params as $param) {
            $stmt->bindValue($bindIndex++, $param);
        }
        $stmt->bindValue($bindIndex++, $pageSize, PDO::PARAM_INT);
        $stmt->bindValue($bindIndex, $offset, PDO::PARAM_INT);
        $stmt->execute();

        Response::json(['hadiths' => $stmt->fetchAll(), 'count' => $count]);
    }

    /**
     * AI ile hadis aciklamasi taslagi uretir. Hicbir sey DB'ye yazilmaz;
     * yalnizca taslak doner, admin onaylayip kaydedince yayinlanir.
     */
    public static function generateExplanation(): void
    {
        $body = self::body();
        $content = trim((string) ($body['content'] ?? ''));
        $narrator = trim((string) ($body['narrator'] ?? ''));
        $source = trim((string) ($body['source'] ?? ''));

        if ($content === '') {
            Response::error('Aciklama uretmek icin hadis metni gereklidir');
        }

        try {
            $explanation = (new AiClient())->generateHadithExplanation($content, $narrator, $source);
        } catch (RuntimeException $e) {
            Response::error($e->getMessage(), 502);
            return;
        }

        Response::json(['explanation' => $explanation]);
    }

    // ---- Categories ----

    public static function createCategory(): void
    {
        $body = self::body();
        $id = (int) ($body['id'] ?? 0);
        $name = trim($body['name'] ?? '');
        $slug = trim($body['slug'] ?? '');

        if ($id <= 0 || $name === '' || $slug === '') {
            Response::error('id, name ve slug zorunludur');
        }

        $stmt = Database::connection()->prepare(
            'INSERT INTO hadith_categories (id, name, slug, parent_id) VALUES (?, ?, ?, ?)'
        );
        $stmt->execute([
            $id,
            $name,
            $slug,
            isset($body['parent_id']) ? (int) $body['parent_id'] : null,
        ]);

        CacheInvalidator::categories();

        Response::json(['message' => 'Kategori oluşturuldu'], 201);
    }

    public static function updateCategory(array $params): void
    {
        $id = (int) $params['id'];
        $body = self::body();
        $fields = [];
        $values = [];

        foreach (['name', 'slug'] as $f) {
            if (array_key_exists($f, $body)) {
                $fields[] = "$f = ?";
                $values[] = trim((string) $body[$f]);
            }
        }
        if (array_key_exists('description', $body)) {
            $description = trim((string) $body['description']);
            $fields[] = 'description = ?';
            $values[] = $description !== '' ? $description : null;
        }
        if (array_key_exists('parent_id', $body)) {
            $fields[] = 'parent_id = ?';
            $values[] = $body['parent_id'] !== null ? (int) $body['parent_id'] : null;
        }

        if ($fields === []) {
            Response::error('Güncellenecek alan yok');
        }

        $values[] = $id;
        Database::connection()
            ->prepare('UPDATE hadith_categories SET ' . implode(', ', $fields) . ' WHERE id = ?')
            ->execute($values);

        CacheInvalidator::categories();

        Response::json(['message' => 'Kategori güncellendi']);
    }

    public static function deleteCategory(array $params): void
    {
        $id = (int) $params['id'];
        Database::connection()->prepare('DELETE FROM hadith_categories WHERE id = ?')->execute([$id]);
        CacheInvalidator::categories();
        Response::json(['message' => 'Kategori silindi']);
    }

    // ---- Tags ----

    public static function listTags(): void
    {
        $type = $_GET['type'] ?? null;
        $sql = 'SELECT * FROM hadith_tags';
        $params = [];
        if ($type) {
            $sql .= ' WHERE type = ?';
            $params[] = $type;
        }
        $sql .= ' ORDER BY type, name';
        $stmt = Database::connection()->prepare($sql);
        $stmt->execute($params);
        Response::json(['tags' => $stmt->fetchAll()]);
    }

    public static function updateTag(array $params): void
    {
        $id = (int) $params['id'];
        $body = self::body();
        $fields = [];
        $values = [];

        foreach (['name', 'slug', 'description', 'era'] as $f) {
            if (array_key_exists($f, $body)) {
                $fields[] = "$f = ?";
                $values[] = $body[$f];
            }
        }
        if (array_key_exists('parent_id', $body)) {
            $fields[] = 'parent_id = ?';
            $values[] = $body['parent_id'] !== null ? (int) $body['parent_id'] : null;
        }

        if ($fields === []) {
            Response::error('Güncellenecek alan yok');
        }

        $values[] = $id;
        Database::connection()
            ->prepare('UPDATE hadith_tags SET ' . implode(', ', $fields) . ' WHERE id = ?')
            ->execute($values);

        CacheInvalidator::tags();

        Response::json(['message' => 'Etiket güncellendi']);
    }

    public static function createTag(): void
    {
        $body = self::body();
        $name = trim($body['name'] ?? '');
        $slug = trim($body['slug'] ?? '');
        $type = $body['type'] ?? '';

        if ($name === '' || $slug === '' || !in_array($type, ['collection', 'book', 'narrator'], true)) {
            Response::error('name, slug ve geçerli type zorunludur');
        }

        $stmt = Database::connection()->prepare(
            'INSERT INTO hadith_tags (name, slug, type, parent_id, description, era) VALUES (?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $name,
            $slug,
            $type,
            isset($body['parent_id']) ? (int) $body['parent_id'] : null,
            $body['description'] ?? null,
            $body['era'] ?? null,
        ]);

        CacheInvalidator::tags($type);

        Response::json(['id' => (int) Database::connection()->lastInsertId()], 201);
    }

    public static function deleteTag(array $params): void
    {
        Database::connection()->prepare('DELETE FROM hadith_tags WHERE id = ?')->execute([(int) $params['id']]);
        CacheInvalidator::tags();
        Response::json(['message' => 'Etiket silindi']);
    }

    // ---- Feedback ----

    public static function listFeedback(): void
    {
        $status = $_GET['status'] ?? null;
        $sql = 'SELECT * FROM feedback_messages';
        $params = [];
        if ($status) {
            $sql .= ' WHERE status = ?';
            $params[] = $status;
        }
        $sql .= ' ORDER BY created_at DESC';
        $stmt = Database::connection()->prepare($sql);
        $stmt->execute($params);
        Response::json(['messages' => $stmt->fetchAll()]);
    }

    public static function updateFeedback(array $params): void
    {
        $id = (int) $params['id'];
        $body = self::body();

        $stmt = Database::connection()->prepare(
            'UPDATE feedback_messages SET status = ?, response = ?, responded_at = NOW() WHERE id = ?'
        );
        $stmt->execute([
            $body['status'] ?? 'responded',
            $body['response'] ?? null,
            $id,
        ]);

        Response::json(['message' => 'Mesaj güncellendi']);
    }

    // ---- Logs ----

    public static function listLogs(): void
    {
        $status = $_GET['status'] ?? null;
        $sql = 'SELECT * FROM system_logs';
        $params = [];
        if ($status) {
            $sql .= ' WHERE status = ?';
            $params[] = $status;
        }
        $sql .= ' ORDER BY created_at DESC LIMIT 200';
        $stmt = Database::connection()->prepare($sql);
        $stmt->execute($params);
        Response::json(['logs' => $stmt->fetchAll()]);
    }

    public static function updateLog(array $params): void
    {
        $id = (int) $params['id'];
        $body = self::body();

        $stmt = Database::connection()->prepare(
            'UPDATE system_logs SET status = ?, resolution_notes = ?, resolved_at = NOW() WHERE id = ?'
        );
        $stmt->execute([
            $body['status'] ?? 'resolved',
            $body['resolution_notes'] ?? null,
            $id,
        ]);

        Response::json(['message' => 'Log güncellendi']);
    }

    // ---- Users ----

    public static function listUsers(): void
    {
        $stmt = Database::connection()->query(
            'SELECT id, email, role, display_name, email_verified_at, is_active, created_at
             FROM users ORDER BY created_at DESC'
        );
        Response::json(['users' => $stmt->fetchAll()]);
    }

    public static function updateUser(array $params, array $admin): void
    {
        $id = (int) $params['id'];
        $body = self::body();

        if ($id === (int) $admin['id'] && isset($body['role']) && $body['role'] !== $admin['role']) {
            Response::error('Kendi rolünüzü değiştiremezsiniz');
        }

        $fields = [];
        $values = [];
        if (isset($body['role']) && in_array($body['role'], ['user', 'admin', 'super_admin'], true)) {
            if ($body['role'] === 'super_admin') {
                AuthMiddleware::requireSuperAdmin($admin);
            }
            $fields[] = 'role = ?';
            $values[] = $body['role'];
        }
        if (array_key_exists('is_active', $body)) {
            $fields[] = 'is_active = ?';
            $values[] = (int) (bool) $body['is_active'];
        }
        if (array_key_exists('display_name', $body)) {
            $fields[] = 'display_name = ?';
            $values[] = $body['display_name'];
        }
        if (isset($body['email'])) {
            $email = strtolower(trim((string) $body['email']));
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                Response::error('Geçersiz e-posta adresi');
            }
            $check = Database::connection()->prepare(
                'SELECT id FROM users WHERE email = ? AND id != ? LIMIT 1'
            );
            $check->execute([$email, $id]);
            if ($check->fetch()) {
                Response::error('Bu e-posta adresi başka bir hesapta kayıtlı');
            }
            $fields[] = 'email = ?';
            $values[] = $email;
        }
        if (array_key_exists('email_verified', $body)) {
            $fields[] = 'email_verified_at = ?';
            $values[] = filter_var($body['email_verified'], FILTER_VALIDATE_BOOLEAN)
                ? date('Y-m-d H:i:s')
                : null;
        }

        if ($fields === []) {
            Response::error('Güncellenecek alan yok');
        }

        $values[] = $id;
        Database::connection()
            ->prepare('UPDATE users SET ' . implode(', ', $fields) . ' WHERE id = ?')
            ->execute($values);

        Response::json(['message' => 'Kullanıcı güncellendi']);
    }

    public static function deleteUser(array $params, array $admin): void
    {
        $id = (int) $params['id'];
        if ($id === (int) $admin['id']) {
            Response::error('Kendi hesabınızı silemezsiniz');
        }

        Database::connection()->prepare('DELETE FROM users WHERE id = ?')->execute([$id]);
        Response::json(['message' => 'Kullanıcı silindi']);
    }

    private static function recalcCategoryCount(?int $categoryId): void
    {
        if (!$categoryId) {
            return;
        }
        Database::connection()->prepare(
            'UPDATE hadith_categories SET hadith_count = (
               SELECT COUNT(*) FROM hadiths WHERE category_id = ?
             ) WHERE id = ?'
        )->execute([$categoryId, $categoryId]);
    }

    /** @return array<string, mixed> */
    private static function body(): array
    {
        $data = json_decode(file_get_contents('php://input') ?: '', true);
        return is_array($data) ? $data : [];
    }
}
