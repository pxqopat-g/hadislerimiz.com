<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Database;
use App\HadithHelper;
use App\CitationHelper;
use App\HadithEnricher;
use App\HadithSearchHelper;
use App\HadithStatsHelper;
use App\TagSlugHelper;
use App\Response;
use PDO;

final class HadithController
{
    public static function index(): void
    {
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $pageSize = min(100, max(1, (int) ($_GET['pageSize'] ?? 10)));
        $offset = ($page - 1) * $pageSize;

        $pdo = Database::connection();
        $count = HadithStatsHelper::totalCount($pdo);

        $sql = HadithHelper::selectListWithHonorific('1=1') . ' ORDER BY h.id ASC LIMIT ? OFFSET ?';
        $stmt = $pdo->prepare($sql);
        $stmt->bindValue(1, $pageSize, PDO::PARAM_INT);
        $stmt->bindValue(2, $offset, PDO::PARAM_INT);
        $stmt->execute();

        $hadiths = array_map([HadithHelper::class, 'mapListRow'], $stmt->fetchAll());
        HadithEnricher::attachMeta($pdo, $hadiths);
        Response::json(compact('hadiths', 'count', 'page', 'pageSize'));
    }

    public static function show(array $params): void
    {
        $id = (int) $params['id'];
        $pdo = Database::connection();
        $sql = HadithHelper::selectWithHonorific('h.id = ?');
        $stmt = $pdo->prepare($sql);
        $stmt->execute([$id]);
        $row = $stmt->fetch();

        if (!$row) {
            Response::error('Hadis bulunamadı', 404);
        }

        $hadith = HadithHelper::mapRow($row);
        $citations = CitationHelper::forHadith($pdo, $id);
        $includes = self::parseInclude((string) ($_GET['include'] ?? ''));

        $payload = compact('hadith', 'citations');
        if (in_array('navigation', $includes, true)) {
            $payload['navigation'] = HadithStatsHelper::navigation($pdo, $id);
        }
        if (in_array('tags', $includes, true)) {
            $payload['tag_slugs'] = TagSlugHelper::forHadith($pdo, $id);
        }
        if (in_array('related', $includes, true)) {
            $payload['related'] = self::relatedHadiths($pdo, $id, $hadith['category_id'] ?? null);
        }

        Response::json($payload);
    }

    public static function navigation(array $params): void
    {
        $id = (int) $params['hadithId'];
        $pdo = Database::connection();

        $exists = $pdo->prepare('SELECT id FROM hadiths WHERE id = ? LIMIT 1');
        $exists->execute([$id]);
        if (!$exists->fetch()) {
            Response::error('Hadis bulunamadı', 404);
        }

        Response::json(HadithStatsHelper::navigation($pdo, $id));
    }

    public static function citations(array $params): void
    {
        $id = (int) $params['hadithId'];
        $pdo = Database::connection();
        $exists = $pdo->prepare('SELECT id FROM hadiths WHERE id = ? LIMIT 1');
        $exists->execute([$id]);
        if (!$exists->fetch()) {
            Response::error('Hadis bulunamadı', 404);
        }

        $citations = CitationHelper::forHadith($pdo, $id);
        Response::json(compact('citations'));
    }

    public static function random(): void
    {
        $limit = min(20, max(1, (int) ($_GET['limit'] ?? 4)));
        $short = in_array(strtolower((string) ($_GET['short'] ?? '')), ['1', 'true', 'yes'], true);
        $maxLength = min(500, max(1, (int) ($_GET['maxLength'] ?? 53)));

        $pdo = Database::connection();
        $ids = HadithHelper::pickRandomHadithIds($pdo, $limit, $short ? $maxLength : null);

        if ($ids === []) {
            Response::json([]);
            return;
        }

        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $sql = HadithHelper::selectWithHonorific("h.id IN ($placeholders)")
            . ' ORDER BY FIELD(h.id, ' . implode(',', $ids) . ')';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($ids);

        $rows = $stmt->fetchAll();
        $hadiths = array_map(function (array $row) use ($short) {
            $mapped = HadithHelper::mapRow($row);
            if (! $short) {
                $mapped['content'] = HadithHelper::truncateContent($mapped['content']);
            }
            return $mapped;
        }, $rows);

        HadithEnricher::attachMeta(Database::connection(), $hadiths);

        Response::json($hadiths);
    }

    public static function search(): void
    {
        $query = trim($_GET['q'] ?? '');
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $pageSize = min(100, max(1, (int) ($_GET['pageSize'] ?? 10)));

        if ($query === '') {
            Response::json(['hadiths' => [], 'count' => 0, 'page' => $page, 'pageSize' => $pageSize]);
        }

        $pdo = Database::connection();
        [$where, $params] = HadithSearchHelper::buildFilter($query, 'h', $pdo);
        [$countWhere, $countParams] = HadithSearchHelper::buildFilter($query, '', $pdo);

        $countStmt = $pdo->prepare("SELECT COUNT(*) FROM hadiths WHERE $countWhere");
        $countStmt->execute($countParams);
        $count = (int) $countStmt->fetchColumn();

        $offset = ($page - 1) * $pageSize;
        $sql = HadithHelper::selectListWithHonorific($where) . ' ORDER BY h.id ASC LIMIT ? OFFSET ?';

        $stmt = $pdo->prepare($sql);
        $bindIndex = 1;
        foreach ($params as $param) {
            $stmt->bindValue($bindIndex++, $param);
        }
        $stmt->bindValue($bindIndex++, $pageSize, PDO::PARAM_INT);
        $stmt->bindValue($bindIndex, $offset, PDO::PARAM_INT);
        $stmt->execute();

        $hadiths = array_map([HadithHelper::class, 'mapListRow'], $stmt->fetchAll());
        HadithEnricher::attachMeta($pdo, $hadiths);
        Response::json(compact('hadiths', 'count', 'page', 'pageSize'));
    }

    public static function byCategory(array $params): void
    {
        $categoryId = (int) $params['categoryId'];
        self::fetchByCategoryId($categoryId);
    }

    public static function byCategorySlug(array $params): void
    {
        $slug = trim($params['slug'] ?? '');
        if ($slug === '') {
            Response::error('Kategori bulunamadı', 404);
        }

        $pdo = Database::connection();
        $catStmt = $pdo->prepare('SELECT id FROM hadith_categories WHERE slug = ? LIMIT 1');
        $catStmt->execute([$slug]);
        $row = $catStmt->fetch();

        if (!$row) {
            Response::error('Kategori bulunamadı', 404);
        }

        self::fetchByCategoryId((int) $row['id']);
    }

    private static function fetchByCategoryId(int $categoryId): void
    {
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $pageSize = min(100, max(1, (int) ($_GET['pageSize'] ?? 10)));
        $offset = ($page - 1) * $pageSize;

        $pdo = Database::connection();
        $countStmt = $pdo->prepare('SELECT COUNT(*) FROM hadiths WHERE category_id = ?');
        $countStmt->execute([$categoryId]);
        $count = (int) $countStmt->fetchColumn();

        $sql = HadithHelper::selectListWithHonorific('h.category_id = ?') . ' ORDER BY h.id ASC LIMIT ? OFFSET ?';
        $stmt = $pdo->prepare($sql);
        $stmt->bindValue(1, $categoryId, PDO::PARAM_INT);
        $stmt->bindValue(2, $pageSize, PDO::PARAM_INT);
        $stmt->bindValue(3, $offset, PDO::PARAM_INT);
        $stmt->execute();

        $hadiths = array_map([HadithHelper::class, 'mapListRow'], $stmt->fetchAll());
        HadithEnricher::attachMeta($pdo, $hadiths);

        $catStmt = $pdo->prepare(
            'SELECT id, name, slug, description FROM hadith_categories WHERE id = ? LIMIT 1'
        );
        $catStmt->execute([$categoryId]);
        $category = $catStmt->fetch() ?: null;

        Response::json(compact('hadiths', 'count', 'page', 'pageSize', 'category'));
    }

    /**
     * Ayni kategoriden, mevcut hadis haric, ic linkleme icin ilgili hadisler.
     *
     * @return list<array<string, mixed>>
     */
    private static function relatedHadiths(PDO $pdo, int $hadithId, ?int $categoryId, int $limit = 6): array
    {
        if ($categoryId === null) {
            return [];
        }

        $sql = HadithHelper::selectListWithHonorific('h.category_id = ? AND h.id != ?')
            . ' ORDER BY RAND() LIMIT ?';
        $stmt = $pdo->prepare($sql);
        $stmt->bindValue(1, $categoryId, PDO::PARAM_INT);
        $stmt->bindValue(2, $hadithId, PDO::PARAM_INT);
        $stmt->bindValue(3, $limit, PDO::PARAM_INT);
        $stmt->execute();

        $related = array_map([HadithHelper::class, 'mapListRow'], $stmt->fetchAll());
        HadithEnricher::attachMeta($pdo, $related);

        return $related;
    }

    /**
     * @return list<string>
     */
    private static function parseInclude(string $raw): array
    {
        if ($raw === '') {
            return [];
        }

        return array_values(array_filter(array_map('trim', explode(',', $raw))));
    }
}
