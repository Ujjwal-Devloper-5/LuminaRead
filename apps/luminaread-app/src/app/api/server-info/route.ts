import { NextResponse } from 'next/server';
import { getServerRuntimeConfig } from '@/services/runtimeConfig';

export const dynamic = 'force-dynamic';

const SERVER_INFO_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store, max-age=0',
};

export function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: SERVER_INFO_HEADERS,
  });
}

/**
 * Public discovery metadata used by desktop, mobile, and web LuminaRead
 * clients when connecting to a self-hosted private server at runtime.
 */
export function GET(request: Request) {
  const runtime = getServerRuntimeConfig();
  const originFallback = (() => {
    try {
      return new URL(request.url).origin;
    } catch {
      return undefined;
    }
  })();

  const payload = {
    brand: 'LuminaRead',
    apiBaseUrl: runtime.apiBaseUrl ?? originFallback,
    supabaseUrl: runtime.supabaseUrl ?? '',
    supabaseAnonKey: runtime.supabaseAnonKey ?? '',
    objectStorageType: runtime.objectStorageType ?? 's3',
    selfHosted: runtime.selfHosted ?? true,
    inviteOnly: process.env['DISABLE_SIGNUP'] === 'true',
  };

  return NextResponse.json(payload, { headers: SERVER_INFO_HEADERS });
}
