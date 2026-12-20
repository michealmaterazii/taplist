import type { Metadata } from 'next';
import { AuthForm } from '../(auth)/AuthForm';
import { signupAction } from '../(auth)/actions';

export const metadata: Metadata = { title: 'Create your shop' };

export default function Signup() {
  return (
    <AuthForm title="Create your shop" sub="Two minutes. Then add your menu and share your link on WhatsApp." submit="Create my shop" action={signupAction}
      fields={[{ name: 'shopName', label: 'Shop name', placeholder: 'Molyko Kitchen' },
               { name: 'area', label: 'Area', placeholder: 'Molyko, Buea' },
               { name: 'name', label: 'Your name', placeholder: 'Ngozi', autoComplete: 'name' },
               { name: 'phone', label: 'WhatsApp number', placeholder: '6 70 12 34 56', autoComplete: 'tel', inputMode: 'tel' },
               { name: 'password', label: 'Password (8 characters or more)', type: 'password', autoComplete: 'new-password' }]}
      alt={{ text: 'Already have a shop?', href: '/login', link: 'Log in' }} />
  );
}
