import type { ReactNode } from 'react';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { adminAuthConfig, verifyAdminSessionToken } from '@/utils/auth/admin-auth';
import { logoutAction } from './actions';

const ADMIN_LOGIN_PATH = '/admin/login';

const extractPathname = (headerList: Awaited<ReturnType<typeof headers>>) => {
  const candidates = [
    headerList.get('x-invoke-path'),
    headerList.get('x-matched-path'),
    headerList.get('next-url'),
  ];

  for (const candidate of candidates) {
    if (!candidate) continue;
    if (candidate.startsWith('/')) {
      return candidate;
    }

    try {
      return new URL(candidate, 'http://localhost').pathname;
    } catch (error) {
      // ignore malformed values and continue
    }
  }

  return '';
};

const AdminLayout = async ({ children }: { children: ReactNode }) => {
  const cookieStore = await cookies();
  const token = cookieStore.get(adminAuthConfig.cookieName)?.value;
  const session = await verifyAdminSessionToken(token);

  const headerList = await headers();
  const pathname = extractPathname(headerList);
  const isLoginRoute = pathname === ADMIN_LOGIN_PATH || pathname.startsWith(`${ADMIN_LOGIN_PATH}/`);

  if (isLoginRoute) {
    if (session) {
      redirect('/admin');
    }

    return (
      <div className="flex justify-center py-16">
        <div className="w-full max-w-md">{children}</div>
      </div>
    );
  }

  if (!session) {
    redirect(ADMIN_LOGIN_PATH);
  }

  const username = session.username;

  return (
    <div className="space-y-6 py-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Signed in as</p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">{username}</h1>
          <p className="text-sm text-muted-foreground">Admin dashboard</p>
        </div>

        <form action={logoutAction}>
          <button
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            type="submit"
          >
            Log out
          </button>
        </form>
      </header>

      <nav className="flex items-center gap-3 border-b pb-3 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">Sources</span>
        <span className="rounded-full border px-2 py-0.5 text-xs uppercase tracking-wide">
          Coming soon
        </span>
      </nav>

      <div>{children}</div>
    </div>
  );
};

export default AdminLayout;
