<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class FlipPlayApiTest extends TestCase
{
    use RefreshDatabase;

    private function getTokenFor(string $email, string $password = 'password123'): string
    {
        $response = $this->postJson('/api/auth/login', [
            'email' => $email,
            'password' => $password,
        ]);

        $response->assertOk();

        return $response->json('token');
    }

    public function test_seeder_populates_users_creator_and_media(): void
    {
        $this->seed();

        $this->assertGreaterThanOrEqual(4, User::count());
        $this->assertDatabaseHas('users', [
            'email' => 'creator@flipplay.test',
            'role' => 'creator',
        ]);
        $this->assertGreaterThanOrEqual(6, Media::count());
    }

    public function test_jwt_auth_register_login_me_and_logout_blacklist(): void
    {
        $registerResponse = $this->postJson('/api/auth/register', [
            'name' => 'Pengguna Baru',
            'email' => 'baru@flipplay.test',
            'password' => 'password123',
            'role' => 'creator', // Must be ignored; default role must remain 'user'
        ]);

        $registerResponse->assertStatus(201)
            ->assertJsonPath('user.email', 'baru@flipplay.test')
            ->assertJsonPath('user.role', 'user');

        $this->assertDatabaseHas('users', [
            'email' => 'baru@flipplay.test',
            'role' => 'user',
        ]);

        $this->postJson('/api/auth/login', [
            'email' => 'baru@flipplay.test',
            'password' => 'wrong-password',
        ])->assertStatus(401);

        $this->getJson('/api/auth/me')->assertStatus(401);

        $token = $this->getTokenFor('baru@flipplay.test');

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.email', 'baru@flipplay.test');

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/auth/logout')
            ->assertOk()
            ->assertExactJson(['message' => 'Berhasil logout']);

        // Logged-out token must be rejected
        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/auth/me')
            ->assertStatus(401);
    }

    public function test_public_catalog_and_rbac_protection(): void
    {
        $this->seed();

        // Public endpoints remain accessible without token
        $this->getJson('/api/media?search=Jujutsu')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Jujutsu Kaisen');

        $firstMedia = Media::first();
        $this->getJson("/api/media/{$firstMedia->id}")
            ->assertOk()
            ->assertJsonStructure(['data' => ['id', 'title', 'file_path', 'file_url', 'users']]);

        // Protected endpoints reject unauthenticated requests with 401
        $this->getJson('/api/users')->assertStatus(401);
        $this->getJson('/api/creator/media')->assertStatus(401);
        $this->postJson('/api/creator/media', [])->assertStatus(401);

        // Regular user token can access user collection, but is forbidden (403) in Creator Studio
        $userToken = $this->getTokenFor('raka@flipplay.test');

        $this->withHeader('Authorization', "Bearer {$userToken}")
            ->getJson('/api/users')
            ->assertOk();

        $this->withHeader('Authorization', "Bearer {$userToken}")
            ->getJson('/api/creator/media')
            ->assertStatus(403);

        $this->withHeader('Authorization', "Bearer {$userToken}")
            ->postJson('/api/creator/media', [
                'title' => 'Blocked Media',
                'type' => 'anime',
                'genre' => 'Action',
            ])->assertStatus(403);

        $this->withHeader('Authorization', "Bearer {$userToken}")
            ->postJson('/api/media', [
                'title' => 'Blocked Media',
                'type' => 'anime',
                'genre' => 'Action',
            ])->assertStatus(403);
    }

    public function test_creator_studio_crud_and_public_disk_file_upload(): void
    {
        $this->seed();
        Storage::fake('public');

        $creatorToken = $this->getTokenFor('creator@flipplay.test');
        $headers = ['Authorization' => "Bearer {$creatorToken}"];

        $this->withHeaders($headers)
            ->getJson('/api/creator/media')
            ->assertOk();

        // Invalid file type must fail validation with 422
        $invalidFile = UploadedFile::fake()->create('malware.php', 50);
        $this->withHeaders($headers)
            ->postJson('/api/creator/media', [
                'title' => 'Invalid Upload',
                'type' => 'anime',
                'genre' => 'Action',
                'file_path' => $invalidFile,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['file_path']);

        // Valid upload stores file on public disk and returns file_path + file_url
        $cover = UploadedFile::fake()->image('vinland.jpg');
        $createResponse = $this->withHeaders($headers)
            ->post('/api/creator/media', [
                'title' => 'Vinland Saga',
                'type' => 'anime',
                'genre' => 'Action, Historical',
                'episodes' => 48,
                'release_year' => 2019,
                'rating' => 8.8,
                'description' => 'Kisah perjalanan Thorfinn.',
                'file_path' => $cover,
            ], ['Accept' => 'application/json']);

        $createResponse->assertStatus(201)
            ->assertJsonPath('data.title', 'Vinland Saga');

        $mediaId = $createResponse->json('data.id');
        $firstFilePath = $createResponse->json('data.file_path');
        $fileUrl = $createResponse->json('data.file_url');

        $this->assertNotNull($firstFilePath);
        $this->assertStringContainsString('/storage/', $fileUrl);
        Storage::disk('public')->assertExists($firstFilePath);

        // Replacing image deletes the previous file and stores the new one
        $newCover = UploadedFile::fake()->image('vinland-v2.png');
        $updateResponse = $this->withHeaders($headers)
            ->post("/api/creator/media/{$mediaId}", [
                '_method' => 'PUT',
                'title' => 'Vinland Saga',
                'rating' => 9.1,
                'file_path' => $newCover,
            ], ['Accept' => 'application/json']);

        $updateResponse->assertOk()
            ->assertJsonPath('data.rating', 9.1);

        $secondFilePath = $updateResponse->json('data.file_path');
        Storage::disk('public')->assertMissing($firstFilePath);
        Storage::disk('public')->assertExists($secondFilePath);

        // Deleting media removes the stored file as well
        $this->withHeaders($headers)
            ->deleteJson("/api/creator/media/{$mediaId}")
            ->assertOk()
            ->assertExactJson(['message' => 'Media berhasil dihapus']);

        Storage::disk('public')->assertMissing($secondFilePath);
    }

    public function test_user_collection_endpoints_work_with_jwt(): void
    {
        $this->seed();

        $user = User::where('email', 'raka@flipplay.test')->firstOrFail();
        $token = $this->getTokenFor($user->email);
        $headers = ['Authorization' => "Bearer {$token}"];

        $unattachedMedia = Media::whereDoesntHave('users', fn ($q) => $q->where('users.id', $user->id))->first();

        $this->withHeaders($headers)
            ->getJson("/api/users/{$user->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $user->id);

        $this->withHeaders($headers)
            ->postJson("/api/users/{$user->id}/collection", ['media_id' => $unattachedMedia->id])
            ->assertStatus(201)
            ->assertExactJson(['message' => 'Media berhasil ditambahkan ke koleksi']);

        $this->withHeaders($headers)
            ->postJson("/api/users/{$user->id}/collection", ['media_id' => $unattachedMedia->id])
            ->assertStatus(409)
            ->assertExactJson(['message' => 'Media sudah ada di koleksi']);

        $this->withHeaders($headers)
            ->deleteJson("/api/users/{$user->id}/collection/{$unattachedMedia->id}")
            ->assertOk()
            ->assertExactJson(['message' => 'Media berhasil dihapus dari koleksi']);

        $this->withHeaders($headers)
            ->deleteJson("/api/users/{$user->id}/collection/{$unattachedMedia->id}")
            ->assertStatus(404)
            ->assertExactJson(['message' => 'Media tidak ditemukan di koleksi pengguna']);
    }
}
