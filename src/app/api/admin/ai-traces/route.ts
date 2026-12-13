import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AiTraceFeature } from "@/generated/prisma/enums";
import { requireCurrentUser } from "@/lib/api-route";
import { prisma } from "@/lib/prisma";

const querySchema = z.object({
  feature: z.enum(AiTraceFeature).optional(),
  status: z.enum(["success", "failure"]).optional(),
  page: z.coerce.number().int().min(1).max(10_000_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export async function GET(request: NextRequest) {
  try {
    const auth = await requireCurrentUser(request, "error");
    if (auth instanceof NextResponse) return auth;

    const query = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
    if (!query.success) {
      return NextResponse.json({ error: "无效的筛选或分页参数" }, { status: 400 });
    }

    const { feature, status, page, pageSize } = query.data;
    const where = { feature, succeeded: status === undefined ? undefined : status === "success" };
    const [items, total] = await Promise.all([
      prisma.aiTrace.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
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
          createdAt: true,
        },
      }),
      prisma.aiTrace.count({ where }),
    ]);

    return NextResponse.json({ items, total }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("获取 AI 调用记录失败:", error);
    return NextResponse.json({ error: "获取 AI 调用记录失败" }, { status: 500 });
  }
}
