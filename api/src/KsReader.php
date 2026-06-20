<?php

declare(strict_types=1);

namespace App;

/**
 * ks.txt satırlarını okur ve UTF-8'e dönüştürür.
 *
 * @phpstan-type KsRow array{
 *   line: int,
 *   ks_id: int,
 *   main_category: string,
 *   sub_category: string,
 *   collections_hint: string,
 *   narrator: string,
 *   content: string,
 *   source: string
 * }
 */
final class KsReader
{
    /**
     * @return list<KsRow>
     */
    public function read(string $path): array
    {
        if (!is_file($path)) {
            throw new \RuntimeException("ks.txt bulunamadı: $path");
        }

        $raw = file_get_contents($path);
        if ($raw === false) {
            throw new \RuntimeException("ks.txt okunamadı: $path");
        }

        $utf8 = mb_convert_encoding($raw, 'UTF-8', 'Windows-1254');
        $lines = preg_split('/\r\n|\n|\r/', $utf8) ?: [];
        $rows = [];

        foreach ($lines as $index => $line) {
            if (trim($line) === '') {
                continue;
            }

            $parts = explode('|', $line);
            if (count($parts) < 7) {
                continue;
            }

            $ksId = (int) array_pop($parts);
            $source = (string) array_pop($parts);
            $content = (string) array_pop($parts);
            $narrator = (string) array_pop($parts);
            $collectionsHint = (string) array_pop($parts);
            $subCategory = (string) array_pop($parts);
            $mainCategory = (string) implode('|', $parts);

            $rows[] = [
                'line' => $index + 1,
                'ks_id' => $ksId,
                'main_category' => trim($mainCategory),
                'sub_category' => trim($subCategory),
                'collections_hint' => trim($collectionsHint),
                'narrator' => trim($narrator),
                'content' => trim($content),
                'source' => trim($source),
            ];
        }

        return $rows;
    }
}
