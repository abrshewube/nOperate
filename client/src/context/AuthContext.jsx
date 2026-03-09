import { createContext, useEffect, useMemo, useState } from 'react';
import { apiClient } from '../services/apiClient.js';

const AuthContext = createContext(null);

const STORAGE_KEY = 'noperate_restaurant_auth';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [restaurant, setRestaurant] = useState(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      setIsBootstrapping(true);
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
          return;
        }
        const parsed = JSON.parse(raw);
        if (!parsed.token) {
          return;
        }

        // verify token + fetch latest user/restaurant
        const res = await apiClient.get('/auth/me', {
          headers: {
            Authorization: `Bearer ${parsed.token}`,
          },
        });

        if (cancelled) return;

        setToken(parsed.token);
        setUser(res.data.user);
        setRestaurant(res.data.restaurant);
      } catch {
        // any error clears stored auth
        if (!cancelled) {
          localStorage.removeItem(STORAGE_KEY);
          setToken(null);
          setUser(null);
          setRestaurant(null);
        }
      } finally {
        if (!cancelled) {
          setIsBootstrapping(false);
        }
      }
    }

    bootstrap();

    return () => {
      cancelled = true;
    };
  }, []);

  const login = (payload) => {
    const next = {
      token: payload.token,
      user: payload.user,
      restaurant: payload.restaurant,
    };
    setToken(next.token);
    setUser(next.user);
    setRestaurant(next.restaurant);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setRestaurant(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  const value = useMemo(
    () => ({
      token,
      user,
      restaurant,
      isBootstrapping,
      isAuthenticated: Boolean(token && user),
      login,
      logout,
    }),
    [token, user, restaurant, isBootstrapping],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthContext;


