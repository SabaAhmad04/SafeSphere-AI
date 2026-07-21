import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../services/api.js';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem('safesphere_token');
    const savedUser = localStorage.getItem('safesphere_user');
    if (savedToken && savedUser) {
      setToken(savedToken);
      try {
        setUser(JSON.parse(savedUser));
      } catch {
        localStorage.removeItem('safesphere_token');
        localStorage.removeItem('safesphere_user');
        setLoading(false);
        return;
      }
      authAPI.getProfile()
        .then((res) => {
          setUser(res.data.user);
          localStorage.setItem('safesphere_user', JSON.stringify(res.data.user));
        })
        .catch(() => {
          localStorage.removeItem('safesphere_token');
          localStorage.removeItem('safesphere_user');
          setToken(null);
          setUser(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await authAPI.login(email, password);
    localStorage.setItem('safesphere_token', res.data.token);
    localStorage.setItem('safesphere_user', JSON.stringify(res.data.user));
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data;
  }, []);

  const demoLogin = useCallback(async (role) => {
    const res = await authAPI.demoLogin(role);
    localStorage.setItem('safesphere_token', res.data.token);
    localStorage.setItem('safesphere_user', JSON.stringify(res.data.user));
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data;
  }, []);

  const register = useCallback(async (name, email, password, role) => {
    const res = await authAPI.register(name, email, password, role);
    localStorage.setItem('safesphere_token', res.data.token);
    localStorage.setItem('safesphere_user', JSON.stringify(res.data.user));
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('safesphere_token');
    localStorage.removeItem('safesphere_user');
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, demoLogin, register, logout, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  );
};
