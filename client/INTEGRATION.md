# Интеграция с текущим Express API

Фронт использует:

- `GET /api/videos?page=1&limit=12&q=...`
- `GET /api/videos/:id` для видео-потока и превью;
- `GET /api/history/video/:videoId` для восстановления прогресса;
- `POST /api/history/progress` для сохранения прогресса;
- `POST /api/auth/login` оставлен в API-слое для последующего экрана авторизации.

## Нужны 3 исправления в `videoController.js`

1. `size: stat.size` → `size: stats.size`.
2. `customNamesRes.rowCount.map(...)` → `customNamesRes.rows.map(...)`.
3. `Content-Range` должен быть `bytes ${start}-${end}/${fileSize}`.

Иначе клиент сможет получить список только после исправления ошибок бэкенда, а размер файла не будет приходить в карточку.
