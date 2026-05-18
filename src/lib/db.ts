/**
 * db.ts — Camada de dados unificada.
 *
 * Supabase é a fonte de verdade. localStorage é um cache de sessão:
 *   - Leituras: localStorage (síncronas, rápidas)
 *   - Escritas: localStorage imediato + Supabase em background
 *   - Restore de sessão: loadFromCloud() repõe tudo do Supabase
 *
 * Para ativar: configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no .env.local
 * e execute supabase/schema.sql + supabase/schema-update.sql no Supabase SQL Editor.
 */

export {
  initStorage, getCurrentUser, setCurrentUser,
  getUsers, getUserByEmail, createUser,
  getSongs, getSongById, getActivity, addActivity,
  getSnapshots, getSnapshotsBySong, restoreSnapshot,
  type User, type PublicUser, type Snapshot, type ActivityEntry,
} from './storage';
export type { Setlist } from './mock-data';

import * as local from './storage';
import { getSupabase } from './supabase';
import type { Song, ArrangementBlock, Setlist } from './mock-data';
import type { Snapshot } from './storage';

// ─── Background helper ────────────────────────────────────────────────────────

function bg(fn: () => Promise<void>): void {
  fn().catch(err => {
    if (import.meta.env.DEV) console.warn('[db] background sync failed:', err);
  });
}

function userId(): string | undefined {
  return local.getCurrentUser()?.id;
}

// ─── Song sync ────────────────────────────────────────────────────────────────

async function syncSong(song: Song): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const uid = userId();
  if (!uid) return;
  await sb.from('songs').upsert({
    id: song.id,
    user_id: uid,
    title: song.title,
    artist: song.artist,
    key: song.key,
    bpm: song.bpm,
    duration: song.duration,
    blocks: song.blocks,
    reference_url: song.referenceUrl ?? null,
    updated_at: new Date().toISOString(),
  });
}

// ─── Setlist sync ─────────────────────────────────────────────────────────────

async function syncSetlist(sl: Setlist): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const uid = userId();
  if (!uid) return;
  await sb.from('setlists').upsert({
    id: sl.id,
    user_id: uid,
    name: sl.name,
    description: sl.description,
    date: sl.date,
    song_ids: sl.songIds,
    notes: sl.notes,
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

// ─── Setlists ─────────────────────────────────────────────────────────────────

export function getSetlists(): Setlist[] {
  return local.getSetlists();
}

export function getSetlistById(id: string): Setlist | null {
  return local.getSetlistById(id);
}

export function createSetlist(data: Omit<Setlist, 'id' | 'createdAt' | 'updatedAt'>): Setlist {
  const sl = local.createSetlist(data);
  bg(() => syncSetlist(sl));
  return sl;
}

export function updateSetlist(id: string, data: Partial<Omit<Setlist, 'id' | 'createdAt'>>): Setlist | null {
  const result = local.updateSetlist(id, data);
  if (result) bg(() => syncSetlist(result));
  return result;
}

export function deleteSetlist(id: string): void {
  local.deleteSetlist(id);
  bg(async () => {
    const sb = getSupabase();
    if (!sb) return;
    await sb.from('setlists').delete().eq('id', id);
  });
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

// ─── Cloud load (chamado em todo restore de sessão) ───────────────────────────

export async function loadFromCloud(): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const uid = userId();
  if (!uid) return;

  try {
    // Load songs
    const { data: songsData } = await sb
      .from('songs')
      .select('*')
      .eq('user_id', uid)
      .order('updated_at', { ascending: false });

    if (songsData && songsData.length > 0) {
      const mapped: Song[] = songsData.map((s: Record<string, unknown>) => ({
        id: s.id as string,
        title: s.title as string,
        artist: (s.artist as string) ?? '',
        key: (s.key as string) ?? 'C',
        bpm: (s.bpm as number) ?? 70,
        duration: (s.duration as string) ?? '—',
        updated: 'cloud',
        blocks: Array.isArray(s.blocks) ? (s.blocks as ArrangementBlock[]) : [],
        referenceUrl: (s.reference_url as string) ?? undefined,
      }));
      local.replaceSongs(mapped);
    } else if (songsData) {
      // User has no songs in Supabase — clear any stale local cache
      local.replaceSongs([]);
    }

    // Load setlists
    const { data: setlistsData } = await sb
      .from('setlists')
      .select('*')
      .eq('user_id', uid)
      .order('updated_at', { ascending: false });

    if (setlistsData) {
      const mapped: Setlist[] = setlistsData.map((s: Record<string, unknown>) => ({
        id: s.id as string,
        name: s.name as string,
        description: (s.description as string) ?? '',
        date: (s.date as string) ?? '',
        songIds: Array.isArray(s.song_ids) ? (s.song_ids as string[]) : [],
        notes: (s.notes as string) ?? '',
        createdAt: s.created_at ? new Date(s.created_at as string).getTime() : Date.now(),
        updatedAt: s.updated_at ? new Date(s.updated_at as string).getTime() : Date.now(),
      }));
      local.replaceSetlists(mapped);
    }

    // Load snapshots
    const { data: snapshotsData } = await sb
      .from('snapshots')
      .select('*')
      .eq('user_id', uid)
      .order('created_at', { ascending: false });

    if (snapshotsData) {
      const mapped: Snapshot[] = snapshotsData.map((s: Record<string, unknown>) => {
        const songId = s.song_id as string;
        const songs = local.getSongs();
        const songTitle = songs.find(song => song.id === songId)?.title ?? '';
        return {
          id: s.id as string,
          songId,
          song: songTitle,
          label: s.label as string,
          version: s.version as string,
          date: s.created_at
            ? new Date(s.created_at as string).toLocaleDateString('pt-BR', {
                day: '2-digit', month: 'short', year: 'numeric',
              })
            : '',
          author: (s.author as string) ?? '',
          blocks: Array.isArray(s.blocks_snapshot) ? (s.blocks_snapshot as ArrangementBlock[]) : [],
          createdAt: s.created_at ? new Date(s.created_at as string).getTime() : Date.now(),
        };
      });
      local.replaceSnapshots(mapped);
    }

    // Dispatch sync event so open pages reload their state
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('setmap:sync', { detail: { songId: '__all__', blocks: [] } }));
    }
  } catch (err) {
    if (import.meta.env.DEV) console.warn('[db] loadFromCloud failed:', err);
  }
}

// ─── Public song fetch (no auth required — used by /song/:id route) ───────────

export async function fetchPublicSong(id: string): Promise<Song | null> {
  const sb = getSupabase();
  if (!sb) {
    // Fallback: try local cache (for dev without Supabase)
    return local.getSongById(id);
  }
  const { data, error } = await sb.from('songs').select('*').eq('id', id).single();
  if (error || !data) return null;
  const s = data as Record<string, unknown>;
  return {
    id: s.id as string,
    title: s.title as string,
    artist: (s.artist as string) ?? '',
    key: (s.key as string) ?? 'C',
    bpm: (s.bpm as number) ?? 70,
    duration: (s.duration as string) ?? '—',
    updated: 'cloud',
    blocks: Array.isArray(s.blocks) ? (s.blocks as ArrangementBlock[]) : [],
    referenceUrl: (s.reference_url as string) ?? undefined,
  };
}
