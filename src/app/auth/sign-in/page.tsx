import { Metadata } from 'next';
import SignInView from 'src/sections/auth/sign-in';
import { GuestGuard } from 'src/auth/guard';
export const metadata: Metadata = {
  title: 'Giriş Yap',
};

export default function SignInPage() {
  return <GuestGuard><SignInView /></GuestGuard>;
}
