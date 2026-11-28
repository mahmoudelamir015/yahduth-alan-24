import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ status: "ok", runtime: process.env["VERCEL_REGION"] ?? "local", now: new Date().toISOString() });
}
