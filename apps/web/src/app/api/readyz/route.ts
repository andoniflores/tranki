import { checkDbHealth } from "@tranki/db";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await checkDbHealth();
  if (!db.ok) {
    const status = db.reason === "unconfigured" ? "unconfigured" : "unavailable";
    return NextResponse.json({ status }, { status: 503 });
  }
  return NextResponse.json({ status: "ready" }, { status: 200 });
}
