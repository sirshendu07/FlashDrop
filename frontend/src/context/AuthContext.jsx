import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { authApi } from "../api/authApi";
import { setAuthFailureHandler } from "../api/client";
import { storage } from "../utils/storage";

const AuthContext = createContext(null);

const normalizeUser = (raw) =>
  raw
    ? {
        id: raw.id || raw._id,
        name: raw.name,
        email: raw.email,
        role: raw.role,
        isVerified: raw.isVerified ?? true,
      }
    : null;

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => normalizeUser(storage.getUser()));
  const [loading, setLoading] = useState(() => Boolean(storage.getAccessToken()));

  const clearSession = useCallback(() => {
    storage.clearAuth();
    setUser(null);
  }, []);

  useEffect(() => {
    setAuthFailureHandler(() => {
      clearSession();
      toast.error("Session expired. Please log in again.");
      navigate("/login", { replace: true });
    });
  }, [clearSession, navigate]);

  useEffect(() => {
    const token = storage.getAccessToken();
    if (!token) {
      setLoading(false);
      return;
    }
    authApi
      .getProfile()
      .then(({ user: profile }) => {
        const next = normalizeUser(profile);
        setUser(next);
        storage.setUser(next);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await authApi.login({ email, password });
    const nextUser = normalizeUser(data.user);
    storage.setTokens({ accessToken: data.accessToken, refreshToken: data.refreshToken });
    storage.setUser(nextUser);
    setUser(nextUser);
    return nextUser;
  }, []);

  const updateUser = useCallback((rawUser) => {
    const next = normalizeUser(rawUser);
    if (!next) return;
    storage.setUser(next);
    setUser(next);
  }, []);

  const setTokens = useCallback(({ accessToken, refreshToken }) => {
    storage.setTokens({ accessToken, refreshToken });
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = storage.getRefreshToken();
    try {
      if (refreshToken) await authApi.logout(refreshToken);
    } catch {
      // clear local session even if server logout fails
    } finally {
      clearSession();
      toast.success("Logged out");
      navigate("/");
    }
  }, [clearSession, navigate]);

  const logoutAll = useCallback(async () => {
    try {
      await authApi.logoutAll();
      clearSession();
      toast.success("Signed out of all devices");
      navigate("/login", { replace: true });
      return true;
    } catch (err) {
      toast.error(err?.response?.data?.error || "Could not sign out of all devices");
      return false;
    }
  }, [clearSession, navigate]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === "ADMIN",
        login,
        updateUser,
        setTokens,
        logout,
        logoutAll,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
