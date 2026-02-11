import { User, UserCreate } from '../types/user';
import axios, { endpoints } from '../utils/axios';

// ----------------------------------------------------------------------
const USER_ENDPOINT = endpoints.user.root;
const USER_ME_ENDPOINT = endpoints.user.me;
const USER_GET_USER_ENDPOINT = endpoints.user.getUser;
// ----------------------------------------------------------------------

// ----------------------------------------------------------------------

export async function fetchUser(userId: string): Promise<User> {
  const res = await axios.get(`${USER_GET_USER_ENDPOINT}${userId}`);
  return res.data;
}
// ----------------------------------------------------------------------

  export async function fetchUsers(searchUsername?: string): Promise<User[]> {  
  const res = await axios.get(`${USER_GET_USER_ENDPOINT}get_users/`, {
    params: searchUsername ? { search_username: searchUsername } : {},
  });
  return res.data;
}

export async function fetchUserByEmail(email: string): Promise<User> {
  const res = await axios.get(`${USER_ENDPOINT}by_email/`, {
    params: {
      email: email,
    },
  });
  return res.data;
}
// ----------------------------------------------------------------------

export async function createUser(user: UserCreate): Promise<User> {
  const formData = new FormData();

  formData.append('username', user.username);
  formData.append('password', user.password);

  const res = await axios.post(endpoints.auth.signup, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return res.data;
}
export async function testEndpoint() {
  const res = await axios.get('/user/test/');
  return res.data;
}
// ----------------------------------------------------------------------

export async function updateUser(userId: string, user: User): Promise<void> {
  await axios.put(`${USER_ENDPOINT}${userId}`, user, {
    params: {},
  });
}

// ----------------------------------------------------------------------

export async function deleteUser(userId: string): Promise<void> {
  await axios.delete(`${USER_ENDPOINT}${userId}`, {
    params: {},
  });
}

// ----------------------------------------------------------------------

export async function uploadUserProfilePhoto(file: File) {
  const formData = new FormData();
  formData.append('file', file);

  const response = await axios.post(`${USER_ME_ENDPOINT}photo/`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
}

// ----------------------------------------------------------------------

export async function deleteUserProfilePhoto() {
  await axios.delete(`${USER_ME_ENDPOINT}photo/`);
}

// ----------------------------------------------------------------------
// AUTH FUNCTIONS
// ----------------------------------------------------------------------

export interface LoginRequest {
  username: string; // OAuth2PasswordRequestForm'da 'username' kullanır (email için)
  password: string;
}

export interface Token {
  access_token: string;
  token_type: string;
}

export async function loginUser(credentials: LoginRequest): Promise<Token> {
  // OAuth2PasswordRequestForm formatında URL-encoded data gönder
  const params = new URLSearchParams();
  params.append('username', credentials.username);
  params.append('password', credentials.password);

  const res = await axios.post(endpoints.auth.login, params, {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
  });
  
  return res.data;
}

export interface ResetPasswordRequest {
  email: string;
}


// ----------------------------------------------------------------------
// GET CURRENT USER (ME)
// ----------------------------------------------------------------------

export async function fetchCurrentUser(): Promise<User> {
  const res = await axios.get(endpoints.user.me);
  return res.data?.user ?? res.data;
}

// ----------------------------------------------------------------------