import { NextRequest, NextResponse } from 'next/server';

function unauthorizedResponse(status: number, message: string) {
  return NextResponse.json(
    {
      success: false,
      error: message,
      timestamp: Date.now(),
    },
    { status },
  );
}

export function middleware(request: NextRequest) {
  const adminToken = process.env.ADMIN_SESSION_TOKEN;

  if (!request.nextUrl.pathname.startsWith('/api/admin')) {
    return NextResponse.next();
  }

  if (!adminToken) {
    console.warn('ADMIN_SESSION_TOKEN is not configured. Blocking admin request.');
    return unauthorizedResponse(500, 'Admin session is not configured.');
  }

  const headerToken = request.headers.get('x-admin-session');
  const authorizationHeader = request.headers.get('authorization');
  const cookieToken = request.cookies.get('admin_session')?.value;

  const bearerToken = authorizationHeader?.startsWith('Bearer ')
    ? authorizationHeader.slice('Bearer '.length)
    : null;

  if (headerToken === adminToken || cookieToken === adminToken || bearerToken === adminToken) {
    return NextResponse.next();
  }

  return unauthorizedResponse(401, 'Unauthorized.');
}

export const config = {
  matcher: ['/api/admin/:path*'],
};
