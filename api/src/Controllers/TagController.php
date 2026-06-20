<?php

declare(strict_types=1);

namespace App\Controllers;

use App\CacheService;
use App\Database;
use App\HadithHelper;
use App\HadithEnricher;
use App\Response;
use App\TagFilters;
use PDO;

final class TagController
{
    public static function top(): void
    {
        $type = $_GET['type'] ?? 'narrator';
        $limit = min(20, max(1, (int) ($_GET['limit'] ?? 5)));

        if (! in_array($type, ['narrator', 'collection'], true)) {
            Response::error('Geçersiz type');
        }

        $sql = 'SELECT id, name, slug, type, parent_id, hadith_count, description, era, created_at
                FROM hadith_tags WHERE type = ? AND hadith_count > 0';
        $params = [$type];

        if ($type === 'collection') {
            $sql .= TagFilters::hiddenCollectionSql();
        }

        $sql .= ' ORDER BY hadith_count DESC, name ASC LIMIT ?';
        $params[] = $limit;

        $stmt = Database::connection()->prepare($sql);
        $stmt->execute($params);

        Response::json(['tags' => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
    }

    public static function index(): void
    {
        $type = $_GET['type'] ?? null;
        $search = trim($_GET['search'] ?? '');
        $letter = trim($_GET['letter'] ?? '');
        $limit = isset($_GET['limit']) ? min(500, max(1, (int) $_GET['limit'])) : null;
        $includeMeta = in_array(strtolower((string) ($_GET['meta'] ?? '')), ['1', 'true', 'yes'], true);

        if (
            $type === 'collection'
            && $search === ''
            && $letter === ''
            && $limit === null
            && ! $includeMeta
        ) {
            $data = CacheService::remember('tags.collection', CacheService::daysFromNow(1), static function (): array {
                return ['tags' => self::fetchTags('collection', '', '', null, false)['tags']];
            });
            Response::json($data);

            return;
        }

        Response::json(self::fetchTags(
            is_string($type) ? $type : null,
            $search,
            $letter,
            $limit,
            $includeMeta
        ));
    }

    /**
     * @return array{tags: list<array<string, mixed>>, available_letters?: list<string>}
     */
    private static function fetchTags(
        ?string $type,
        string $search,
        string $letter,
        ?int $limit,
        bool $includeMeta
    ): array {
        $sql = 'SELECT id, name, slug, type, parent_id, hadith_count, description, era, created_at
                FROM hadith_tags WHERE 1=1';
        $params = [];

        if ($type) {
            $sql .= ' AND type = ?';
            $params[] = $type;
        }
        if ($type === 'narrator' || $type === 'collection') {
            $sql .= ' AND hadith_count > 0';
        }
        if ($type === 'collection') {
            $sql .= TagFilters::hiddenCollectionSql();
        }
        if ($search !== '') {
            $sql .= ' AND name LIKE ?';
            $params[] = '%' . $search . '%';
        }
        if ($letter !== '' && $search === '') {
            [$letterSql, $letterParams] = self::letterFilterSql($letter);
            $sql .= ' AND ' . $letterSql;
            $params = array_merge($params, $letterParams);
        }

        $sql .= ' ORDER BY hadith_count DESC, name ASC';

        if ($limit !== null) {
            $sql .= ' LIMIT ?';
            $params[] = $limit;
        }

        $stmt = Database::connection()->prepare($sql);
        $stmt->execute($params);
        $tags = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $payload = ['tags' => $tags];
        if ($includeMeta && $type === 'narrator') {
            $payload['available_letters'] = self::narratorAvailableLetters();
        }

        return $payload;
    }

    public static function show(array $params): void
    {
        $slug = $params['slug'];
        $type = $_GET['type'] ?? null;

        $sql = 'SELECT * FROM hadith_tags WHERE slug = ?';
        $bind = [$slug];
        if ($type) {
            $sql .= ' AND type = ?';
            $bind[] = $type;
        }
        $sql .= ' LIMIT 1';

        $stmt = Database::connection()->prepare($sql);
        $stmt->execute($bind);
        $tag = $stmt->fetch();

        if (!$tag) {
            Response::error('Etiket bulunamadı', 404);
        }

        if (($tag['type'] ?? '') === 'collection' && TagFilters::isHiddenCollection((string) $tag['slug'])) {
            Response::error('Etiket bulunamadı', 404);
        }

        Response::json(['tag' => $tag]);
    }

    public static function children(array $params): void
    {
        $parentId = (int) $params['parentId'];
        $stmt = Database::connection()->prepare(
            "SELECT * FROM hadith_tags WHERE parent_id = ? AND type = 'book' ORDER BY name"
        );
        $stmt->execute([$parentId]);
        Response::json(['tags' => $stmt->fetchAll()]);
    }

    public static function hadiths(array $params): void
    {
        $tagId = (int) $params['tagId'];
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $pageSize = min(100, max(1, (int) ($_GET['pageSize'] ?? 10)));
        $offset = ($page - 1) * $pageSize;

        $pdo = Database::connection();
        $countStmt = $pdo->prepare('SELECT COUNT(*) FROM hadith_tag_links WHERE tag_id = ?');
        $countStmt->execute([$tagId]);
        $count = (int) $countStmt->fetchColumn();

        $linkStmt = $pdo->prepare(
            'SELECT hadith_id FROM hadith_tag_links WHERE tag_id = ? ORDER BY hadith_id ASC LIMIT ? OFFSET ?'
        );
        $linkStmt->bindValue(1, $tagId, PDO::PARAM_INT);
        $linkStmt->bindValue(2, $pageSize, PDO::PARAM_INT);
        $linkStmt->bindValue(3, $offset, PDO::PARAM_INT);
        $linkStmt->execute();
        $ids = array_column($linkStmt->fetchAll(), 'hadith_id');

        if ($ids === []) {
            Response::json(['hadiths' => [], 'count' => $count, 'page' => $page, 'pageSize' => $pageSize]);
        }

        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $sql = HadithHelper::selectListWithHonorific("h.id IN ($placeholders)");
        $stmt = $pdo->prepare($sql);
        $stmt->execute($ids);
        $byId = [];
        foreach ($stmt->fetchAll() as $row) {
            $byId[(int) $row['id']] = HadithHelper::mapListRow($row);
        }

        $hadiths = array_values(array_filter(array_map(fn ($id) => $byId[(int) $id] ?? null, $ids)));
        HadithEnricher::attachMeta($pdo, $hadiths);
        Response::json(compact('hadiths', 'count', 'page', 'pageSize'));
    }

    public static function forHadith(array $params): void
    {
        $hadithId = (int) $params['hadithId'];
        $stmt = Database::connection()->prepare(
            'SELECT t.* FROM hadith_tag_links l
             INNER JOIN hadith_tags t ON t.id = l.tag_id
             WHERE l.hadith_id = ?'
        );
        $stmt->execute([$hadithId]);
        Response::json(['tags' => $stmt->fetchAll()]);
    }

    /**
     * @return list<string>
     */
    private static function narratorAvailableLetters(): array
    {
        $cached = CacheService::get('tags.narrator.letters');
        if ($cached !== null && isset($cached['letters']) && is_array($cached['letters'])) {
            return $cached['letters'];
        }

        $stmt = Database::connection()->query(
            "SELECT name FROM hadith_tags WHERE type = 'narrator' AND hadith_count > 0"
        );
        $letters = [];
        foreach ($stmt->fetchAll(PDO::FETCH_COLUMN) as $name) {
            $first = mb_strtoupper(mb_substr((string) $name, 0, 1), 'UTF-8');
            if ($first !== '') {
                $letters[$first] = true;
            }
        }

        $sorted = array_keys($letters);
        sort($sorted, SORT_STRING);

        CacheService::set(
            'tags.narrator.letters',
            ['letters' => $sorted],
            CacheService::daysFromNow(1)
        );

        return $sorted;
    }

    /**
     * @return array{0: string, 1: list<string>}
     */
    private static function letterFilterSql(string $letter): array
    {
        $upper = mb_strtoupper($letter, 'UTF-8');
        $lower = mb_strtolower($letter, 'UTF-8');

        if ($upper === $lower) {
            return ['name LIKE ?', [$upper . '%']];
        }

        return ['(name LIKE ? OR name LIKE ?)', [$upper . '%', $lower . '%']];
    }
}