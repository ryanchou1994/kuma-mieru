import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { adminAuthConfig, verifyAdminSessionToken } from '@/utils/auth/admin-auth';
import { LoginForm } from './LoginForm';

const AdminLoginPage = async () => {
  const cookieStore = await cookies();
  const token = cookieStore.get(adminAuthConfig.cookieName)?.value;
  const session = await verifyAdminSessionToken(token);

  if (session) {
    redirect('/admin');
  }

  return <LoginForm />;
};

export default AdminLoginPage;
