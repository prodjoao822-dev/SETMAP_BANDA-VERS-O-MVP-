import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import {
  getCurrentUser, setCurrentUser, createUser, getUserByEmail, initStorage, addActivity,
} from './storage';
import type { PublicUser } from './storage';
import { getSupabase, isSupabaseEnabled } from './supabase';
import { loadFromCloud } from './db';

interface AuthContextValue {
  user: PublicUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string, bandName?: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function fetchProfile(id: string, email: string): Promise<PublicUser | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const { data } = await sb.from('profiles').select('*').eq('id', id).single();
  if (!data) return null;
  return {
    id,
    email,
    name: data.name || email.split('@')[0],
    role: data.role || 'Músico',
    bandName: data.band_name || 'Minha Banda',
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initStorage();

    if (!isSupabaseEnabled) {
      setUser(getCurrentUser());
      setLoading(false);
      return;
    }

    const sb = getSupabase()!;

    sb.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        const pub = await fetchProfile(session.user.id, session.user.email ?? '');
        if (pub) {
          setCurrentUser(pub);
          setUser(pub);
          loadFromCloud().catch(() => {});
        }
      }
      setLoading(false);
    });

    const { data: { subscription } } = sb.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        const pub = await fetchProfile(session.user.id, session.user.email ?? '');
        if (pub) { setCurrentUser(pub); setUser(pub); }
      } else {
        setCurrentUser(null);
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<void> => {
    if (isSupabaseEnabled) {
      const sb = getSupabase()!;
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw new Error(translateError(error.message));
      if (data.user) {
        const pub = await fetchProfile(data.user.id, email);
        if (!pub) throw new Error('Perfil não encontrado. Tente novamente.');
        setCurrentUser(pub);
        setUser(pub);
        addActivity({ who: pub.name, what: 'entrou na plataforma', target: pub.bandName });
        loadFromCloud().catch(() => {});
      }
      return;
    }

    const found = getUserByEmail(email);
    if (!found || found.password !== password) throw new Error('Email ou senha incorretos.');
    const { password: _p, ...pub } = found;
    setCurrentUser(pub);
    setUser(pub);
    addActivity({ who: pub.name, what: 'entrou na plataforma', target: pub.bandName });
  }, []);

  const signup = useCallback(async (
    name: string, email: string, password: string, bandName = 'Minha Banda',
  ): Promise<void> => {
    if (password.length < 6) throw new Error('Senha deve ter pelo menos 6 caracteres.');

    if (isSupabaseEnabled) {
      const sb = getSupabase()!;
      const { data, error } = await sb.auth.signUp({
        email,
        password,
        options: { data: { name, band_name: bandName, role: 'Líder de banda' } },
      });
      if (error) throw new Error(translateError(error.message));
      if (data.user) {
        const pub: PublicUser = {
          id: data.user.id,
          email,
          name,
          role: 'Líder de banda',
          bandName,
        };
        setCurrentUser(pub);
        setUser(pub);
        addActivity({ who: name, what: 'criou conta em', target: bandName });
      }
      return;
    }

    if (getUserByEmail(email)) throw new Error('Este email já está em uso.');
    const created = createUser({ name, email, password, role: 'Líder de banda', bandName });
    const { password: _p, ...pub } = created;
    setCurrentUser(pub);
    setUser(pub);
    addActivity({ who: name, what: 'criou conta em', target: bandName });
  }, []);

  const logout = useCallback((): void => {
    if (isSupabaseEnabled) {
      getSupabase()?.auth.signOut();
    }
    setCurrentUser(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return ctx;
}

function translateError(msg: string): string {
  if (msg.includes('Invalid login credentials')) return 'Email ou senha incorretos.';
  if (msg.includes('Email not confirmed')) return 'Confirme seu email antes de entrar.';
  if (msg.includes('User already registered')) return 'Este email já está cadastrado.';
  if (msg.includes('Password should be')) return 'Senha deve ter pelo menos 6 caracteres.';
  if (msg.includes('Unable to validate')) return 'Credenciais inválidas.';
  return msg;
}
