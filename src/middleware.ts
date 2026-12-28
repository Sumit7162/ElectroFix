import { NextResponse, type NextRequest } from 'next/server'
import { staffAllowed } from '@/lib/staff'

export function middleware(req: NextRequest) {
  if (staffAllowed(req.headers.get('authorization'))) return NextResponse.next()
  return new NextResponse('This page is for ElectroFix shops. Please sign in.', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="ElectroFix shops", charset="UTF-8"' },
  })
}

export const config = { matcher: ['/shop/:path*', '/outbox/:path*'] }
