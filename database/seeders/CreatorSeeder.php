<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class CreatorSeeder extends Seeder
{
    /**
     * Seed creator accounts for FlipPlay Creator Studio.
     */
    public function run(): void
    {
        $creator = User::firstOrNew(['email' => 'creator@flipplay.test']);
        $creator->name = 'Creator Studio FlipPlay';
        $creator->password = 'password123';
        // Role is intentionally assigned explicitly rather than via mass assignment.
        $creator->role = 'creator';
        $creator->save();
    }
}
