import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  getClientPerfil,
  loginClient,
  loginWithGoogleCredential,
  logoutClient,
  registerClient,
  syncGuestData,
} from '../services/clientApiService.js';
import { exportPendingGuestData } from '../services/storageService.js';

const AuthContext = createContext(null);
const TOKEN_KEY = 'civicamap_auth_token';
const USER_KEY = 'civicamap_auth_user';

function readUser() {
  try {
    const raw = window.sessionStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    window.sessionStorage.removeItem(USER_KEY);
    return null;
  }
}

function normalizeUser(value) {
  const user = value?.user || value?.usuario || value;
  if (!user || typeof user !== 'object') return null;
  return {
    id: user.id,
    nombre: user.nombre || user.name || '',
    correo: user.correo || user.email || '',
    avatar: user.avatar_url || '',
    avatarThumb: user.avatar_thumb || user.avatar_url || '',
    conGoogle: Boolean(user.con_google),
  };
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => window.sessionStorage.getItem(TOKEN_KEY) || '');
  const [user, setUser] = useState(readUser);
  const [isLoading, setIsLoading] = useState(() => Boolean(window.sessionStorage.getItem(TOKEN_KEY)));
  const [authMessage, setAuthMessage] = useState('');

  const clearSession = useCallback(() => {
    window.sessionStorage.removeItem(TOKEN_KEY);
    window.sessionStorage.removeItem(USER_KEY);
    setToken('');
    setUser(null);
  }, []);

  useEffect(() => {
    function handleUnauthorized() {
      clearSession();
      setAuthMessage('Tu sesión expiró. Inicia sesión nuevamente.');
    }
    window.addEventListener('civicamap:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('civicamap:unauthorized', handleUnauthorized);
  }, [clearSession]);

  useEffect(() => {
    let active = true;
    const savedToken = window.sessionStorage.getItem(TOKEN_KEY);
    if (!savedToken) {
      setIsLoading(false);
      return () => { active = false; };
    }

    getClientPerfil()
      .then((profile) => {
        if (!active) return;
        const freshUser = normalizeUser(profile);
        if (freshUser) {
          window.sessionStorage.setItem(USER_KEY, JSON.stringify(freshUser));
          setUser(freshUser);
          setToken(savedToken);
        } else {
          clearSession();
        }
      })
      .catch(() => {
        if (active) clearSession();
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => { active = false; };
  }, [clearSession]);

  const finishLogin = useCallback(async (result) => {
    const newToken = result?.token || result?.access_token || result?.plainTextToken;
    const newUser = normalizeUser(result);
    if (!newToken || !newUser?.id) {
      throw new Error('La API no devolvió una sesión válida.');
    }

    window.sessionStorage.setItem(TOKEN_KEY, newToken);
    window.sessionStorage.setItem(USER_KEY, JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);

    let syncWarning = '';
    const pending = exportPendingGuestData();
    try {
      await syncGuestData({
        favoritos: pending.favoritos,
        apartados: pending.apartados,
      });
    } catch (error) {
      syncWarning = `Iniciaste sesión, pero no se pudieron sincronizar tus datos temporales: ${error.message}`;
    }
    return { user: newUser, syncWarning };
  }, []);

  const login = useCallback(async (credentials) => {
    setAuthMessage('');
    return finishLogin(await loginClient(credentials));
  }, [finishLogin]);

  // OAuth 2.0 con Google: el ID token se canjea en Laravel por un token Sanctum
  const loginWithGoogle = useCallback(async (credential) => {
    setAuthMessage('');
    return finishLogin(await loginWithGoogleCredential(credential));
  }, [finishLogin]);

  const updateUser = useCallback((apiUser) => {
    const fresh = normalizeUser(apiUser);
    if (!fresh) return;
    window.sessionStorage.setItem(USER_KEY, JSON.stringify(fresh));
    setUser(fresh);
  }, []);

  const register = useCallback((userData) => registerClient(userData), []);

  const logout = useCallback(async () => {
    let warning = '';
    try {
      await logoutClient();
    } catch (error) {
      warning = error.message;
    } finally {
      clearSession();
    }
    return warning;
  }, [clearSession]);

  const value = useMemo(() => ({
    token,
    user,
    isLoading,
    isAuthenticated: Boolean(token && user),
    authMessage,
    setAuthMessage,
    login,
    loginWithGoogle,
    updateUser,
    register,
    logout,
  }), [token, user, isLoading, authMessage, login, loginWithGoogle, updateUser, register, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider.');
  return context;
}
