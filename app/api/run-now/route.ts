import { NextResponse } from "next/server";
import { runDigest } from "@/lib/digest";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Manual trigger used by the dashboard "Run digest now" button (local testing).
export async function POST() {
  try {
    const result = await runDigest();
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: (e as Error).message },
      { status: 500 },
    );
  }
}
