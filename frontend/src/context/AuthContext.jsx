import { createContext, useCallback, useEffect, useState } from "react";
import axios from "axios";

export const AuthContext = createContext();

export default function AuthProvider({ children }) {
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [user, setUser] = useState(null);
  const [isLoadingUser, setIsLoadingUser] = useState(Boolean(token));
  const isLoggedIn = !!token;

  const storeTokenInLS = useCallback((serverToken) => {
    setToken(serverToken);
    setUser(null);
    setIsLoadingUser(true);
    localStorage.setItem("token", serverToken);
  }, []);

  const LogoutUser = useCallback(() => {
    setToken("");
    setUser(null);
    setIsLoadingUser(false);
    localStorage.removeItem("token");
  }, []);

  useEffect(() => {
    if (!token) {
      return;
    }

    let active = true;
    axios
      .get(`${API_BASE_URL}/api/auth/user`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      .then((response) => {
        if (active) {
          setUser(response.data.loggedInUser);
        }
      })
      .catch((error) => {
        console.error("Unable to validate the saved administrator session.", error);
        if (active) {
          setUser(null);
          setToken("");
          localStorage.removeItem("token");
        }
      })
      .finally(() => {
        if (active) {
          setIsLoadingUser(false);
        }
      });

    return () => {
      active = false;
    };
  }, [API_BASE_URL, token]);

  return (
    <AuthContext.Provider
      value={{
        storeTokenInLS,
        isLoggedIn,
        isLoadingUser,
        LogoutUser,
        user,
        token,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
