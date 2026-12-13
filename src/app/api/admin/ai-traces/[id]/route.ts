import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/api-route";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireCurrentUser(request, "error");
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const traceId = Number(id);
    if (!Number.isInteger(traceId) || traceId <= 0) {
      return NextResponse.json({ error: "无效的调用记录 ID" }, { status: 400 });
    }

    const trace = await prisma.aiTrace.findUnique({
      where: { id: traceId },
      select: {
        id: true,
        feature: true,
        model: true,
        commentId: true,
        succeeded: true,
        durationMs: true,
        inputTokens: true,
        outputTokens: true,
        httpStatus: true,
        error: true,
        requestInstructions: true,
        requestInput: true,
        responseText: true,
        createdAt: true,
      },
    });

    if (!trace) {
      return NextResponse.json({ error: "调用记录不存在" }, { status: 404 });
    }

    return NextResponse.json(trace, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("获取 AI 调用记录详情失败:", error);
    return NextResponse.json({ error: "获取 AI 调用记录详情失败" }, { status: 500 });
  }
}
