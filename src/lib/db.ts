/**
 * db.ts — Camada de dados unificada.
 *
 * Todas as funções são síncronas e retornam dados do localStorage imediatamente.
 * Quando o Supabase estiver configurado (.env.local), as mutações também disparam
 * uma sincronização em segundo plano (fire-and-forget).
 *
 * Para ativar o Supabase:
 *  1. Copie .env.local.example → .env.local
 *  2. Preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY
 *  3. Execute o SQL em supabase/schema.sql no seu projeto
 */

// Re-exporta tudo de storage (leituras e tipos)
export {
  initStorage, getCurrentUser, setCurrentUser,
  getUsers, getUserByEmail, createUser,
  getSongs, getSongById, getActivity, addActivity,
  getSnapshots, getSnapshotsBySong, restoreSnapshot,
  getSetlists, getSetlistById, createSetlist, updateSetlist, deleteSetlist,
  type User, type PublicUser, type Snapshot, type ActivityEntry,
} from './storage';
export type { Setlist } from './mock-data';

import * as local from './storage';
import { getSupabase } from './supabase';
import type { Song, ArrangementBlock } from './mock-data';
import type { Snapshot } from './storage';

// ─── Background sync helper ───────────────────────────────────────────────────

function bg(fn: () => Promise<void>): void {
  fn().catch(() => { /* silent — localStorage is the source of truth */ });
}

function userId(): string | undefined {
  return local.getCurrentUser()?.id;
}

async function syncSong(song: Song): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const uid = userId();
  if (!uid) return;
  await sb.from('songs').upsert({
    id: song.id, user_id: uid,
    title: song.title, artist: song.artist,
    key: song.key, bpm: song.bpm,
    duration: song.duration,
    blocks: song.blocks,           // stored as jsonb
    updated_at: new Date().toISOString(),
  });
}

// ─── Songs ────────────────────────────────────────────────────────────────────

export function createSong(data: Pick<Song, 'title' | 'artist' | 'key' | 'bpm' | 'duration'>): Song {
  const song = local.createSong(data);
  bg(() => syncSong(song));
  return song;
}

export function updateSong(id: string, data: Partial<Omit<Song, 'id'>>): Song | null {
  const result = local.updateSong(id, data);
  if (result) bg(() => syncSong(result));
  return result;
}

export function deleteSong(id: string): void {
  local.deleteSong(id);
  bg(async () => {
    const sb = getSupabase();
    if (!sb) return;
    await sb.from('songs').delete().eq('id', id);
  });
}

export function updateBlocks(songId: string, blocks: ArrangementBlock[]): Song | null {
  const result = local.updateBlocks(songId, blocks);
  if (result) bg(() => syncSong(result));
  return result;
}

// ─── Snapshots ────────────────────────────────────────────────────────────────

export function createSnapshot(songId: string, label: string, author: string): Snapshot {
  const snap = local.createSnapshot(songId, label, author);
  bg(async () => {
    const sb = getSupabase();
    if (!sb) return;
    const uid = userId();
    if (!uid) return;
    await sb.from('snapshots').upsert({
      id: snap.id, song_id: songId, user_id: uid,
      label, version: snap.version,
      blocks_snapshot: snap.blocks,
      created_at: new Date(snap.createdAt).toISOString(),
    });
  });
  return snap;
}

export function deleteSnapshot(id: string): void {
  local.deleteSnapshot(id);
  bg(async () => {
    const sb = getSupabase();
    if (!sb) return;
    await sb.from('snapshots').delete().eq('id', id);
  });
}

// ─── Cloud load (call once after login when Supabase is enabled) ──────────────

export async function loadFromCloud(): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const uid = userId();
  if (!uid) return;

  const { data: songs } = await sb
    .from('songs')
    .select('*')
    .eq('user_id', uid)
    .order('updated_at', { ascending: false });

  if (songs && songs.length > 0) {
    const mapped: Song[] = songs.map((s: any) => ({
      id: s.id, title: s.title, artist: s.artist ?? '',
      key: s.key ?? 'C', bpm: s.bpm ?? 70,
      duration: s.duration ?? '—',
      updated: 'cloud',
      blocks: Array.isArray(s.blocks) ? s.blocks : [],
    }));
    // Write to local cache (merge: cloud wins for existing IDs)
    const existing = local.getSongs();
    const existingIds = new Set(existing.map((s: Song) => s.id));
    const newSongs = mapped.filter((s: Song) => !existingIds.has(s.id));
    const merged: Song[] = [
      ...mapped.filter((s: Song) => existingIds.has(s.id)),
      ...newSongs,
      ...existing.filter((s: Song) => !mapped.find((m: Song) => m.id === s.id)),
    ];
    // Update localStorage with cloud data
    merged.forEach((s: Song) => local.updateSong(s.id, s));
  }
}
