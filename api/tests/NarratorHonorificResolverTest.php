<?php

declare(strict_types=1);

require dirname(__DIR__) . '/vendor/autoload.php';

use App\NarratorHonorificResolver;

$resolver = new NarratorHonorificResolver();

$cases = [
    'Aişe' => '(r.anha)',
    'Ebu Zerr (Cündeb ibnu Cünade el-Gıfari)' => '(r.a.)',
    'Enes' => '(r.a.)',
    'Anes' => '(r.a.)',
    'İbn-i Ömer' => '(r.a.)',
    "Ubadetu'bnu's-Samit" => '(r.a.)',
    "Huzeyfetu'bnu'l-Yeman" => '(r.a.)',
    'İmam Malik' => null,
    'Hasan el-Basri' => null,
    'Ebu Hüreyre' => '(r.a.)',
    'Muhammed İbnu Şirin' => null,
    'Ümmü Seleme' => '(r.anha)',
    'Nevvas İbnu Seman' => '(r.a.)',
    'İrbaz İbnu Sariye' => '(r.a.)',
];

$failed = 0;
foreach ($cases as $name => $expected) {
    $actual = $resolver->resolve($name);
    $ok = $actual === $expected;
    if (!$ok) {
        $failed++;
        echo "FAIL: {$name}\n  expected: " . ($expected ?? 'null') . "\n  actual:   " . ($actual ?? 'null') . "\n";
    }
}

if ($failed === 0) {
    echo "All " . count($cases) . " tests passed.\n";
    exit(0);
}

echo "{$failed} failed.\n";
exit(1);
