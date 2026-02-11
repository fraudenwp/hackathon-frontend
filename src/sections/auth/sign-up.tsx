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
import { signUpSchema, type SignUpData } from 'src/types/user';
import { createUser } from 'src/actions/user';
import { signInWithPassword } from 'src/auth/context/jwt/action';
import { useAuthContext } from 'src/auth/hooks';
import { paths } from 'src/routes/paths';
import { toast } from 'sonner';

export default function SignUpView() {
  const router = useRouter();
  const { checkUserSession } = useAuthContext();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpData>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      username: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (data: SignUpData) => {
    try {
      setError(null);

      // Kullanıcıyı oluştur
      await createUser({
        username: data.username,
        password: data.password,
      });

      // Otomatik olarak giriş yap
      await signInWithPassword({
        username: data.username,
        password: data.password,
      });

      await checkUserSession?.();

      toast.success('Hesap başarıyla oluşturuldu!');
      router.push(paths.home.root);
    } catch (err: any) {
      console.error('Signup error:', err);
      setError(err.response?.data?.detail || 'Hesap oluşturulurken bir hata oluştu');
      toast.error('Hesap oluşturulamadı');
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
            <Typography variant="h4">Hesap Oluştur</Typography>
            <Typography variant="body2" color="text.secondary">
              Zaten hesabınız var mı?{' '}
              <Link href={paths.auth.signIn} style={{ textDecoration: 'none' }}>
                <Typography
                  component="span"
                  variant="body2"
                  sx={{ color: 'primary.main', cursor: 'pointer' }}
                >
                  Giriş Yap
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
                autoComplete="new-password"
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

              <TextField
                fullWidth
                label="Şifre Tekrar"
                type={showConfirmPassword ? 'text' : 'password'}
                {...register('confirmPassword')}
                error={!!errors.confirmPassword}
                helperText={errors.confirmPassword?.message}
                autoComplete="new-password"
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        edge="end"
                      >
                        <Icon
                          icon={showConfirmPassword ? 'solar:eye-bold' : 'solar:eye-closed-bold'}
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
                {isSubmitting ? 'Hesap Oluşturuluyor...' : 'Hesap Oluştur'}
              </Button>
            </Stack>
          </form>
        </Stack>
      </Card>
    </Box>
  );
}
