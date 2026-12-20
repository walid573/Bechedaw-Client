import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"

export async function GET() {
  const { status, body } = await backendRequest("/api/v1/sellers/me/application")
  return NextResponse.json(body, { status })
}
