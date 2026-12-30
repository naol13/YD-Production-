import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, verifySameOriginRequest } from "@/lib/admin-auth";
import { getOrCreateGalleryForProject } from "@/lib/admin-repository";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const gallery = await getOrCreateGalleryForProject(id);
  if (!gallery) {
    return NextResponse.json(
      { ok: false, error: "Project not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, gallery }, { status: 201 });
}
