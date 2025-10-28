'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { adminAuthConfig } from '@/utils/auth/admin-auth';

export const logoutAction = async () => {
  const cookieStore = await cookies();
  cookieStore.set({
    name: adminAuthConfig.cookieName,
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });

  redirect('/admin/login');
};
