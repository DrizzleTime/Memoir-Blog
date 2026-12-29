import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/api-route";
import { getVisitData } from "@/lib/visit-report";

export async function GET(request: NextRequest) {
  try {
    const user = await requireCurrentUser(request);
    if (user instanceof NextResponse) return user;
    return NextResponse.json(await getVisitData(request.nextUrl.searchParams, true));
  } catch (error) {
    console.error("Get visit data error:", error);
    return NextResponse.json({ detail: "获取访问统计失败" }, { status: 500 });
  }
}
