'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Box,
  Card,
  Stack,
  TextField,
  Typography,
  InputAdornment,
  IconButton,
  Button,
  Alert,
} from '@mui/material';
import { Icon } from '@iconify/react';
import { signInSchema, type SignInData } from 'src/types/user';
import { signInWithPassword } from 'src/auth/context/jwt/action';
import { useAuthContext } from 'src/auth/hooks';
import { paths } from 'src/routes/paths';
import { toast } from 'sonner';

export default function SignInView() {
  const router = useRouter();
  const { checkUserSession } = useAuthContext();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInData>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      username: '',
      password: '',
    },
  });

  const onSubmit = async (data: SignInData) => {
    try {
      setError(null);
      await signInWithPassword({
        username: data.username,
        password: data.password,
      });

      await checkUserSession?.();

      toast.success('Giriş başarılı!');
      router.push(paths.home.root);
    } catch (err: any) {
      console.error('Login error:', err);
      setError(err.response?.data?.detail || 'Giriş yapılırken bir hata oluştu');
      toast.error('Giriş başarısız');
    }
  };

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        p: 3,
      }}
    >
      <Card
        sx={{
          p: 4,
          maxWidth: 480,
          width: '100%',
        }}
      >
        <Stack spacing={3}>
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
            <Box
              component="img"
              src="/resai-logo-1.png"
              alt="resai"
              sx={{
                width: 64,
                height: 64,
                objectFit: 'contain',
                scale:2.3,
              }}
            />
          </Box>
          <Stack spacing={1}>
            <Typography variant="h4">Giriş Yap</Typography>
            <Typography variant="body2" color="text.secondary">
              Henüz hesabınız yok mu?{' '}
              <Link href={paths.auth.signUp} style={{ textDecoration: 'none' }}>
                <Typography
                  component="span"
                  variant="body2"
                  sx={{ color: 'primary.main', cursor: 'pointer' }}
                >
                  Hesap Oluştur
                </Typography>
              </Link>
            </Typography>
          </Stack>

          {error && (
            <Alert severity="error" onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit(onSubmit)}>
            <Stack spacing={2.5}>
              <TextField
                fullWidth
                label="Kullanıcı Adı"
                {...register('username')}
                error={!!errors.username}
                helperText={errors.username?.message}
                autoComplete="username"
              />

              <TextField
                fullWidth
                label="Şifre"
                type={showPassword ? 'text' : 'password'}
                {...register('password')}
                error={!!errors.password}
                helperText={errors.password?.message}
                autoComplete="current-password"
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={() => setShowPassword(!showPassword)}
                        edge="end"
                      >
                        <Icon
                          icon={showPassword ? 'solar:eye-bold' : 'solar:eye-closed-bold'}
                        />
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />

              <Button
                fullWidth
                size="large"
                type="submit"
                variant="contained"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Giriş Yapılıyor...' : 'Giriş Yap'}
              </Button>
            </Stack>
          </form>
        </Stack>
      </Card>
    </Box>
  );
}
