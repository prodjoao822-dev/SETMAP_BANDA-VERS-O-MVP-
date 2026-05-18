import type { Song, ArrangementBlock, Setlist } from './mock-data';
import { songs as seedSongs, activity as seedActivity, setlists as seedSetlists } from './mock-data';

// True when Supabase env vars are present — data comes from cloud, not seed
const supabaseEnabled = Boolean(
  import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY,
);

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: string;
  bandName: string;
}

export type PublicUser = Omit<User, 'password'>;

export interface Snapshot {
  id: string;
  songId: string;
  song: string;
  label: string;
  version: string;
  date: string;
  author: string;
  blocks: ArrangementBlock[];
  createdAt: number;
}

export interface ActivityEntry {
  id: string;
  who: string;
  what: string;
  target: string;
  when: string;
  timestamp: number;
}

const K = {
  users: 'setmap:users',
  currentUser: 'setmap:currentUser',
  songs: 'setmap:songs',
  snapshots: 'setmap:snapshots',
  activity: 'setmap:activity',
  setlists: 'setmap:setlists',
} as const;

function isClient(): boolean {
  return typeof window !== 'undefined' && typeof localStorage !== 'undefined';
}

function read<T>(key: string, fallback: T): T {
  if (!isClient()) return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T): void {
  if (!isClient()) return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch { /* storage full */ }
}

function uid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export function initStorage(): void {
  if (!isClient()) return;
  // When Supabase is active, do NOT seed demo data — real data comes from cloud.
  // Only seed when running offline/without Supabase (local dev fallback).
  if (!supabaseEnabled) {
    if (!localStorage.getItem(K.songs)) write(K.songs, seedSongs);
    if (!localStorage.getItem(K.activity)) {
      write(K.activity, seedActivity.map(a => ({ ...a, id: uid(), timestamp: Date.now() })));
    }
    if (!localStorage.getItem(K.setlists)) write(K.setlists, seedSetlists);
  }
  if (!localStorage.getItem(K.snapshots)) write(K.snapshots, []);
  if (!localStorage.getItem(K.users)) {
    const demo: User = {
      id: uid(),
      name: 'Lucas Andrade',
      email: 'demo@setmap.band',
      password: 'demo123',
      role: 'Líder de banda',
      bandName: 'Ministério Resgate',
    };
    write(K.users, [demo]);
  }
}

// ─── Users ───────────────────────────────────────────────────────────────────

export function getUsers(): User[] {
  return read<User[]>(K.users, []);
}

export function createUser(data: Omit<User, 'id'>): User {
  const user: User = { ...data, id: uid() };
  write(K.users, [...getUsers(), user]);
  return user;
}

export function getUserByEmail(email: string): User | null {
  return getUsers().find(u => u.email.toLowerCase() === email.toLowerCase()) ?? null;
}

export function getCurrentUser(): PublicUser | null {
  return read<PublicUser | null>(K.currentUser, null);
}

export function setCurrentUser(user: PublicUser | null): void {
  write(K.currentUser, user);
}

// ─── Songs ───────────────────────────────────────────────────────────────────

export function getSongs(): Song[] {
  return read<Song[]>(K.songs, supabaseEnabled ? [] : seedSongs);
}

export function replaceSongs(songs: Song[]): void {
  write(K.songs, songs);
}

export function getSongById(id: string): Song | null {
  return getSongs().find(s => s.id === id) ?? null;
}

export function createSong(data: Pick<Song, 'title' | 'artist' | 'key' | 'bpm' | 'duration'>): Song {
  const song: Song = { ...data, id: uid(), updated: 'agora', blocks: [] };
  write(K.songs, [song, ...getSongs()]);
  return song;
}

export function updateSong(id: string, data: Partial<Omit<Song, 'id'>>): Song | null {
  const songs = getSongs();
  const idx = songs.findIndex(s => s.id === id);
  if (idx === -1) return null;
  const updated = { ...songs[idx], ...data, updated: 'agora' };
  songs[idx] = updated;
  write(K.songs, songs);
  return updated;
}

export function deleteSong(id: string): void {
  write(K.songs, getSongs().filter(s => s.id !== id));
  write(K.snapshots, getSnapshots().filter(s => s.songId !== id));
}

export function updateBlocks(songId: string, blocks: ArrangementBlock[]): Song | null {
  const result = updateSong(songId, { blocks });
  if (result && isClient()) {
    window.dispatchEvent(new CustomEvent('setmap:sync', { detail: { songId, blocks } }));
  }
  return result;
}

// ─── Snapshots ───────────────────────────────────────────────────────────────

export function getSnapshots(): Snapshot[] {
  return read<Snapshot[]>(K.snapshots, []);
}

export function getSnapshotsBySong(songId: string): Snapshot[] {
  return getSnapshots().filter(s => s.songId === songId);
}

export function createSnapshot(songId: string, label: string, authorName: string): Snapshot {
  const song = getSongById(songId);
  if (!song) throw new Error('Música não encontrada');
  const existing = getSnapshots().filter(s => s.songId === songId);
  const snap: Snapshot = {
    id: uid(),
    songId,
    song: song.title,
    label,
    version: `v${existing.length + 1}`,
    date: new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }),
    author: authorName,
    blocks: JSON.parse(JSON.stringify(song.blocks)),
    createdAt: Date.now(),
  };
  write(K.snapshots, [snap, ...getSnapshots()]);
  addActivity({ who: authorName, what: 'criou snapshot em', target: song.title });
  return snap;
}

export function restoreSnapshot(snapshotId: string): boolean {
  const snap = getSnapshots().find(s => s.id === snapshotId);
  if (!snap) return false;
  updateBlocks(snap.songId, snap.blocks);
  return true;
}

export function deleteSnapshot(id: string): void {
  write(K.snapshots, getSnapshots().filter(s => s.id !== id));
}

// ─── Activity ─────────────────────────────────────────────────────────────────

export function getActivity(): ActivityEntry[] {
  return read<ActivityEntry[]>(K.activity, []);
}

// ─── Setlists ─────────────────────────────────────────────────────────────────

export function getSetlists(): Setlist[] {
  return read<Setlist[]>(K.setlists, supabaseEnabled ? [] : []);
}

export function replaceSetlists(setlists: Setlist[]): void {
  write(K.setlists, setlists);
}

export function replaceSnapshots(snapshots: Snapshot[]): void {
  write(K.snapshots, snapshots);
}

export function getSetlistById(id: string): Setlist | null {
  return getSetlists().find(s => s.id === id) ?? null;
}

export function createSetlist(data: Omit<Setlist, 'id' | 'createdAt' | 'updatedAt'>): Setlist {
  const sl: Setlist = { ...data, id: uid(), createdAt: Date.now(), updatedAt: Date.now() };
  write(K.setlists, [sl, ...getSetlists()]);
  return sl;
}

export function updateSetlist(id: string, data: Partial<Omit<Setlist, 'id' | 'createdAt'>>): Setlist | null {
  const all = getSetlists();
  const idx = all.findIndex(s => s.id === id);
  if (idx === -1) return null;
  const updated = { ...all[idx], ...data, updatedAt: Date.now() };
  all[idx] = updated;
  write(K.setlists, all);
  return updated;
}

export function deleteSetlist(id: string): void {
  write(K.setlists, getSetlists().filter(s => s.id !== id));
}

// ─── Activity ─────────────────────────────────────────────────────────────────

export function addActivity(entry: Pick<ActivityEntry, 'who' | 'what' | 'target'>): void {
  const newEntry: ActivityEntry = {
    ...entry,
    id: uid(),
    when: 'agora',
    timestamp: Date.now(),
  };
  write(K.activity, [newEntry, ...getActivity()].slice(0, 100));
  if (isClient()) window.dispatchEvent(new CustomEvent('setmap:activity'));
}
