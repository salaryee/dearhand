/**
 * Image storage adapter.
 * - Mock: writes JPEG bytes under `.data/uploads/<key>` and serves them via /api/media/[key].
 * - Supabase Storage: POSTs the bytes to the `hands` bucket (public URL returned).
 * Selected by the same env check as the DB adapter (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY).
 */
import fs from 'node:fs';
import path from 'node:path';
import { GALLERY, hasSupabase } from './config';

export type SavedImage = { key: string; url: string };

export interface ImageStorage {
  saveImage(dataUrl: string): Promise<SavedImage>;
  readImage(key: string): Promise<{ buffer: Buffer; contentType: string } | null>;
}

const DATA_URL_RE = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/;

export function parseImageDataUrl(dataUrl: string): { buffer: Buffer; contentType: string; ext: string } {
  const m = DATA_URL_RE.exec(dataUrl);
  if (!m) throw new Error('invalid_image_data');
  const contentType = m[1] === 'image/jpg' ? 'image/jpeg' : m[1];
  const ext = contentType === 'image/png' ? 'png' : contentType === 'image/webp' ? 'webp' : 'jpg';
  return { buffer: Buffer.from(m[2], 'base64'), contentType, ext };
}

const KEY_RE = /^[a-z0-9]{8,32}\.(jpg|png|webp)$/;

function mockUploadsDir(): string {
  const dir = path.isAbsolute(GALLERY.dataDir) ? GALLERY.dataDir : path.join(process.cwd(), GALLERY.dataDir);
  const uploads = path.join(dir, 'uploads');
  fs.mkdirSync(uploads, { recursive: true });
  return uploads;
}

class MockStorage implements ImageStorage {
  async saveImage(dataUrl: string): Promise<SavedImage> {
    const { buffer, ext } = parseImageDataUrl(dataUrl);
    const bytes = new Uint8Array(8);
    globalThis.crypto.getRandomValues(bytes);
    const key = `${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}.${ext}`;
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
}

class SupabaseStorage implements ImageStorage {
  async saveImage(dataUrl: string): Promise<SavedImage> {
    const { buffer, contentType, ext } = parseImageDataUrl(dataUrl);
    const bytes = new Uint8Array(8);
    globalThis.crypto.getRandomValues(bytes);
    const key = `${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}.${ext}`;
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
}

type GlobalWithStorage = typeof globalThis & { __dhGalleryStorage?: ImageStorage };

export function getStorage(): ImageStorage {
  const g = globalThis as GlobalWithStorage;
  if (!g.__dhGalleryStorage) {
    g.__dhGalleryStorage = hasSupabase() ? new SupabaseStorage() : new MockStorage();
  }
  return g.__dhGalleryStorage;
}
