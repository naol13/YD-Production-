import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { getCmsData, saveCmsData } from "@/lib/admin-repository";
import type { CmsDataStore } from "@/lib/admin-types";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const cms = await getCmsData();
  return NextResponse.json({ ok: true, cms });
}

export async function PUT(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  let body: { cms?: CmsDataStore };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.cms || !Array.isArray(body.cms.services) || !Array.isArray(body.cms.portfolio)) {
    return NextResponse.json(
      { ok: false, error: "Invalid CMS payload." },
      { status: 400 }
    );
  }

  const saved = await saveCmsData(body.cms);
  return NextResponse.json({ ok: true, cms: saved });
}
