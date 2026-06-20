<?php

declare(strict_types=1);

namespace App;

final class EmailTemplate
{
    /**
     * Standart Hadislerimiz.com e-posta şablonu (sarı arka plan, beyaz kart, logo).
     */
    public static function wrap(
        string $heading,
        string $bodyHtml,
        ?string $buttonLabel = null,
        ?string $buttonUrl = null
    ): string {
        $appUrl = rtrim(Bootstrap::env('APP_URL', 'https://www.hadislerimiz.com'), '/');
        $siteName = Bootstrap::env('SMTP_FROM_NAME', 'Hadislerimiz.com');
        $logoUrl = $appUrl . '/pictures/logos/logo.png';
        $year = date('Y');

        $buttonHtml = '';
        if ($buttonLabel !== null && $buttonUrl !== null) {
            $buttonHtml = '<p style="margin:28px 0;text-align:center;">'
                . '<a href="' . htmlspecialchars($buttonUrl, ENT_QUOTES, 'UTF-8') . '" '
                . 'style="display:inline-block;background:#d97706;color:#ffffff;text-decoration:none;'
                . 'font-size:15px;font-weight:600;padding:12px 28px;border-radius:10px;">'
                . htmlspecialchars($buttonLabel, ENT_QUOTES, 'UTF-8')
                . '</a></p>';
        }

        $headingEsc = htmlspecialchars($heading, ENT_QUOTES, 'UTF-8');
        $siteNameEsc = htmlspecialchars($siteName, ENT_QUOTES, 'UTF-8');

        return <<<HTML
<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{$headingEsc}</title>
</head>
<body style="margin:0;padding:0;background:#fef3c7;font-family:Georgia,'Times New Roman',serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:linear-gradient(135deg,#fef3c7 0%,#fde68a 100%);padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(120,53,15,0.12);">
          <tr>
            <td style="padding:28px 32px 20px;text-align:center;border-bottom:1px solid #fde68a;">
              <img src="{$logoUrl}" alt="{$siteNameEsc}" width="120" height="auto" style="display:block;margin:0 auto 12px;max-width:160px;height:auto;">
              <p style="margin:0;font-size:22px;font-weight:700;color:#1c1917;letter-spacing:-0.5px;">{$siteNameEsc}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px 32px;color:#44403c;font-size:16px;line-height:1.65;">
              <h1 style="margin:0 0 16px;font-size:20px;color:#1c1917;font-weight:700;">{$headingEsc}</h1>
              {$bodyHtml}
              {$buttonHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:16px 32px 24px;text-align:center;font-size:12px;color:#a8a29e;border-top:1px solid #f5f5f4;">
              &copy; {$year} {$siteNameEsc}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
HTML;
    }

    public static function infoBlock(string $text): string
    {
        return '<p style="margin:0 0 14px;">' . $text . '</p>';
    }
}
