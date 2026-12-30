import path from 'node:path';
import { GALLERY, hasSupabase } from '../config';
import { MockStore } from './mock';
import { SupabaseStore } from './supabase';
import type { GalleryStore } from './types';

type GlobalWithStore = typeof globalThis & { __dhGalleryStore?: GalleryStore };

/** One store per server process (kept on globalThis so Next dev HMR does not duplicate it). */
export function getStore(): GalleryStore {
  const g = globalThis as GlobalWithStore;
  if (!g.__dhGalleryStore) {
    g.__dhGalleryStore = hasSupabase()
      ? new SupabaseStore()
      : new MockStore(path.isAbsolute(GALLERY.dataDir) ? GALLERY.dataDir : path.join(process.cwd(), GALLERY.dataDir));
  }
  return g.__dhGalleryStore;
}

export function storeMode(): 'supabase' | 'mock' {
  return hasSupabase() ? 'supabase' : 'mock';
}

export type { GalleryStore };
