<?php

declare(strict_types=1);

namespace App;

final class Router
{
    /** @var array<int, array{method: string, pattern: string, handler: callable, admin?: bool, auth?: bool}> */
    private array $routes = [];

    public function get(string $pattern, callable $handler, bool $auth = false, bool $admin = false): void
    {
        $this->add('GET', $pattern, $handler, $auth, $admin);
    }

    public function post(string $pattern, callable $handler, bool $auth = false, bool $admin = false): void
    {
        $this->add('POST', $pattern, $handler, $auth, $admin);
    }

    public function put(string $pattern, callable $handler, bool $auth = false, bool $admin = false): void
    {
        $this->add('PUT', $pattern, $handler, $auth, $admin);
    }

    public function delete(string $pattern, callable $handler, bool $auth = false, bool $admin = false): void
    {
        $this->add('DELETE', $pattern, $handler, $auth, $admin);
    }

    private function add(string $method, string $pattern, callable $handler, bool $auth, bool $admin): void
    {
        $this->routes[] = compact('method', 'pattern', 'handler', 'auth', 'admin');
    }

    public function dispatch(string $method, string $uri): void
    {
        $path = parse_url($uri, PHP_URL_PATH) ?: '/';
        $path = rtrim($path, '/') ?: '/';

        foreach ($this->routes as $route) {
            if ($route['method'] !== $method) {
                continue;
            }

            $regex = '#^' . preg_replace('#\{([a-zA-Z_]+)\}#', '(?P<$1>[^/]+)', $route['pattern']) . '$#';
            if (!preg_match($regex, $path, $matches)) {
                continue;
            }

            $params = array_filter($matches, fn ($k) => !is_int($k), ARRAY_FILTER_USE_KEY);

            $user = null;
            if ($route['auth'] || $route['admin']) {
                $user = AuthMiddleware::authenticate();
            }
            if ($route['admin']) {
                AuthMiddleware::requireAdmin($user);
            }

            self::invokeHandler($route['handler'], $params, $user, $route['auth'] || $route['admin']);
            return;
        }

        Response::error('Endpoint bulunamadı', 404);
    }

    private static function invokeHandler(callable $handler, array $params, ?array $user, bool $authenticated): void
    {
        if ($handler instanceof \Closure) {
            $ref = new \ReflectionFunction($handler);
            $count = $ref->getNumberOfParameters();

            if ($count >= 2 && $authenticated) {
                $handler($params, $user);
                return;
            }
            if ($count >= 1) {
                $handler($params);
                return;
            }
        }

        $handler();
    }
}
