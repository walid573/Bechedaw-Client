import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"

export async function GET() {
  const { status, body } = await backendRequest("/api/v1/orders/me/summary")
  return NextResponse.json(body, { status })
}
