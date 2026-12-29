<?php

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use PHPOpenSourceSaver\JWTAuth\JWTGuard;

class AuthController extends Controller
{
    /**
     * Get the JWT guard instance.
     */
    private function guard(): JWTGuard
    {
        /** @var JWTGuard $guard */
        $guard = auth('api');

        return $guard;
    }

    /**
     * Register a new user with default role 'user'.
     */
    public function register(RegisterRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => $validated['password'],
        ]);
        $user->refresh();

        return response()->json([
            'message' => 'User berhasil didaftarkan',
            'user' => new UserResource($user),
        ], 201);
    }

    /**
     * Authenticate user and issue a JWT token.
     */
    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->only('email', 'password');
        $guard = $this->guard();
        $token = $guard->attempt($credentials);

        if (! $token) {
            return response()->json([
                'message' => 'Email atau password salah',
            ], 401);
        }

        /** @var User|null $user */
        $user = $guard->user();

        return response()->json([
            'message' => 'Login berhasil',
            'user' => new UserResource($user),
            'token' => $token,
            'token_type' => 'bearer',
        ], 200);
    }

    /**
     * Get the currently authenticated user's profile.
     */
    public function me(): JsonResponse
    {
        /** @var User|null $user */
        $user = $this->guard()->user();

        return response()->json([
            'user' => new UserResource($user),
        ], 200);
    }

    /**
     * Invalidate the current JWT token (logout).
     */
    public function logout(): JsonResponse
    {
        $this->guard()->logout();

        return response()->json([
            'message' => 'Berhasil logout',
        ], 200);
    }
}
