import { NextRequest, NextResponse } from "next/server";
import { getPublicNowPageData } from "@/lib/public-content";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const rawPage = Number.parseInt(searchParams.get("page") || "1", 10);
    const rawPageSize = Number.parseInt(searchParams.get("page_size") || "10", 10);
    const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
    const pageSize =
      Number.isFinite(rawPageSize) && rawPageSize > 0
        ? Math.min(rawPageSize, 50)
        : 10;

    const data = await getPublicNowPageData(page, pageSize);

    return NextResponse.json(
      {
        memos: data.memos,
        hasMore: data.hasMore,
        page: data.page,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (error) {
    console.error("Load now memos error:", error);
    return NextResponse.json(
      { detail: "加载动态失败" },
      { status: 500 }
    );
  }
}
