<?php

declare(strict_types=1);

namespace App;

final class BlogCoverStorage
{
    /** @return list<string> */
    private static function uploadDirCandidates(): array
    {
        $apiRoot = dirname(__DIR__);
        $projectRoot = dirname($apiRoot);

        return [
            $projectRoot . '/httpdocs/assets/blog',
            $projectRoot . '/public/assets/blog',
            $apiRoot . '/public/uploads/blog',
        ];
    }

    public static function resolveUploadDir(): string
    {
        foreach (self::uploadDirCandidates() as $dir) {
            if (is_dir($dir) && is_writable($dir)) {
                return $dir;
            }
        }

        foreach (self::uploadDirCandidates() as $dir) {
            if (! is_dir($dir)) {
                @mkdir($dir, 0755, true);
            }
            if (is_dir($dir) && is_writable($dir)) {
                return $dir;
            }
        }

        throw new \RuntimeException('Blog kapak klasörü oluşturulamadı veya yazılamıyor.');
    }

    public static function publicPathForFilename(string $filename): string
    {
        $uploadDir = realpath(self::resolveUploadDir()) ?: self::resolveUploadDir();
        $normalized = str_replace('\\', '/', $uploadDir);

        if (str_contains($normalized, '/uploads/blog')) {
            return '/uploads/blog/' . $filename;
        }

        return '/assets/blog/' . $filename;
    }
}
