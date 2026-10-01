-- db/schema.sql

-- 1. Таблица пользователей
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255), -- NULL для гостей
  is_guest BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Таблица истории просмотров
CREATE TABLE IF NOT EXISTS watch_history (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  video_id VARCHAR(255) NOT NULL,
  progress_seconds DOUBLE PRECISION NOT NULL DEFAULT 0,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT unique_user_video UNIQUE(user_id, video_id)
);

-- 3. Одобренные (кастомные) названия видео
CREATE TABLE IF NOT EXISTS video_custom_names (
  video_id VARCHAR(255) PRIMARY KEY,
  custom_name VARCHAR(255) NOT NULL,
  approved_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Предложения по переименованию видео (query_video_name)
CREATE TABLE IF NOT EXISTS query_video_name (
  id SERIAL PRIMARY KEY,
  video_id VARCHAR(255) NOT NULL,
  right_name VARCHAR(255) NOT NULL,  -- Оригинальное/текущее имя
  query_name VARCHAR(255) NOT NULL,  -- Предлагаемое имя
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  result VARCHAR(20) NOT NULL DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  resolved_at TIMESTAMP WITH TIME ZONE
);

-- Индексы
CREATE INDEX IF NOT EXISTS idx_watch_history_user ON watch_history(user_id);
CREATE INDEX IF NOT EXISTS idx_query_video_status ON query_video_name(result);