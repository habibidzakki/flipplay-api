#!/bin/sh
set -e

echo "Starting FlipPlay Laravel API..."

# Buat symlink public/storage -> storage/app/public (aman dijalankan ulang)
php artisan storage:link --force || true

# Jalankan migrasi database di environment production
php artisan migrate --force

# Jalankan server Laravel pada port yang disediakan Railway ($PORT)
exec php artisan serve --host=0.0.0.0 --port="${PORT:-8000}"
