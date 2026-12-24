<?php

$frontendOrigins = array_values(array_filter(array_map(
    static fn (string $origin): string => rtrim(trim($origin), '/'),
    explode(',', (string) env('FRONTEND_URL', '*'))
)));

$defaultOrigins = [
    'https://flipplay-180.vercel.app',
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
    | Mengizinkan domain frontend produksi Vercel, Live Server lokal, dan
    | nilai env FRONTEND_URL (default "*" selama supports_credentials false).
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
