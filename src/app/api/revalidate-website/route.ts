// The backend calls this after the website is edited in the dashboard,
// so visitors see the change right away instead of after the 5-minute cache.
import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;

  if (!secret || req.headers.get("x-revalidate-secret") !== secret) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  // Next 15 takes one argument, Next 16 a second ("max"); the cast keeps both happy
  (revalidateTag as (tag: string, profile?: string) => void)("website", "max");
  revalidatePath("/", "layout");

  return NextResponse.json({ ok: true });
}
