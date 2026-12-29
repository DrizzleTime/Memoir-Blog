import { NextRequest, NextResponse } from "next/server";
import { archiveFilters } from "@/lib/archive";
import { getPublicHomeArticles } from "@/lib/public-content";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const rawPage = Number.parseInt(searchParams.get("page") || "1", 10);
    const rawPageSize = Number.parseInt(searchParams.get("page_size") || "20", 10);
    const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
    const pageSize =
      Number.isFinite(rawPageSize) && rawPageSize > 0
        ? Math.min(rawPageSize, 50)
        : 20;

    const filters = archiveFilters(searchParams.get("year"), searchParams.get("category"));
    const data = await getPublicHomeArticles(page, pageSize, filters);

    return NextResponse.json(
      {
        articles: data.articles,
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
    console.error("Load home articles error:", error);
    return NextResponse.json(
      { detail: "加载文章失败" },
      { status: 500 }
    );
  }
}
