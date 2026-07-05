import vkBridge from '@vkontakte/vk-bridge';
import type { Trip } from './supabase';

// Идентификация пользователя без авторизации.
// В VK Mini App у каждого пользователя есть стабильный id.
// Вне VK (браузер, превью) используем сохранённый device id как запасной вариант.

export type Identity = {
  key: string;
  vkId: string | null;
};

const DEVICE_ID_STORAGE_KEY = 'tgdk_device_id';

let cachedKey = '';
let cachedVkId: string | null = null;

function getDeviceId(): string {
  try {
    let id = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (!id) {
      id =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `dev-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(DEVICE_ID_STORAGE_KEY, id);
    }
    return id;
  } catch {
    return `dev-${Date.now()}`;
  }
}

export async function resolveIdentity(): Promise<Identity> {
  try {
    const info = await vkBridge.send('VKWebAppGetUserInfo');
    if (info?.id) {
      cachedVkId = String(info.id);
      cachedKey = `vk:${info.id}`;
      return { key: cachedKey, vkId: cachedVkId };
    }
  } catch {
    // Не внутри VK — используем device id
  }
  cachedVkId = null;
  cachedKey = `device:${getDeviceId()}`;
  return { key: cachedKey, vkId: cachedVkId };
}

// Ключ текущего пользователя для записи в author_vk_id при создании поездки.
export function getIdentityKey(): string {
  return cachedKey;
}

function parseVkIdFromContact(contact: string | null | undefined): string | null {
  if (!contact) return null;
  const match = /vk\.com\/id(\d+)/i.exec(contact);
  return match ? match[1] : null;
}

// Принадлежит ли поездка указанному пользователю.
export function tripIsOwned(trip: Trip, identity: Identity | null): boolean {
  if (!identity) return false;
  // Новые поездки хранят author_vk_id — сравниваем напрямую.
  if (trip.author_vk_id && identity.key) {
    return trip.author_vk_id === identity.key;
  }
  // Легаси-поездки без author_vk_id: определяем автора по VK id из контакта.
  if (identity.vkId) {
    return parseVkIdFromContact(trip.contact) === identity.vkId;
  }
  return false;
}
