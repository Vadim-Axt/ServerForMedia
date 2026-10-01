Отличный выбор! **PostgreSQL** — идеальное решение для продакшена: база невероятно надежна, прекрасно работает с параллельными запросами от нескольких пользователей, обладает богатыми возможностями для аналитики (окнонные функции, JSONB) и отлично масштабируется.

Вот обновленный план для файла `docs/07-multiuser-plan.md` с учетом перехода на **PostgreSQL**:

```markdown
# План развития проекта: Мультипользовательский медиасервер

## Архитектура и сетевой протокол

### Важное замечание по протоколу
Использование **FTP** нецелесообразно по следующим причинам:
1. Составные веб-браузеры (Chrome, Firefox, Safari) прекратили встроенную поддержку протокола `ftp://`.
2. Элемент HTML5 `` требует поддержки заголовков `Range` (`HTTP 206 Partial Content`) для реализации перемотки и клиенской генерации превью.

**Принятое решение:** Оставить **HTTP/HTTPS** для передачи медиаданных и REST API, добавив слой авторизации через **JWT (JSON Web Tokens)**.

```

---

## Этап 1: Проектирование базы данных (PostgreSQL)

### Выбор СУБД и библиотек

* **СУБД:** PostgreSQL.
* **Драйвер / Query Builder:** `pg` (node-postgres) или `kysely` / `knex` для удобного написания типизированных SQL-запросов без лишней тяжести ORM.

### Схема таблиц (DDL)

```sql
-- Расширение для генерации UUID (если понадобится вместо SERIAL)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Таблица пользователей
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Таблица истории просмотров и прогресса
CREATE TABLE IF NOT EXISTS watch_history (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  video_id VARCHAR(255) NOT NULL,
  progress_seconds DOUBLE PRECISION NOT NULL DEFAULT 0,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT unique_user_video UNIQUE(user_id, video_id)
);

-- Таблица глобальной статистики видео
CREATE TABLE IF NOT EXISTS video_stats (
  video_id VARCHAR(255) PRIMARY KEY,
  views_count INTEGER NOT NULL DEFAULT 0,
  last_viewed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Индексы для быстрой выборки истории и поиска
CREATE INDEX IF NOT EXISTS idx_watch_history_user_id ON watch_history(user_id);
CREATE INDEX IF NOT EXISTS idx_watch_history_updated_at ON watch_history(updated_at DESC);

```

---

## Этап 2: Бэкенд (Node.js / Express + PostgreSQL)

### 1. Подключение к БД и Безопасность

* Подключение пула соединений через `pg.Pool`.
* `bcrypt` (или `argon2`) для хэширования паролей.
* `jsonwebtoken` для работы с авторизационными токенами.
* Реализация `authMiddleware`:
* Извлечение JWT из заголовка `Authorization: Bearer `.
* Верификация токена и внедрение `req.user` в обработчики роутов.



### 2. API Эндпоинты

#### Авторизация (`/api/auth`)

* `POST /api/auth/register` — регистрация (`username`, `password`).
* `POST /api/auth/login` — аутентификация и выдача JWT.
* `GET /api/auth/me` — проверка текущего сеанса.

#### История просмотров (`/api/history`)

* `POST /api/history/progress` — атомарное сохранение прогресса (`UPSERT` / `ON CONFLICT` в Postgres):
```sql
INSERT INTO watch_history (user_id, video_id, progress_seconds, is_completed, updated_at)
VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
ON CONFLICT (user_id, video_id) 
DO UPDATE SET 
  progress_seconds = EXCLUDED.progress_seconds,
  is_completed = EXCLUDED.is_completed,
  updated_at = CURRENT_TIMESTAMP;

```


* `GET /api/history` — список незаконченных и недавних видео текущего пользователя.
* `GET /api/history/:videoId` — получение сохраненного времени для конкретного видео.

#### Статистика (`/api/stats`)

* `GET /api/stats/user` — персональная статистика (суммарное время просмотра, количество полностью просмотренных роликaв).
* `GET /api/stats/global` — общая аналитика по серверу.

---

## Этап 3: Фронтенд (Vue 3 / Pinia)

### 1. Управление состоянием (Pinia Stores)

* **`useAuthStore`**:
* Сохранение JWT в `localStorage`.
* Поля: `user`, `token`, `isAuthenticated`.
* Методы: `login()`, `register()`, `logout()`.


* **`useHistoryStore`**:
* Кэширование точек прогресса для видео.
* Синхронизация времени с сервером.



### 2. Компоненты UI

* **Форма входа / регистрации**:
* Простой интерфейс без сбора e-mail.


* **Плеер с интеграцией прогресса**:
* Чтение `progress_seconds` при старте и автоматический переход на нужную секунду.
* Throttling (отправка запроса сохранения раз в 5–10 секунд во время воспроизведения).


* **Раздел «История и Статистика»**:
* Блок "Продолжить просмотр" на главной странице.
* Панель с метриками активного пользователя.



---

## Этап 4: Инфраструктура, Docker и Развертывание

1. **Docker Compose**:

* Создание `docker-compose.yml` для удобного запуска инстанса `postgres` и сервиса Node.js одной командой.

2. **HTTPS / TLS-шифрование**:

* Настройка Nginx в качестве Reverse Proxy с SSL-сертификатом.

3. **Сеть и Внешний доступ**:

* Настройка туннеля (Cloudflare Tunnels, Tailscale) для безопасного подключения друзей без белого IP.

