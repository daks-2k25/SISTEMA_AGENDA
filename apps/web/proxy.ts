import { jwtVerify } from 'jose';
import { NextResponse, type NextRequest } from 'next/server';

const SESSION_COOKIE = 'session';

async function isValidSession(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const secret = process.env.JWT_SECRET;
  if (!secret) return false;
  try {
    await jwtVerify(token, new TextEncoder().encode(secret), { algorithms: ['HS256'] });
    return true;
  } catch {
    return false;
  }
}

/**
 * Redireciona para /login quem não tem sessão válida.
 * /api/* NÃO passa por aqui: a API se protege sozinha (guard JWT do Nest), e
 * rotas públicas como /api/calendar/{token}.ics, /api/cron e /api/shortcuts precisam ficar livres.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const valid = await isValidSession(token);

  if (pathname === '/login') {
    return valid ? NextResponse.redirect(new URL('/', request.url)) : NextResponse.next();
  }
  if (valid) return NextResponse.next();

  const loginUrl = new URL('/login', request.url);
  if (pathname !== '/') loginUrl.searchParams.set('next', pathname + search);
  const res = NextResponse.redirect(loginUrl);
  if (token) res.cookies.delete(SESSION_COOKIE);
  return res;
}

export const config = {
  matcher: [
    '/((?!api/|_next/|manifest.webmanifest|sw.js|icons/|favicon.ico|apple-touch-icon.png|robots.txt).*)',
  ],
};
