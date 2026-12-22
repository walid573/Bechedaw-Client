import {
  getAuthProxyUpstreamBaseUrl,
  proxyAuthRequest,
} from "@/lib/api/auth-proxy"

// Auth responses depend on cookies/headers and must never be cached.
export const dynamic = "force-dynamic"

async function handle(request: Request): Promise<Response> {
  return proxyAuthRequest(request, getAuthProxyUpstreamBaseUrl())
}

export async function GET(request: Request) {
  return handle(request)
}

export async function HEAD(request: Request) {
  return handle(request)
}

export async function POST(request: Request) {
  return handle(request)
}

export async function PUT(request: Request) {
  return handle(request)
}

export async function PATCH(request: Request) {
  return handle(request)
}

export async function DELETE(request: Request) {
  return handle(request)
}

export async function OPTIONS(request: Request) {
  return handle(request)
}
