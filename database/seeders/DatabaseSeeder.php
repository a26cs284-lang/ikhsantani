<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $owner = User::query()->firstOrNew(['email' => 'usmannasution141@gmail.com']);

        if (! $owner->exists) {
            $owner->forceFill([
                'name' => 'Bapak Usman Nasution',
                'password' => 'password',
                'email_verified_at' => now(),
            ])->save();
        }
    }
}
