<?php

declare(strict_types=1);

use App\Bootstrap;
use App\Controllers\AdminController;
use App\Controllers\AuthController;
use App\Controllers\BlogCategoryController;
use App\Controllers\BlogController;
use App\Controllers\BlogAdminController;
use App\Controllers\CategoryController;
use App\Controllers\CommentController;
use App\Controllers\ContactController;
use App\Controllers\HadithController;
use App\Controllers\HeroHadithController;
use App\Controllers\LogController;
use App\Controllers\MaintenanceController;
use App\Controllers\MigrationController;
use App\Controllers\PrayerTimesController;
use App\Controllers\QuranController;
use App\Controllers\QuranAdminController;
use App\Controllers\QuranUserController;
use App\Controllers\ReligiousDateAdminController;
use App\Controllers\ReligiousDateController;
use App\Controllers\SiteController;
use App\Controllers\TagController;
use App\Controllers\UserController;
use App\Response;
use App\Router;

require dirname(__DIR__) . '/vendor/autoload.php';

Bootstrap::loadEnv(dirname(__DIR__) . '/config/.env');
Response::cors();

$router = new Router();

// Auth
$router->post('/auth/register', fn () => AuthController::register());
$router->post('/auth/login', fn () => AuthController::login());
$router->post('/auth/verify-email', fn () => AuthController::verifyEmail());
$router->post('/auth/forgot-password', fn () => AuthController::forgotPassword());
$router->post('/auth/reset-password', fn () => AuthController::resetPassword());
$router->get('/auth/me', fn ($p, $u) => AuthController::me($p, $u), auth: true);
$router->put('/auth/me', fn ($p, $u) => AuthController::updateMe($p, $u), auth: true);
$router->post('/auth/change-password', fn ($p, $u) => AuthController::changePassword($p, $u), auth: true);
$router->post('/auth/resend-verification', fn ($p, $u) => AuthController::resendVerification($p, $u), auth: true);
$router->post('/auth/request-email-change', fn ($p, $u) => AuthController::requestEmailChange($p, $u), auth: true);
$router->post('/auth/confirm-email-change', fn () => AuthController::confirmEmailChange());
$router->post('/auth/avatar/preset', fn ($p, $u) => AuthController::updateAvatarPreset($p, $u), auth: true);
$router->post('/auth/avatar/upload', fn ($p, $u) => AuthController::uploadAvatar($p, $u), auth: true);
$router->post('/auth/logout', fn ($p, $u) => AuthController::logout(), auth: true);
$router->put('/auth/notification-preferences', fn ($p, $u) => AuthController::updateNotificationPreferences($p, $u), auth: true);
$router->delete('/auth/account', fn ($p, $u) => AuthController::deleteAccount($p, $u), auth: true);

// Hadiths (specific routes before /hadiths/{id})
$router->get('/hadiths', fn () => HadithController::index());
$router->get('/hadiths/random', fn () => HadithController::random());
$router->get('/hadiths/search', fn () => HadithController::search());
$router->get('/hadiths/category/slug/{slug}', fn ($p) => HadithController::byCategorySlug($p));
$router->get('/hadiths/category/{categoryId}', fn ($p) => HadithController::byCategory($p));
$router->get('/hadiths/{hadithId}/tags', fn ($p) => TagController::forHadith($p));
$router->get('/hadiths/{hadithId}/citations', fn ($p) => HadithController::citations($p));
$router->get('/hadiths/{hadithId}/navigation', fn ($p) => HadithController::navigation($p));
$router->get('/hadiths/{hadithId}/comments', fn ($p) => CommentController::listForHadith($p));
$router->post('/hadiths/{hadithId}/comments', fn ($p, $u) => CommentController::create($p, $u), auth: true);
$router->get('/hadiths/{id}', fn ($p) => HadithController::show($p));

// Categories
$router->get('/categories', fn () => CategoryController::index());
$router->get('/categories/grouped', fn () => CategoryController::grouped());
$router->get('/categories/slug/{slug}', fn ($p) => CategoryController::showBySlug($p));

// Tags (specific routes before /tags/{slug})
$router->get('/tags/top', fn () => TagController::top());
$router->get('/tags', fn () => TagController::index());
$router->get('/tags/parent/{parentId}/children', fn ($p) => TagController::children($p));
$router->get('/tags/{tagId}/hadiths', fn ($p) => TagController::hadiths($p));
$router->get('/tags/{slug}', fn ($p) => TagController::show($p));

// Quran
$router->get('/quran/translations', fn () => QuranController::translations());
$router->get('/quran/surahs', fn () => QuranController::surahs());
$router->get('/quran/surahs/slug/{surahSlug}', fn ($p) => QuranController::surahBySlug($p));
$router->get('/quran/surahs/{surahId}/verses', fn ($p) => QuranController::verses($p));
$router->get('/user/quran-preference', fn ($p, $u) => QuranController::getPreference($p, $u), auth: true);
$router->put('/user/quran-preference', fn ($p, $u) => QuranController::updatePreference($p, $u), auth: true);
$router->get('/user/quran/surahs/{surahId}/states', fn ($p, $u) => QuranUserController::verseStatesForSurah($p, $u), auth: true);
$router->get('/user/quran/favorites', fn ($p, $u) => QuranUserController::listFavoriteVerses($p, $u), auth: true);
$router->post('/user/quran/favorites/{verseId}', fn ($p, $u) => QuranUserController::toggleFavorite($p, $u), auth: true);
$router->post('/user/quran/read/{verseId}', fn ($p, $u) => QuranUserController::toggleRead($p, $u), auth: true);
$router->post('/user/quran/memorized/{verseId}', fn ($p, $u) => QuranUserController::toggleMemorized($p, $u), auth: true);
$router->get('/user/quran/stats', fn ($p, $u) => QuranUserController::stats($p, $u), auth: true);
$router->post('/user/quran/khatm/start', fn ($p, $u) => QuranUserController::startKhatm($p, $u), auth: true);
$router->post('/user/quran/khatm/cancel', fn ($p, $u) => QuranUserController::cancelKhatm($p, $u), auth: true);
$router->get('/user/quran/khatm/active', fn ($p, $u) => QuranUserController::activeKhatm($p, $u), auth: true);

// Blog
$router->get('/blog/categories', fn () => BlogCategoryController::indexPublic());
$router->get('/blog/posts', fn () => BlogController::index());
$router->get('/blog/posts/{slug}', fn ($p) => BlogController::show($p));
$router->post('/blog/posts/{slug}/view', fn ($p) => BlogController::recordView($p));

// Religious dates
$router->get('/religious-dates/feed.ics', fn () => ReligiousDateController::icalFeed());
$router->get('/religious-dates/today', fn () => ReligiousDateController::today());
$router->get('/religious-dates/years', fn () => ReligiousDateController::years());
$router->get('/religious-dates', fn () => ReligiousDateController::index());

// Prayer times (Diyanet proxy)
$router->get('/prayer-times/countries', fn () => PrayerTimesController::countries());
$router->get('/prayer-times/states/{countryId}', fn ($p) => PrayerTimesController::states($p));
$router->get('/prayer-times/cities/{stateId}', fn ($p) => PrayerTimesController::cities($p));
$router->get('/prayer-times/daily/{cityId}', fn ($p) => PrayerTimesController::daily($p));
$router->get('/prayer-times/weekly/{cityId}', fn ($p) => PrayerTimesController::weekly($p));

// Site (public)
$router->get('/site/footer', fn () => SiteController::footer());
$router->get('/site/social-links', fn () => SiteController::socialLinks());
$router->get('/hero-hadith/random', fn () => HeroHadithController::random());

// Contact & logs
$router->post('/contact', fn () => ContactController::submit());
$router->post('/logs', fn () => LogController::submit());

// User (authenticated)
$router->get('/user/hadith-status', fn ($p, $u) => UserController::batchHadithStatus($p, $u), auth: true);
$router->get('/user/favorites', fn ($p, $u) => UserController::listFavorites($p, $u), auth: true);
$router->post('/user/favorites', fn ($p, $u) => UserController::addFavorite($p, $u), auth: true);
$router->delete('/user/favorites/{hadithId}', fn ($p, $u) => UserController::removeFavorite($p, $u), auth: true);
$router->get('/user/favorites/{hadithId}', fn ($p, $u) => UserController::isFavorite($p, $u), auth: true);
$router->get('/user/history', fn ($p, $u) => UserController::listHistory($p, $u), auth: true);
$router->get('/user/history/{hadithId}', fn ($p, $u) => UserController::isInHistory($p, $u), auth: true);
$router->post('/user/history', fn ($p, $u) => UserController::addHistory($p, $u), auth: true);
$router->delete('/user/history/{hadithId}', fn ($p, $u) => UserController::removeHistory($p, $u), auth: true);
$router->put('/user/prayer-preference', fn ($p, $u) => UserController::updatePrayerPreference($p, $u), auth: true);
$router->put('/user/reading-preferences', fn ($p, $u) => UserController::updateReadingPreferences($p, $u), auth: true);
$router->get('/user/stats', fn ($p, $u) => UserController::stats($p, $u), auth: true);

// Admin
$router->get('/admin/hadiths', fn () => AdminController::listHadiths(), admin: true);
$router->post('/admin/hadiths', fn () => AdminController::createHadith(), admin: true);
$router->post('/admin/hadiths/generate-explanation', fn () => AdminController::generateExplanation(), admin: true);
$router->put('/admin/hadiths/{id}', fn ($p) => AdminController::updateHadith($p), admin: true);
$router->delete('/admin/hadiths/{id}', fn ($p) => AdminController::deleteHadith($p), admin: true);

$router->post('/admin/categories', fn () => AdminController::createCategory(), admin: true);
$router->put('/admin/categories/{id}', fn ($p) => AdminController::updateCategory($p), admin: true);
$router->delete('/admin/categories/{id}', fn ($p) => AdminController::deleteCategory($p), admin: true);

$router->get('/admin/tags', fn () => AdminController::listTags(), admin: true);
$router->post('/admin/tags', fn () => AdminController::createTag(), admin: true);
$router->put('/admin/tags/{id}', fn ($p) => AdminController::updateTag($p), admin: true);
$router->delete('/admin/tags/{id}', fn ($p) => AdminController::deleteTag($p), admin: true);

$router->get('/admin/feedback', fn () => AdminController::listFeedback(), admin: true);
$router->put('/admin/feedback/{id}', fn ($p) => AdminController::updateFeedback($p), admin: true);

$router->get('/admin/comments', fn () => CommentController::adminList(), admin: true);
$router->put('/admin/comments/{id}', fn ($p, $u) => CommentController::adminUpdate($p, $u), admin: true);

$router->get('/admin/logs', fn () => AdminController::listLogs(), admin: true);
$router->put('/admin/logs/{id}', fn ($p) => AdminController::updateLog($p), admin: true);

$router->get('/admin/site-settings/footer', fn () => SiteController::getFooterSettings(), admin: true);
$router->put('/admin/site-settings/footer', fn () => SiteController::updateFooterSettings(), admin: true);
$router->get('/admin/site-settings/social-links', fn () => SiteController::getSocialLinkSettings(), admin: true);
$router->put('/admin/site-settings/social-links', fn () => SiteController::updateSocialLinkSettings(), admin: true);
$router->get('/admin/site-settings/email-notifications', fn () => SiteController::getEmailNotificationSettings(), admin: true);
$router->put('/admin/site-settings/email-notifications', fn () => SiteController::updateEmailNotificationSettings(), admin: true);

$router->get('/admin/hero-hadiths', fn () => HeroHadithController::listAdmin(), admin: true);
$router->post('/admin/hero-hadiths', fn () => HeroHadithController::create(), admin: true);
$router->put('/admin/hero-hadiths/{id}', fn ($p) => HeroHadithController::update($p), admin: true);
$router->delete('/admin/hero-hadiths/{id}', fn ($p) => HeroHadithController::delete($p), admin: true);

$router->get('/admin/quran/import-status', fn () => QuranAdminController::importStatus(), admin: true);
$router->post('/admin/quran/import', fn () => QuranAdminController::runImport(), admin: true);
$router->post('/admin/quran/restore', fn () => QuranAdminController::restore(), admin: true);

$router->get('/admin/users', fn () => AdminController::listUsers(), admin: true);
$router->put('/admin/users/{id}', fn ($p, $u) => AdminController::updateUser($p, $u), admin: true);
$router->delete('/admin/users/{id}', fn ($p, $u) => AdminController::deleteUser($p, $u), admin: true);

$router->get('/admin/religious-dates', fn () => ReligiousDateAdminController::index(), admin: true);
$router->post('/admin/religious-dates', fn () => ReligiousDateAdminController::create(), admin: true);
$router->put('/admin/religious-dates/{id}', fn ($p) => ReligiousDateAdminController::update($p), admin: true);
$router->delete('/admin/religious-dates/{id}', fn ($p) => ReligiousDateAdminController::delete($p), admin: true);

$router->get('/admin/blog/posts', fn () => BlogAdminController::index(), admin: true);
$router->post('/admin/blog/posts', fn ($p, $u) => BlogAdminController::create($u), admin: true);
$router->post('/admin/blog/cover', fn () => BlogAdminController::uploadCover(), admin: true);
$router->put('/admin/blog/posts/{id}', fn ($p) => BlogAdminController::update($p), admin: true);
$router->delete('/admin/blog/posts/{id}', fn ($p) => BlogAdminController::delete($p), admin: true);

$router->get('/admin/blog/categories', fn () => BlogCategoryController::indexAdmin(), admin: true);
$router->post('/admin/blog/categories', fn () => BlogCategoryController::create(), admin: true);
$router->put('/admin/blog/categories/{id}', fn ($p) => BlogCategoryController::update($p), admin: true);
$router->delete('/admin/blog/categories/{id}', fn ($p) => BlogCategoryController::delete($p), admin: true);

$router->get('/admin/maintenance', fn () => MaintenanceController::status(), admin: true);
$router->post('/admin/maintenance/run', fn () => MaintenanceController::run(), admin: true);

$router->get('/admin/migrations', fn () => MigrationController::index(), admin: true);
$router->post('/admin/migrations/run', fn ($p, $u) => MigrationController::run($p, $u), admin: true);

$uri = $_SERVER['REQUEST_URI'] ?? '/';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$router->dispatch($method, $uri);
