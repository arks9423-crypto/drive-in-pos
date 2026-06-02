import { NextResponse, type NextRequest } from 'next/server';

const PUBLIC_PATHS = ['/login'];

const ROLE_ALLOWED: Record<string, string[]> = {
  '/waiter': ['waiter', 'admin'],
  '/kitchen/sandwiches': ['sandwiches_staff', 'admin'],
  '/kitchen/pizza': ['pizza_staff', 'admin'],
  '/kitchen/grills': ['grills_staff', 'admin'],
  '/expediter': ['admin', 'cashier', 'waiter'],
  '/cashier': ['cashier', 'admin'],
  '/delivery': ['cashier', 'admin'],
};

const ROLE_HOME: Record<string, string> = {
  admin: '/admin',
  cashier: '/cashier',
  waiter: '/waiter',
  sandwiches_staff: '/kitchen/sandwiches',
  pizza_staff: '/kitchen/pizza',
  grills_staff: '/kitchen/grills',
};

function decodeTokenPayload(token: string): any {
  try {
    const base64 = token.split('.')[1];
    const decoded = Buffer.from(base64, 'base64').toString('utf-8');
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (PUBLIC_PATHS.includes(pathname)) return NextResponse.next();

  // Get token from cookie or auth header
  const token =
    request.cookies.get('pos_token')?.value ||
    request.headers.get('authorization')?.replace('Bearer ', '');

  // Check for admin paths
  const isAdminPath = pathname.startsWith('/admin');

  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  const payload = decodeTokenPayload(token);
  if (!payload || !payload.role) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Check expiry
  if (payload.exp && payload.exp * 1000 < Date.now()) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  const role = payload.role;

  // Admin only paths
  if (isAdminPath && role !== 'admin') {
    const home = ROLE_HOME[role] || '/login';
    return NextResponse.redirect(new URL(home, request.url));
  }

  // Role-restricted paths
  for (const [path, allowedRoles] of Object.entries(ROLE_ALLOWED)) {
    if (pathname.startsWith(path) && !allowedRoles.includes(role)) {
      const home = ROLE_HOME[role] || '/login';
      return NextResponse.redirect(new URL(home, request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|public).*)'],
};
