'use client';

import axios, { endpoints } from 'src/utils/axios';

import { setSession } from './utils';

// ----------------------------------------------------------------------

export type SignInParams = {
  username: string;
  password: string;
};

export type SignUpParams = {
  email: string;
  password: string;
};

export type updatePasswordWithCodeParams = {
  code: string;
  password: string;
  confirm_password: string;
};

/** **************************************
 * Sign in
 *************************************** */
export const signInWithPassword = async ({ username, password }: SignInParams) => {
  const params = { username, password };
  const res = await axios.post(endpoints.auth.login, params, {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
  });
  const { access_token, refresh_token } = res.data;
  if (!access_token) {
    throw new Error('Access token not found in response');
  }
  setSession(access_token as string);
  return res.data.activated;
};



/** **************************************
 * Sign out
 *************************************** */
export const signOut = (): void => {
  setSession(null);
};

/** **************************************
 * Refresh Token
 *************************************** */
export const refreshToken = async (): Promise<void> => {
  const res = await axios.put(endpoints.auth.login);
  const { access_token } = res.data;
  setSession(access_token as string);
};

