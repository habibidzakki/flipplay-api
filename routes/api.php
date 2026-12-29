<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\MediaController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

// Public Authentication Routes
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
});

// Public Catalog Routes
Route::apiResource('media', MediaController::class)
    ->only(['index', 'show'])
    ->parameters(['media' => 'media']);

// Protected Routes (Authenticated Users & Creators)
Route::middleware('auth:api')->group(function () {
    Route::prefix('auth')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
    });

    Route::get('/users', [UserController::class, 'index']);
    Route::get('/users/{user}', [UserController::class, 'show']);
    Route::post('/users/{user}/collection', [UserController::class, 'addToCollection']);
    Route::delete('/users/{user}/collection/{media}', [UserController::class, 'removeFromCollection']);

    // Creator Studio Routes (Creator Role Only)
    Route::middleware('role:creator')->group(function () {
        Route::apiResource('media', MediaController::class)
            ->except(['index', 'show'])
            ->parameters(['media' => 'media']);

        Route::prefix('creator')->name('creator.')->group(function () {
            Route::apiResource('media', MediaController::class)
                ->parameters(['media' => 'media']);
        });
    });
});
