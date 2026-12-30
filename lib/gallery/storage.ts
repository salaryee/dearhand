/**
 * Image storage adapter.
 * - Mock: writes image bytes under `.data/uploads/<uuid>.<ext>` and serves them via /api/media/[key].
 * - Supabase Storage: POSTs the bytes to the public `hands` bucket (UUID key, 1-year cache) and
 *   returns the public URL. Bucket is `public = true`; keys are random UUIDs so URLs cannot be guessed.
 * Selected by the same env check as the DB adapter (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY).
 */
import fs from 'node:fs';
import path from 'node:path';
import { GALLERY, hasSupabase } from './config';

export type SavedImage = { key: string; url: string };

export interface ImageStorage {
  saveImage(dataUrl: string): Promise<SavedImage>;
  readImage(key: string): Promise<{ buffer: Buffer; contentType: string } | null>;
  /** Delete the stored original for a key or URL (owner delete → real erasure). */
  deleteImage(keyOrUrl: string): Promise<boolean>;
}

const DATA_URL_RE = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/;

export class ImageTooLargeError extends Error {
  readonly code = 'image_too_large';
  constructor() {
    super('image_too_large');
  }
}

export function parseImageDataUrl(dataUrl: string): { buffer: Buffer; contentType: string; ext: string } {
  const m = DATA_URL_RE.exec(dataUrl);
  if (!m) throw new Error('invalid_image_data');
  const contentType = m[1] === 'image/jpg' ? 'image/jpeg' : m[1];
  const ext = contentType === 'image/png' ? 'png' : contentType === 'image/webp' ? 'webp' : 'jpg';
  const buffer = Buffer.from(m[2], 'base64');
  if (buffer.length > GALLERY.maxImageBytes) throw new ImageTooLargeError();
  return { buffer, contentType, ext };
}

/** UUID key + extension (e.g. `3f1c...-....webp`) */
const KEY_RE = /^[a-zA-Z0-9-]{8,64}\.(jpg|png|webp)$/;

/** Pull the storage key out of a raw key, a `/api/media/<key>` URL, or a Supabase public object URL. */
export function keyFromKeyOrUrl(keyOrUrl: string): string | null {
  if (KEY_RE.test(keyOrUrl)) return keyOrUrl;
  const m = keyOrUrl.match(/(?:\/api\/media\/|\/storage\/v1\/object\/(?:public\/)?[^/]+\/)([a-zA-Z0-9-]{8,64}\.(?:jpg|png|webp))(?:\?.*)?$/);
  return m ? m[1] : null;
}

function newKey(ext: string): string {
  return `${globalThis.crypto.randomUUID()}.${ext}`;
}

function mockUploadsDir(): string {
  const dir = path.isAbsolute(GALLERY.dataDir) ? GALLERY.dataDir : path.join(process.cwd(), GALLERY.dataDir);
  const uploads = path.join(dir, 'uploads');
  fs.mkdirSync(uploads, { recursive: true });
  return uploads;
}

class MockStorage implements ImageStorage {
  async saveImage(dataUrl: string): Promise<SavedImage> {
    const { buffer, ext } = parseImageDataUrl(dataUrl);
    const key = newKey(ext);
    fs.writeFileSync(path.join(mockUploadsDir(), key), buffer);
    return { key, url: `/api/media/${key}` };
  }

  async readImage(key: string): Promise<{ buffer: Buffer; contentType: string } | null> {
    if (!KEY_RE.test(key)) return null;
    const file = path.join(mockUploadsDir(), key);
    if (!fs.existsSync(file)) return null;
    const buffer = fs.readFileSync(file);
    const contentType = key.endsWith('.png') ? 'image/png' : key.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
    return { buffer, contentType };
  }

  async deleteImage(keyOrUrl: string): Promise<boolean> {
    const key = keyFromKeyOrUrl(keyOrUrl);
    if (!key) return false;
    const file = path.join(mockUploadsDir(), key);
    if (!fs.existsSync(file)) return false;
    fs.unlinkSync(file);
    return true;
  }
}

class SupabaseStorage implements ImageStorage {
  async saveImage(dataUrl: string): Promise<SavedImage> {
    const { buffer, contentType, ext } = parseImageDataUrl(dataUrl);
    const key = newKey(ext);
    const url = (process.env.SUPABASE_URL as string).replace(/\/$/, '');
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY as string;
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'hands';
    const res = await fetch(`${url}/storage/v1/object/${bucket}/${key}`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': contentType,
        'cache-control': '31536000',
        'x-upsert': 'true',
      },
      body: buffer,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Supabase storage upload failed: ${res.status} ${text.slice(0, 200)}`);
    }
    return { key, url: `${url}/storage/v1/object/public/${bucket}/${key}` };
  }

  async readImage(): Promise<{ buffer: Buffer; contentType: string } | null> {
    // remote public URLs are handed to the browser directly; nothing to proxy
    return null;
  }

  async deleteImage(keyOrUrl: string): Promise<boolean> {
    const key = keyFromKeyOrUrl(keyOrUrl);
    if (!key) return false;
    const url = (process.env.SUPABASE_URL as string).replace(/\/$/, '');
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY as string;
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'hands';
    const res = await fetch(`${url}/storage/v1/object/${bucket}/${key}`, {
      method: 'DELETE',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
    });
    // 404 means the object is already gone — that is the state we want
    return res.ok || res.status === 404;
  }
}

type GlobalWithStorage = typeof globalThis & { __dhGalleryStorage?: ImageStorage };

export function getStorage(): ImageStorage {
  const g = globalThis as GlobalWithStorage;
  if (!g.__dhGalleryStorage) {
    g.__dhGalleryStorage = hasSupabase() ? new SupabaseStorage() : new MockStorage();
  }
  return g.__dhGalleryStorage;
}
