<?php

declare(strict_types=1);

namespace App;

final class ImageWebpConverter
{
    private const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
    private const MAX_WIDTH = 1600;
    private const WEBP_QUALITY = 85;

    /** @param array<string, mixed> $file */
    public static function saveUploadAsWebp(array $file, string $destPath): void
    {
        if (! function_exists('imagewebp')) {
            throw new \RuntimeException('Sunucuda WebP dönüşümü (GD imagewebp) desteklenmiyor.');
        }

        if (empty($file['tmp_name']) || ! is_uploaded_file((string) $file['tmp_name'])) {
            throw new \InvalidArgumentException('Dosya yüklenemedi.');
        }

        if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            throw new \InvalidArgumentException('Dosya yüklenemedi.');
        }

        if ((int) ($file['size'] ?? 0) > self::MAX_UPLOAD_BYTES) {
            throw new \InvalidArgumentException('Dosya boyutu en fazla 5MB olabilir.');
        }

        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mime = $finfo->file((string) $file['tmp_name']);
        $image = self::loadImage((string) $file['tmp_name'], (string) $mime);
        if ($image === null) {
            throw new \InvalidArgumentException('Yalnızca JPG, PNG veya WebP yükleyebilirsiniz.');
        }

        $image = self::resizeIfNeeded($image);
        $dir = dirname($destPath);
        if (! is_dir($dir)) {
            mkdir($dir, 0755, true);
        }

        $ok = imagewebp($image, $destPath, self::WEBP_QUALITY);
        imagedestroy($image);

        if (! $ok || ! is_file($destPath)) {
            throw new \RuntimeException('WebP dosyası kaydedilemedi.');
        }
    }

    /** @return \GdImage|resource|null */
    private static function loadImage(string $path, string $mime)
    {
        return match ($mime) {
            'image/jpeg', 'image/jpg' => @imagecreatefromjpeg($path) ?: null,
            'image/png' => self::loadPng($path),
            'image/webp' => function_exists('imagecreatefromwebp')
                ? (@imagecreatefromwebp($path) ?: null)
                : null,
            default => null,
        };
    }

    /** @return \GdImage|resource|null */
    private static function loadPng(string $path)
    {
        $image = @imagecreatefrompng($path);
        if ($image === false) {
            return null;
        }
        imagealphablending($image, true);
        imagesavealpha($image, true);

        return $image;
    }

    /** @param \GdImage|resource $image @return \GdImage|resource */
    private static function resizeIfNeeded($image)
    {
        $width = imagesx($image);
        $height = imagesy($image);
        if ($width <= self::MAX_WIDTH) {
            return $image;
        }

        $newWidth = self::MAX_WIDTH;
        $newHeight = (int) round($height * ($newWidth / $width));
        $resized = imagecreatetruecolor($newWidth, $newHeight);
        if ($resized === false) {
            return $image;
        }

        imagealphablending($resized, false);
        imagesavealpha($resized, true);
        imagecopyresampled($resized, $image, 0, 0, 0, 0, $newWidth, $newHeight, $width, $height);
        imagedestroy($image);

        return $resized;
    }
}
