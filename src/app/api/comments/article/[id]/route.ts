import { NextResponse } from "next/server";
import { getCommentList } from "@/lib/comment-pages";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const articleId = Number(id);

    if (!/^[1-9]\d*$/.test(id) || articleId > 2147483647) {
      return NextResponse.json(
        { detail: "无效的文章ID" },
        { status: 400 }
      );
    }

    const article = await prisma.article.findUnique({
      where: { id: articleId, status: "PUBLISHED" },
      select: { id: true },
    });
    if (!article) {
      return NextResponse.json(
        { detail: "文章不存在" },
        { status: 404 }
      );
    }

    return await getCommentList(request, { type: "article", id: articleId });
  } catch (error) {
    console.error("Get article comments error:", error);
    return NextResponse.json(
      { detail: "服务器内部错误" },
      { status: 500 }
    );
  }
}
