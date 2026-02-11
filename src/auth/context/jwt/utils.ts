import { paths } from 'src/routes/paths';
import axios from 'src/utils/axios';

import { STORAGE_KEY } from './constant';

// ----------------------------------------------------------------------

export function jwtDecode(token: string) {
  if (!token) return null;

  const parts = token.split('.');

  if (parts.length < 2) {
    throw new Error('Invalid token!');
  }

  const base64Url = parts[1];
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const decoded = JSON.parse(atob(base64));

  // eslint-disable-next-line @typescript-eslint/no-unsafe-return
  return decoded;
}

// ----------------------------------------------------------------------

export function isValidToken(accessToken: string) {
  if (!accessToken) {
    return false;
  }

  try {
    const decoded = jwtDecode(accessToken);

    if (!decoded || !('exp' in decoded)) {
      return false;
    }

    const currentTime = Date.now() / 1000;

    return decoded.exp > currentTime;
  } catch (error) {
    return false;
  }
}

// ----------------------------------------------------------------------

export function tokenExpired(exp: number) {
  const currentTime = Date.now();
  const timeLeft = exp * 1000 - currentTime;

  setTimeout(() => {
    localStorage.removeItem(STORAGE_KEY);
    window.location.href = paths.auth.signIn;
  }, timeLeft);
}

// ----------------------------------------------------------------------

// eslint-disable-next-line @typescript-eslint/require-await
export function setSession(accessToken: string | null) {
  if (accessToken) {
    localStorage.setItem(STORAGE_KEY, accessToken);

    axios.defaults.headers.common.Authorization = `Bearer ${accessToken}`;

    const decodedToken = jwtDecode(accessToken); // ~3 days by minimals server

    if (decodedToken && 'exp' in decodedToken) {
      tokenExpired(decodedToken.exp as number);
    } else {
      throw new Error('Invalid access token!');
    }
  } else {
    localStorage.removeItem(STORAGE_KEY);
    delete axios.defaults.headers.common.Authorization;
  }
}
