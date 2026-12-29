import { NextResponse } from "next/server";
import { getCommentList } from "@/lib/comment-pages";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const memoId = Number(id);

    if (!/^[1-9]\d*$/.test(id) || memoId > 2147483647) {
      return NextResponse.json(
        { detail: "无效的动态ID" },
        { status: 400 }
      );
    }

    const memo = await prisma.memo.findUnique({
      where: { id: memoId, isPublished: true },
      select: { id: true },
    });
    if (!memo) {
      return NextResponse.json(
        { detail: "动态不存在" },
        { status: 404 }
      );
    }

    return await getCommentList(request, { type: "memo", id: memoId });
  } catch (error) {
    console.error("Get memo comments error:", error);
    return NextResponse.json(
      { detail: "服务器内部错误" },
      { status: 500 }
    );
  }
}
