/**
 * REST API для VK Mini App "ТыГыДыК"
 * Разверните этот сервер на VK Cloud и укажите его URL в приложении
 */

import express from 'express';
import cors from 'cors';
import pg from 'pg';

const { Pool } = pg;

const app = express();
app.use(cors());
app.use(express.json());

// Подключение к PostgreSQL
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Получить все города
app.get('/cities', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM cities ORDER BY is_default DESC, name ASC'
    );
    res.json(result.rows);
  } catch (err) {
    console.error('GET /cities error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Создать новый город (если не существует)
app.post('/cities', async (req, res) => {
  const { name, region } = req.body;
  const trimmed = name?.trim();

  if (!trimmed) {
    return res.status(400).json({ error: 'name is required' });
  }

  try {
    // Проверяем существование
    const existing = await pool.query(
      'SELECT * FROM cities WHERE name = $1',
      [trimmed]
    );

    if (existing.rows.length > 0) {
      return res.json(existing.rows[0]);
    }

    // Создаём новый
    const result = await pool.query(
      'INSERT INTO cities (name, region, is_default) VALUES ($1, $2, false) RETURNING *',
      [trimmed, region || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('POST /cities error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Получить все активные поездки (не просроченные)
app.get('/trips', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM trips
       WHERE expires_at > now()
       ORDER BY created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('GET /trips error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Получить одну поездку по ID
app.get('/trips/:id', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM trips WHERE id = $1',
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('GET /trips/:id error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Создать поездку
app.post('/trips', async (req, res) => {
  const {
    from_city,
    to_city,
    trip_date,
    trip_time,
    seats,
    price,
    description,
    contact,
    author_name,
    trip_type,
    author_vk_id
  } = req.body;

  // Валидация
  if (!from_city || !to_city || !trip_date || !trip_time || !contact || !author_name) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO trips
        (from_city, to_city, trip_date, trip_time, seats, price, description, contact, author_name, trip_type, author_vk_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        from_city,
        to_city,
        trip_date,
        trip_time,
        seats || 1,
        price || null,
        description || null,
        contact,
        author_name,
        trip_type || 'driver',
        author_vk_id || null
      ]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('POST /trips error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Обновить поездку
app.patch('/trips/:id', async (req, res) => {
  const allowed = ['trip_date', 'trip_time', 'seats', 'price', 'description'];
  const updates = [];
  const values = [req.params.id];
  let paramCount = 1;

  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      paramCount++;
      updates.push(`${key} = $${paramCount}`);
      values.push(req.body[key]);
    }
  }

  if (updates.length === 0) {
    return res.status(400).json({ error: 'No valid fields to update' });
  }

  try {
    const result = await pool.query(
      `UPDATE trips SET ${updates.join(', ')} WHERE id = $1 RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('PATCH /trips/:id error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Удалить поездку
app.delete('/trips/:id', async (req, res) => {
  try {
    const result = await pool.query(
      'DELETE FROM trips WHERE id = $1 RETURNING id',
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Not found' });
    }

    res.json({ deleted: true, id: result.rows[0].id });
  } catch (err) {
    console.error('DELETE /trips/:id error:', err);
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`API server running on port ${PORT}`);
});
