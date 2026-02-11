import { z } from 'zod';
export interface UserBase {
  username: string;
}

export interface UserCreate extends UserBase {
  password: string;
}


export interface User extends UserBase {
  id: string;
  disabled: boolean;
  created_at: string;
  updated_at?: string | null;
}



// Zod şemaları
export const signUpSchema = z.object({
  username: z
    .string()
    .min(3, 'Kullanıcı adı en az 3 karakter olmalıdır')
    .max(20, 'Kullanıcı adı en fazla 20 karakter olabilir')
    .regex(/^[a-zA-Z0-9_]+$/, 'Kullanıcı adı sadece harf, rakam ve alt çizgi içerebilir'),
  password: z
    .string()
    .min(8, 'Şifre en az 8 karakter olmalıdır')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?])/, 'Şifre en az bir küçük harf, bir büyük harf, bir rakam ve bir özel karakter içermelidir'),
  confirmPassword: z
    .string()
    .min(1, 'Şifre tekrarı gereklidir'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Şifreler eşleşmiyor',
  path: ['confirmPassword'],
});


export type SignUpData = z.infer<typeof signUpSchema>;

export const signInSchema = z.object({
  username: z
    .string()
    .min(1, 'Kullanıcı adı gereklidir'),
  password: z
    .string()
    .min(1, 'Şifre gereklidir'),
});

export type SignInData = z.infer<typeof signInSchema>;
