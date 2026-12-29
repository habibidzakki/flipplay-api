<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreMediaRequest;
use App\Http\Requests\UpdateMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Storage;

class MediaController extends Controller
{
    /**
     * Display a paginated listing of media, optionally filtered by title.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Media::query();

        if ($request->filled('search')) {
            $query->where('title', 'like', "%{$request->search}%");
        }

        return MediaResource::collection($query->paginate(10));
    }

    /**
     * Store a newly created media item (with optional thumbnail upload to public disk).
     */
    public function store(StoreMediaRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['rating'] = $data['rating'] ?? 0;
        $data['release_year'] = $data['release_year'] ?? (int) date('Y');
        $data['episodes'] = ($data['type'] ?? null) === 'movie'
            ? 1
            : ($data['episodes'] ?? 1);

        if ($request->hasFile('file_path')) {
            $data['file_path'] = $request->file('file_path')->store('media', 'public');
        }

        $media = Media::create($data);
        $media->refresh();

        return (new MediaResource($media))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Display the specified media along with users who saved it.
     */
    public function show(Media $media): MediaResource
    {
        $media->load('users');

        return new MediaResource($media);
    }

    /**
     * Update the specified media item, replacing any uploaded file cleanly.
     */
    public function update(UpdateMediaRequest $request, Media $media): JsonResponse
    {
        $data = $request->validated();

        if (array_key_exists('rating', $data) && $data['rating'] === null) {
            $data['rating'] = 0;
        }

        if (array_key_exists('release_year', $data) && $data['release_year'] === null) {
            $data['release_year'] = (int) date('Y');
        }

        $effectiveType = $data['type'] ?? $media->type;
        if ($effectiveType === 'movie') {
            $data['episodes'] = 1;
        } elseif (array_key_exists('episodes', $data) && $data['episodes'] === null) {
            $data['episodes'] = 1;
        }

        if ($request->hasFile('file_path')) {
            if ($media->file_path) {
                Storage::disk('public')->delete($media->file_path);
            }
            $data['file_path'] = $request->file('file_path')->store('media', 'public');
        } else {
            unset($data['file_path']);
        }

        $media->update($data);

        return (new MediaResource($media))
            ->response()
            ->setStatusCode(200);
    }

    /**
     * Remove the specified media item and its stored file from disk.
     */
    public function destroy(Media $media): JsonResponse
    {
        if ($media->file_path) {
            Storage::disk('public')->delete($media->file_path);
        }

        $media->delete();

        return response()->json([
            'message' => 'Media berhasil dihapus',
        ], 200);
    }
}
