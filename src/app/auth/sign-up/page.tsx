import { Metadata } from 'next';
import SignUpView from 'src/sections/auth/sign-up';
import { GuestGuard } from 'src/auth/guard';
export const metadata: Metadata = {
  title: 'Hesap Oluştur',
};

export default function SignUpPage() {
  return <GuestGuard><SignUpView /></GuestGuard>;
}
