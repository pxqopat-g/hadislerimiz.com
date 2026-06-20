<?php

declare(strict_types=1);

namespace App;

use PDO;

/**
 * Nakleden unvanlarını (honorific) düzeltir.
 */
final class NarratorHonorificFixer
{
    public function __construct(
        private readonly NarratorHonorificResolver $resolver = new NarratorHonorificResolver(),
    ) {
    }

    /**
     * @return array<string, mixed>
     */
    public function applyFromDatabase(PDO $pdo, string $exportDir, bool $writeExports = true): array
    {
        $report = [
            'updated_narrators' => 0,
            'updated_tags' => 0,
            'cleared' => 0,
            'assigned_ra' => 0,
            'assigned_ranha' => 0,
            'samples' => [],
        ];

        $narrators = $pdo->query('SELECT id, name, honorific FROM hadith_narrators ORDER BY id')->fetchAll(PDO::FETCH_ASSOC);
        $tags = $pdo->query("SELECT id, name, description FROM hadith_tags WHERE type = 'narrator'")->fetchAll(PDO::FETCH_ASSOC);

        $updateNarrator = $pdo->prepare('UPDATE hadith_narrators SET honorific = ? WHERE id = ?');
        $updateTag = $pdo->prepare("UPDATE hadith_tags SET description = ? WHERE id = ? AND type = 'narrator'");

        foreach ($narrators as $narrator) {
            $id = (int) $narrator['id'];
            $name = (string) $narrator['name'];
            $old = isset($narrator['honorific']) ? (string) $narrator['honorific'] : null;
            if ($old === '') {
                $old = null;
            }

            $new = $this->resolver->resolve($name);
            if ($old === $new) {
                continue;
            }

            $report['updated_narrators']++;
            if ($new === null) {
                $report['cleared']++;
            } elseif ($new === '(r.a.)') {
                $report['assigned_ra']++;
            } elseif ($new === '(r.anha)') {
                $report['assigned_ranha']++;
            }

            if (count($report['samples']) < 25) {
                $report['samples'][] = [
                    'id' => $id,
                    'name' => $name,
                    'old' => $old,
                    'new' => $new,
                ];
            }

            $updateNarrator->execute([$new, $id]);
        }

        foreach ($tags as $tag) {
            $name = (string) $tag['name'];
            $oldDesc = isset($tag['description']) ? (string) $tag['description'] : null;
            if ($oldDesc === '') {
                $oldDesc = null;
            }
            $new = $this->resolver->resolve($name);
            if ($oldDesc === $new) {
                continue;
            }

            $report['updated_tags']++;
            $updateTag->execute([$new, (int) $tag['id']]);
        }

        if ($writeExports && is_dir($exportDir)) {
            file_put_contents(
                "$exportDir/hadith_narrators.json",
                json_encode(
                    $pdo->query('SELECT id, name, slug, honorific, created_at FROM hadith_narrators ORDER BY id')->fetchAll(PDO::FETCH_ASSOC),
                    JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT
                )
            );
            file_put_contents(
                "$exportDir/hadith_tags.json",
                json_encode(
                    $pdo->query('SELECT * FROM hadith_tags ORDER BY id')->fetchAll(PDO::FETCH_ASSOC),
                    JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT
                )
            );
        }

        return $report;
    }
}
