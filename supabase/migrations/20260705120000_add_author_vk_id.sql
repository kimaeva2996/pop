-- Привязка поездки к пользователю, который её создал.
-- Значение формата "vk:<id>" (в VK Mini App) или "device:<uuid>" (вне VK).
-- Позволяет ограничить удаление и редактирование поездки только её автором.

ALTER TABLE trips
  ADD COLUMN IF NOT EXISTS author_vk_id text;

CREATE INDEX IF NOT EXISTS trips_author_vk_id_idx ON trips (author_vk_id);
