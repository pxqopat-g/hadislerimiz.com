<?php

declare(strict_types=1);

namespace App;

/**
 * ks.txt dosya yolunu çözümler.
 */
final class KsPathResolver
{
    /**
     * @return array{path: string, exists: bool, checked: list<string>}
     */
    public static function resolve(?string $explicitPath = null): array
    {
        if ($explicitPath !== null && trim($explicitPath) !== '') {
            $path = trim($explicitPath);

            return [
                'path' => $path,
                'exists' => is_file($path),
                'checked' => [$path],
            ];
        }

        $checked = [];
        $envPath = trim((string) (getenv('KS_TXT_PATH') ?: ''));
        if ($envPath !== '') {
            $checked[] = $envPath;
            if (is_file($envPath)) {
                return ['path' => $envPath, 'exists' => true, 'checked' => $checked];
            }
        }

        $databaseDir = dirname(__DIR__) . '/database';
        $candidates = [
            $databaseDir . '/data/ks.txt',
        ];

        $home = trim((string) (getenv('HOME') ?: getenv('USERPROFILE') ?: ''));
        if ($home !== '') {
            $candidates[] = $home . '/Downloads/ks/ks.txt';
            $candidates[] = $home . DIRECTORY_SEPARATOR . 'Downloads' . DIRECTORY_SEPARATOR . 'ks' . DIRECTORY_SEPARATOR . 'ks.txt';
        }

        foreach ($candidates as $candidate) {
            $checked[] = $candidate;
            if (is_file($candidate)) {
                return ['path' => $candidate, 'exists' => true, 'checked' => $checked];
            }
        }

        $default = $databaseDir . '/data/ks.txt';

        return ['path' => $default, 'exists' => false, 'checked' => $checked];
    }
}
