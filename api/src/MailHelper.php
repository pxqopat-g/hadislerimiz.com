<?php

declare(strict_types=1);

namespace App;

final class MailHelper
{
    /**
     * @param array{to?: list<string>, cc?: list<string>, bcc?: list<string>} $recipients
     */
    public static function sendWithRecipients(array $recipients, string $subject, string $body): bool
    {
        $to = $recipients['to'] ?? [];
        if ($to === []) {
            error_log("Mail skipped (no recipients): $subject");
            return false;
        }

        $from = Bootstrap::env('SMTP_FROM', 'noreply@hadislerimiz.com');
        $fromName = Bootstrap::env('SMTP_FROM_NAME', 'Hadislerimiz.com');

        $host = Bootstrap::env('SMTP_HOST');
        if (!$host) {
            error_log("Mail skipped (no SMTP): $subject -> " . implode(', ', $to) . "\n$body");
            return false;
        }

        $headers = [
            'MIME-Version: 1.0',
            'Content-type: text/html; charset=utf-8',
            "From: $fromName <$from>",
        ];

        $cc = $recipients['cc'] ?? [];
        if ($cc !== []) {
            $headers[] = 'Cc: ' . implode(', ', $cc);
        }

        $bcc = $recipients['bcc'] ?? [];
        if ($bcc !== []) {
            $headers[] = 'Bcc: ' . implode(', ', $bcc);
        }

        return mail(implode(', ', $to), $subject, $body, implode("\r\n", $headers));
    }

    public static function send(string $to, string $subject, string $body): bool
    {
        return self::sendWithRecipients(['to' => [$to]], $subject, $body);
    }

    public static function sendAdminNotification(string $event, string $subject, string $heading, string $innerHtml): void
    {
        if (!EmailNotificationSettings::isEnabled($event)) {
            return;
        }

        $recipients = EmailNotificationSettings::recipients();
        if ($recipients['to'] === []) {
            return;
        }

        $body = EmailTemplate::wrap($heading, $innerHtml);
        self::sendWithRecipients($recipients, $subject, $body);
    }

    public static function verificationEmail(string $email, string $token): void
    {
        $appUrl = rtrim(Bootstrap::env('APP_URL', 'https://www.hadislerimiz.com'), '/');
        $link = "$appUrl/dogrula?token=" . urlencode($token);
        $body = EmailTemplate::wrap(
            'E-posta adresinizi doğrulayın',
            EmailTemplate::infoBlock('Hadislerimiz.com hesabınızı kullanmaya başlamak için e-posta adresinizi doğrulamanız gerekiyor.')
                . EmailTemplate::infoBlock('Aşağıdaki düğmeye tıklayarak doğrulamayı tamamlayabilirsiniz. Bu bağlantı yalnızca sizin için geçerlidir.'),
            'E-postamı Doğrula',
            $link
        );
        self::send($email, 'E-posta Doğrulama - Hadislerimiz.com', $body);
    }

    public static function resetPasswordEmail(string $email, string $token): void
    {
        $appUrl = rtrim(Bootstrap::env('APP_URL', 'https://www.hadislerimiz.com'), '/');
        $link = "$appUrl/sifre-sifirla?token=" . urlencode($token);
        $body = EmailTemplate::wrap(
            'Şifre sıfırlama',
            EmailTemplate::infoBlock('Hesabınız için şifre sıfırlama talebi aldık.')
                . EmailTemplate::infoBlock('Bu talebi siz yapmadıysanız bu e-postayı yok sayabilirsiniz. Bağlantı <strong>1 saat</strong> geçerlidir.'),
            'Şifremi Sıfırla',
            $link
        );
        self::send($email, 'Şifre Sıfırlama - Hadislerimiz.com', $body);
    }

    public static function emailChangeEmail(string $email, string $token): void
    {
        $appUrl = rtrim(Bootstrap::env('APP_URL', 'https://www.hadislerimiz.com'), '/');
        $link = "$appUrl/eposta-degistir?token=" . urlencode($token);
        $body = EmailTemplate::wrap(
            'E-posta değişikliğini onaylayın',
            EmailTemplate::infoBlock('Hadislerimiz.com hesabınız için yeni bir e-posta adresi talep edildi.')
                . EmailTemplate::infoBlock('Değişikliği onaylamak için aşağıdaki düğmeye tıklayın. Bağlantı <strong>24 saat</strong> geçerlidir.'),
            'E-postayı Onayla',
            $link
        );
        self::send($email, 'E-posta Değişikliği - Hadislerimiz.com', $body);
    }

    public static function contactNotification(string $name, string $email, string $subject, string $message): void
    {
        $inner = EmailTemplate::infoBlock('<strong>İsim:</strong> ' . htmlspecialchars($name, ENT_QUOTES, 'UTF-8'))
            . EmailTemplate::infoBlock('<strong>E-posta:</strong> ' . htmlspecialchars($email, ENT_QUOTES, 'UTF-8'))
            . EmailTemplate::infoBlock('<strong>Konu:</strong> ' . htmlspecialchars($subject, ENT_QUOTES, 'UTF-8'))
            . EmailTemplate::infoBlock('<strong>Mesaj:</strong><br>' . nl2br(htmlspecialchars($message, ENT_QUOTES, 'UTF-8')));

        self::sendAdminNotification(
            'contact_form',
            'Yeni İletişim Mesajı - Hadislerimiz.com',
            'Yeni iletişim mesajı',
            $inner
        );
    }

    public static function userRegisteredNotification(string $email, ?string $displayName): void
    {
        $name = $displayName !== null && $displayName !== ''
            ? htmlspecialchars($displayName, ENT_QUOTES, 'UTF-8')
            : '—';
        $inner = EmailTemplate::infoBlock('<strong>E-posta:</strong> ' . htmlspecialchars($email, ENT_QUOTES, 'UTF-8'))
            . EmailTemplate::infoBlock('<strong>Görünen ad:</strong> ' . $name);

        self::sendAdminNotification(
            'user_registered',
            'Yeni Kullanıcı Kaydı - Hadislerimiz.com',
            'Yeni kullanıcı kaydı',
            $inner
        );
    }

    public static function newCommentNotification(
        string $authorEmail,
        ?string $authorName,
        int $hadithId,
        string $content
    ): void {
        $appUrl = rtrim(Bootstrap::env('APP_URL', 'https://www.hadislerimiz.com'), '/');
        $name = $authorName !== null && $authorName !== ''
            ? htmlspecialchars($authorName, ENT_QUOTES, 'UTF-8')
            : '—';
        $excerpt = mb_strlen($content) > 300 ? mb_substr($content, 0, 300) . '…' : $content;

        $inner = EmailTemplate::infoBlock('<strong>Yazar:</strong> ' . $name)
            . EmailTemplate::infoBlock('<strong>E-posta:</strong> ' . htmlspecialchars($authorEmail, ENT_QUOTES, 'UTF-8'))
            . EmailTemplate::infoBlock('<strong>Hadis ID:</strong> ' . $hadithId)
            . EmailTemplate::infoBlock('<strong>Yorum:</strong><br>' . nl2br(htmlspecialchars($excerpt, ENT_QUOTES, 'UTF-8')));

        if (!EmailNotificationSettings::isEnabled('new_comment')) {
            return;
        }

        $recipients = EmailNotificationSettings::recipients();
        if ($recipients['to'] === []) {
            return;
        }

        $body = EmailTemplate::wrap(
            'Onay bekleyen yeni yorum',
            $inner,
            'Yorumları Yönet',
            $appUrl . '/admin'
        );
        self::sendWithRecipients($recipients, 'Yeni Hadis Yorumu - Hadislerimiz.com', $body);
    }

    public static function accountDeletedNotification(string $email, ?string $displayName): void
    {
        $name = $displayName !== null && $displayName !== ''
            ? htmlspecialchars($displayName, ENT_QUOTES, 'UTF-8')
            : '—';
        $inner = EmailTemplate::infoBlock('<strong>E-posta:</strong> ' . htmlspecialchars($email, ENT_QUOTES, 'UTF-8'))
            . EmailTemplate::infoBlock('<strong>Görünen ad:</strong> ' . $name);

        self::sendAdminNotification(
            'account_deleted',
            'Hesap Silindi - Hadislerimiz.com',
            'Kullanıcı hesabı silindi',
            $inner
        );
    }

    /** Gelecekteki cron / otomasyon için hazır şablon */
    public static function reengagementEmail(string $email, string $displayName): void
    {
        $appUrl = rtrim(Bootstrap::env('APP_URL', 'https://www.hadislerimiz.com'), '/');
        $name = $displayName !== '' ? htmlspecialchars($displayName, ENT_QUOTES, 'UTF-8') : 'dostumuz';
        $inner = EmailTemplate::infoBlock("Selam {$name},")
            . EmailTemplate::infoBlock('Sizi özledik! Bir süredir Hadislerimiz.com\'a uğramadınız.')
            . EmailTemplate::infoBlock('Tekrar giriş yapıp günün hadislerini okumaya ne dersiniz?');
        $body = EmailTemplate::wrap('Sizi özledik', $inner, 'Hadis Oku', $appUrl . '/hadisler');
        self::send($email, 'Sizi özledik - Hadislerimiz.com', $body);
    }

    /** Gelecekteki haftalık özet için hazır şablon */
    public static function weeklyStatsEmail(string $email, string $displayName, int $readCount, int $favoriteCount): void
    {
        $appUrl = rtrim(Bootstrap::env('APP_URL', 'https://www.hadislerimiz.com'), '/');
        $name = $displayName !== '' ? htmlspecialchars($displayName, ENT_QUOTES, 'UTF-8') : 'dostumuz';
        $inner = EmailTemplate::infoBlock("Selam {$name},")
            . EmailTemplate::infoBlock('Bu haftaki okuma özetiniz:')
            . EmailTemplate::infoBlock("<strong>{$readCount}</strong> hadis okudunuz, <strong>{$favoriteCount}</strong> favoriniz var.");
        $body = EmailTemplate::wrap('Haftalık okuma özeti', $inner, 'Profilime Git', $appUrl . '/giris');
        self::send($email, 'Haftalık Okuma Özetiniz - Hadislerimiz.com', $body);
    }
}
