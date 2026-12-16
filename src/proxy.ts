import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { isDemoMode } from '@/demo/demo-mode'

export async function proxy(request: NextRequest) {
  if (isDemoMode) {
    return request.nextUrl.pathname === '/login'
      ? NextResponse.redirect(new URL('/', request.url))
      : NextResponse.next()
  }

  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value)
          response = NextResponse.next({ request })
          for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options)
        },
      },
    },
  )

  const { data } = await supabase.auth.getClaims()

  // Actions are POST requests and redirect by themselves, with the expired session notice.
  if (!data && request.method === 'GET' && request.nextUrl.pathname !== '/login') {
    return NextResponse.redirect(new URL('/login', request.url))
  }
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|icon.svg|apple-icon.png|robots.txt).*)'],
}
