-- ============================================
-- Полная инициализация базы PostgreSQL для VK Cloud
-- Выполните этот скрипт один раз при создании базы
-- ============================================

-- 1. Таблица городов
CREATE TABLE IF NOT EXISTS cities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  region text,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- 2. Таблица поездок
CREATE TABLE IF NOT EXISTS trips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_city text NOT NULL,
  to_city text NOT NULL,
  trip_date date NOT NULL,
  trip_time text NOT NULL,
  seats integer NOT NULL DEFAULT 1,
  price text,
  description text,
  contact text NOT NULL,
  author_name text NOT NULL,
  trip_type text NOT NULL DEFAULT 'driver' CHECK (trip_type IN ('driver', 'passenger')),
  author_vk_id text,
  created_at timestamptz DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '3 days')
);

-- Индексы для производительности
CREATE INDEX IF NOT EXISTS idx_trips_created_at ON trips (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_trips_trip_date ON trips (trip_date);
CREATE INDEX IF NOT EXISTS trips_expires_at_idx ON trips (expires_at);
CREATE INDEX IF NOT EXISTS trips_author_vk_id_idx ON trips (author_vk_id);

-- 3. Расширение для периодических задач (автоочистка просроченных поездок)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Функция удаления просроченных поездок
CREATE OR REPLACE FUNCTION delete_expired_trips()
RETURNS void
LANGUAGE sql
AS $$
  DELETE FROM trips WHERE expires_at < now();
$$;

-- Ежедневный запуск очистки (каждый день в 03:00 MSK = 00:00 UTC)
SELECT cron.schedule(
  'delete-expired-trips',
  '0 0 * * *',
  $$ SELECT delete_expired_trips(); $$
);

-- 4. Начальные данные - города с регионами
INSERT INTO cities (name, region, is_default) VALUES
  -- Оренбургская область
  ('Оренбург', 'Оренбургская область', true),
  ('Орск', 'Оренбургская область', true),
  ('Новотроицк', 'Оренбургская область', true),
  ('Бузулук', 'Оренбургская область', true),
  ('Бугуруслан', 'Оренбургская область', true),
  ('Акбулак', 'Оренбургская область', true),
  -- Челябинская область
  ('Челябинск', 'Челябинская область', true),
  ('Магнитогорск', 'Челябинская область', true),
  ('Миасс', 'Челябинская область', true),
  ('Златоуст', 'Челябинская область', true),
  -- Свердловская область
  ('Екатеринбург', 'Свердловская область', true),
  ('Нижний Тагил', 'Свердловская область', true),
  ('Каменск-Уральский', 'Свердловская область', true),
  ('Первоуральск', 'Свердловская область', true),
  -- Башкортостан
  ('Уфа', 'Башкортостан', true),
  ('Стерлитамак', 'Башкортостан', true),
  ('Салават', 'Башкортостан', true),
  ('Нефтекамск', 'Башкортостан', true),
  ('Кумертау', 'Башкортостан', true)
ON CONFLICT (name) DO NOTHING;

-- Готово! База инициализирована.
