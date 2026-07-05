/*
  Автоматическое удаление прошедших поездок.

  1. Добавляем в таблицу trips колонку expires_at (timestamptz).
     По умолчанию поездка "живёт" 3 дня с момента создания.
  2. Проставляем expires_at существующим записям.
  3. Создаём функцию для удаления просроченных поездок.
  4. Планируем ежедневный запуск через pg_cron.
*/

-- 1. Колонка со сроком жизни поездки
ALTER TABLE trips
  ADD COLUMN IF NOT EXISTS expires_at timestamptz NOT NULL DEFAULT (now() + interval '3 days');

-- Проставляем срок существующим записям (3 дня от даты создания)
UPDATE trips
  SET expires_at = created_at + interval '3 days'
  WHERE expires_at IS NULL;

-- Индекс для быстрой фильтрации активных поездок
CREATE INDEX IF NOT EXISTS trips_expires_at_idx ON trips (expires_at);

-- 3. Функция удаления просроченных поездок
CREATE OR REPLACE FUNCTION delete_expired_trips()
RETURNS void
LANGUAGE sql
AS $$
  DELETE FROM trips WHERE expires_at < now();
$$;

-- 4. Ежедневный запуск через pg_cron (каждый день в 03:00 UTC)
CREATE EXTENSION IF NOT EXISTS pg_cron;

SELECT cron.schedule(
  'delete-expired-trips',
  '0 3 * * *',
  $$ SELECT delete_expired_trips(); $$
);
