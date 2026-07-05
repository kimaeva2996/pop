import { supabase, type City, type Trip, type TripInput, type TripUpdate, type Route } from './supabase';
import { getIdentityKey, resolveIdentity } from './identity';

export async function fetchCities(): Promise<City[]> {
  const { data, error } = await supabase
    .from('cities')
    .select('*')
    .order('is_default', { ascending: false })
    .order('name', { ascending: true });

  if (error) throw error;
  return data ?? [];
}

// Признак того, что в БД ещё нет колонки expires_at (миграция не применена).
function isMissingExpiresAt(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === '42703' || /expires_at/.test(error.message ?? '');
}

// Признак отсутствия любой из опциональных колонок (expires_at / author_vk_id).
function isUndefinedColumn(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === '42703';
}

export async function fetchTrips(): Promise<Trip[]> {
  // Основной путь: отсекаем просроченные поездки прямо на уровне SQL.
  const { data, error } = await supabase
    .from('trips')
    .select('*')
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false });

  if (!error) return data ?? [];

  // Фолбэк для БД без применённой миграции expires_at — возвращаем все поездки.
  if (isMissingExpiresAt(error)) {
    const { data: all, error: fallbackError } = await supabase
      .from('trips')
      .select('*')
      .order('created_at', { ascending: false });

    if (fallbackError) throw fallbackError;
    return all ?? [];
  }

  throw error;
}

export async function fetchTrip(id: string): Promise<Trip | null> {
  const { data, error } = await supabase
    .from('trips')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function createTrip(input: TripInput): Promise<Trip> {
  // Поездка автоматически "живёт" 3 дня с момента создания.
  const expires_at = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();

  // Убеждаемся, что identity уже разрешён
  let author_vk_id: string | null = getIdentityKey() || null;
  if (!author_vk_id) {
    // Если ключ ещё не получен, пробуем получить его синхронно
    try {
      const identity = await resolveIdentity();
      author_vk_id = identity.key;
    } catch {
      // Игнорируем ошибку — будет null
    }
  }

  const { data, error } = await supabase
    .from('trips')
    .insert({ ...input, expires_at, author_vk_id })
    .select()
    .single();

  if (!error) return data;

  // Фолбэк для БД без применённых миграций (expires_at / author_vk_id) —
  // создаём только с базовыми полями.
  if (isUndefinedColumn(error)) {
    const { data: fallbackData, error: fallbackError } = await supabase
      .from('trips')
      .insert(input)
      .select()
      .single();

    if (fallbackError) throw fallbackError;
    return fallbackData;
  }

  throw error;
}

export async function updateTrip(id: string, patch: TripUpdate): Promise<Trip> {
  const { data, error } = await supabase
    .from('trips')
    .update(patch)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteTrip(id: string): Promise<void> {
  const { error } = await supabase.from('trips').delete().eq('id', id);
  if (error) throw error;
}

export async function ensureCity(name: string, region?: string): Promise<City> {
  const trimmed = name.trim();
  const { data: existing } = await supabase
    .from('cities')
    .select('*')
    .eq('name', trimmed)
    .maybeSingle();

  if (existing) return existing;

  const { data, error } = await supabase
    .from('cities')
    .insert({ name: trimmed, region: region ?? null, is_default: false })
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Получить все уникальные направления (маршруты) по региону (оба типа поездок)
export async function fetchRoutesByRegion(region: string): Promise<Route[]> {
  const { data, error } = await supabase
    .from('trips')
    .select('from_city, to_city')
    .gt('expires_at', new Date().toISOString());

  if (error) {
    // Фолбэк если нет колонки expires_at
    if (isMissingExpiresAt(error)) {
      const { data: all } = await supabase
        .from('trips')
        .select('from_city, to_city');
      if (!all) return [];
      return aggregateRoutes(all, region);
    }
    throw error;
  }

  if (!data) return [];
  return aggregateRoutes(data, region);
}

// Агрегация уникальных маршрутов с подсчётом поездок
async function aggregateRoutes(
  trips: { from_city: string; to_city: string }[],
  region: string
): Promise<Route[]> {
  // Получаем города региона для фильтрации
  const { data: cities } = await supabase
    .from('cities')
    .select('name')
    .eq('region', region);

  const regionCities = new Set(cities?.map(c => c.name) || []);

  // Группируем маршруты
  const routeMap = new Map<string, { from: string; to: string; count: number }>();

  for (const trip of trips) {
    // Маршрут относится к региону, если хотя бы один город в нём принадлежит региону
    if (!regionCities.has(trip.from_city) && !regionCities.has(trip.to_city)) continue;

    const key = `${trip.from_city}|${trip.to_city}`;
    const existing = routeMap.get(key);
    if (existing) {
      existing.count++;
    } else {
      routeMap.set(key, { from: trip.from_city, to: trip.to_city, count: 1 });
    }
  }

  // Преобразуем в массив Route
  return Array.from(routeMap.values())
    .sort((a, b) => b.count - a.count)
    .map((r, i) => ({
      id: `route-${i}`,
      from_city: r.from,
      to_city: r.to,
      region,
      trips_count: r.count,
      created_at: new Date().toISOString(),
    }));
}

// Получить все поездки по конкретному направлению (и водители, и пассажиры)
export async function fetchTripsByRoute(
  fromCity: string,
  toCity: string
): Promise<Trip[]> {
  const { data, error } = await supabase
    .from('trips')
    .select('*')
    .eq('from_city', fromCity)
    .eq('to_city', toCity)
    .gt('expires_at', new Date().toISOString())
    .order('trip_date', { ascending: true })
    .order('trip_time', { ascending: true });

  if (error) {
    // Фолбэк если нет колонки expires_at
    if (isMissingExpiresAt(error)) {
      const { data: all } = await supabase
        .from('trips')
        .select('*')
        .eq('from_city', fromCity)
        .eq('to_city', toCity)
        .order('trip_date', { ascending: true });
      return all ?? [];
    }
    throw error;
  }

  return data ?? [];
}
