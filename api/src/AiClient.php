<?php

declare(strict_types=1);

namespace App;

use RuntimeException;

/**
 * Saglayici-bagimsiz AI istemcisi.
 *
 * Iki protokolu otomatik algilar:
 *  - OpenAI-uyumlu /chat/completions (OpenAI, Gemini'nin OpenAI uyumlu ucu, yerel modeller)
 *  - Gemini native generateContent (generativelanguage.googleapis.com .../:generateContent)
 *
 * .env:
 *   AI_API_URL  OpenAI icin taban URL (or. https://api.openai.com/v1)
 *               Gemini native icin tam URL (or. https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent)
 *   AI_API_KEY  API anahtari
 *   AI_MODEL    OpenAI-uyumlu uclar icin model adi (native'de model URL'de gomulu)
 */
final class AiClient
{
    private string $apiUrl;
    private string $apiKey;
    private string $model;

    public function __construct()
    {
        $this->apiUrl = rtrim((string) Bootstrap::env('AI_API_URL', ''), '/');
        $this->apiKey = (string) Bootstrap::env('AI_API_KEY', '');
        $this->model = (string) Bootstrap::env('AI_MODEL', 'gpt-4o-mini');
    }

    public function isConfigured(): bool
    {
        return $this->apiUrl !== '' && $this->apiKey !== '';
    }

    /**
     * Bir hadis icin dogrulanabilir, kaynaga sadik, kisa bir aciklama taslagi uretir.
     * Yalnizca taslaktir; insan onayindan gecmeden yayinlanmamalidir.
     */
    public function generateHadithExplanation(string $content, string $narrator, string $source): string
    {
        if (!$this->isConfigured()) {
            throw new RuntimeException('AI yapilandirilmamis. .env icinde AI_API_URL ve AI_API_KEY tanimlayin.');
        }

        $system = 'Sen bir Islami ilimler editorusun. Verilen hadis-i serif icin Turkce, '
            . 'sade ve anlasilir bir aciklama yaz. Kurallar: '
            . '(1) Sadece hadisin metninden cikarilabilecek anlam ve pratik dersler uzerine yaz. '
            . '(2) Asla uydurma kaynak, ravi zinciri, ayet numarasi veya fikhi hukum uretme. '
            . '(3) Kesin fikhi hukum verme; "alimler genel olarak" gibi temkinli ifadeler kullan. '
            . '(4) 2-4 kisa paragraf, toplam 120-200 kelime. '
            . '(5) Sadece aciklama metnini dondur; baslik, madde isareti veya on-soz ekleme.';

        $user = "Hadis metni:\n" . trim($content) . "\n\n"
            . 'Ravi: ' . trim($narrator) . "\n"
            . 'Kaynak: ' . trim($source) . "\n\n"
            . 'Bu hadis icin yukaridaki kurallara uygun bir aciklama yaz.';

        $text = $this->isGeminiNative()
            ? $this->geminiNative($system, $user)
            : $this->openAiChat($system, $user);

        $text = trim($text);
        if ($text === '') {
            throw new RuntimeException('AI bos yanit dondurdu.');
        }

        return $text;
    }

    private function isGeminiNative(): bool
    {
        return str_contains($this->apiUrl, 'generativelanguage.googleapis.com')
            && str_contains($this->apiUrl, ':generateContent');
    }

    private function openAiChat(string $system, string $user): string
    {
        $payload = [
            'model' => $this->model,
            'messages' => [
                ['role' => 'system', 'content' => $system],
                ['role' => 'user', 'content' => $user],
            ],
            'temperature' => 0.4,
            'max_tokens' => 800,
        ];

        $response = $this->request(
            $this->apiUrl . '/chat/completions',
            $payload,
            ['Authorization: Bearer ' . $this->apiKey]
        );

        return (string) ($response['choices'][0]['message']['content'] ?? '');
    }

    private function geminiNative(string $system, string $user): string
    {
        $payload = [
            'systemInstruction' => ['parts' => [['text' => $system]]],
            'contents' => [
                ['role' => 'user', 'parts' => [['text' => $user]]],
            ],
            'generationConfig' => [
                'temperature' => 0.4,
                'maxOutputTokens' => 800,
            ],
        ];

        $response = $this->request(
            $this->apiUrl,
            $payload,
            ['x-goog-api-key: ' . $this->apiKey]
        );

        $parts = $response['candidates'][0]['content']['parts'] ?? [];
        $text = '';
        if (is_array($parts)) {
            foreach ($parts as $part) {
                $text .= (string) ($part['text'] ?? '');
            }
        }

        return $text;
    }

    /**
     * @param array<string, mixed> $payload
     * @param list<string> $extraHeaders
     * @return array<string, mixed>
     */
    private function request(string $url, array $payload, array $extraHeaders): array
    {
        $headers = array_merge(
            ['Content-Type: application/json', 'Accept: application/json'],
            $extraHeaders
        );

        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST => true,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE),
            CURLOPT_TIMEOUT => 60,
        ]);

        $response = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlError = curl_error($ch);
        curl_close($ch);

        if ($response === false) {
            error_log('AI API curl error: ' . $curlError);
            throw new RuntimeException('AI servisine ulasilamadi.');
        }

        $decoded = json_decode((string) $response, true);

        if ($status < 200 || $status >= 300) {
            $message = is_array($decoded) ? ($decoded['error']['message'] ?? '') : '';
            error_log("AI API error HTTP $status: " . (string) $response);
            throw new RuntimeException('AI servisi hata dondurdu (HTTP ' . $status . ')'
                . ($message !== '' ? ': ' . $message : '') . '.');
        }

        if (!is_array($decoded)) {
            throw new RuntimeException('AI yaniti cozumlenemedi.');
        }

        return $decoded;
    }
}
