import type { Metadata } from 'next';
import { AuthForm } from '../(auth)/AuthForm';
import { loginAction } from '../(auth)/actions';
import { demoLoginAction } from '../(auth)/demo';

export const metadata: Metadata = { title: 'Log in' };

export default function Login() {
  return (
    <AuthForm title="Welcome back" sub="Log in with the number you signed up with." submit="Log in" action={loginAction}
      fields={[{ name: 'phone', label: 'Phone number', placeholder: '6 70 12 34 56', autoComplete: 'tel', inputMode: 'tel' },
               { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password' }]}
      alt={{ text: 'New here?', href: '/signup', link: 'Create your shop' }}>
      <form action={demoLoginAction} className="inset" style={{ marginTop: 10 }}><button className="btn-plain">Look around the demo shop instead</button></form>
    </AuthForm>
  );
}
