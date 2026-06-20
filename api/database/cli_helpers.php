<?php

declare(strict_types=1);

function script_is_cli(): bool
{
    return PHP_SAPI === 'cli' || PHP_SAPI === 'phpdbg';
}

function script_output(string $message, bool $isError = false): void
{
    if (script_is_cli()) {
        $stream = $isError && defined('STDERR') ? STDERR : STDOUT;
        fwrite($stream, $message . PHP_EOL);
        return;
    }

    if (!headers_sent()) {
        header('Content-Type: text/plain; charset=utf-8');
        if ($isError) {
            http_response_code($isError ? 400 : 200);
        }
    }

    echo $message . PHP_EOL;
}

function script_abort(string $message, int $code = 1): never
{
    script_output($message, true);
    exit($code);
}

function script_success(string $message): never
{
    script_output($message, false);
    exit(0);
}
