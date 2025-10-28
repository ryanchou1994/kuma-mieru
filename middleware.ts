import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

import { adminAuthConfig, verifyAdminSessionToken } from '@/utils/auth/admin-auth';

const ADMIN_LOGIN_PATH = '/admin/login';
const ADMIN_HOME_PATH = '/admin';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAdminPage = pathname === ADMIN_HOME_PATH || pathname.startsWith(`${ADMIN_HOME_PATH}/`);
  const isAdminApiRoute = pathname.startsWith('/api/admin');

  if (!isAdminPage && !isAdminApiRoute) {
    return NextResponse.next();
  }

  const token = request.cookies.get(adminAuthConfig.cookieName)?.value;
  const session = await verifyAdminSessionToken(token);
  const isAuthenticated = Boolean(session);

  if (isAdminApiRoute) {
    if (!isAuthenticated) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.next();
  }

  const isLoginRoute = pathname === ADMIN_LOGIN_PATH || pathname.startsWith(`${ADMIN_LOGIN_PATH}/`);

  if (!isAuthenticated && !isLoginRoute) {
    const loginUrl = new URL(ADMIN_LOGIN_PATH, request.url);
    loginUrl.searchParams.set('from', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthenticated && isLoginRoute) {
    return NextResponse.redirect(new URL(ADMIN_HOME_PATH, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
};
