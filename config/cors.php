<?php

$frontendOrigins = array_values(array_filter(array_map(
    'trim',
    explode(',', (string) env('FRONTEND_URL', ''))
)));

$defaultOrigins = [
    'http://127.0.0.1:5500',
    'http://localhost:5500',
];

$allowedOrigins = in_array('*', $frontendOrigins, true)
    ? ['*']
    : array_values(array_unique(array_merge($defaultOrigins, $frontendOrigins)));

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    |
    | Set FRONTEND_URL di Railway (bisa satu URL Vercel, beberapa URL dipisah
    | koma, atau "*" untuk semua origin). Akses lokal Live Server (port 5500)
    | tetap diizinkan secara default.
    |
    */

    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    'allowed_origins' => $allowedOrigins,

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    // FlipPlay memakai Bearer JWT di header Authorization (bukan cookie).
    'supports_credentials' => false,

];
