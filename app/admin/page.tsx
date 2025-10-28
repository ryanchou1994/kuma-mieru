import { cookies } from 'next/headers';

import { adminAuthConfig, verifyAdminSessionToken } from '@/utils/auth/admin-auth';

const AdminDashboardPage = async () => {
  const cookieStore = await cookies();
  const token = cookieStore.get(adminAuthConfig.cookieName)?.value;
  const session = await verifyAdminSessionToken(token);
  const username = session?.username ?? adminAuthConfig.defaultUser;

  return (
    <section className="space-y-6">
      <div className="rounded-lg border bg-card p-6 shadow-sm">
        <div className="space-y-2">
          <h2 className="text-xl font-semibold tracking-tight">Sources</h2>
          <p className="text-sm text-muted-foreground">
            Source management features will appear here. You are signed in as{' '}
            <span className="font-medium text-foreground">{username}</span>.
          </p>
        </div>

        <div className="mt-6 rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
          This is a placeholder for future source management tools.
        </div>
      </div>
    </section>
  );
};

export default AdminDashboardPage;
