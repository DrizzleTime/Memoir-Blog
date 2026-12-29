import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/api-route";
import { prisma } from "@/lib/prisma";
import { clearVisitReports, formatDateKey, getVisitData, parseDateOnly } from "@/lib/visit-report";

export async function GET(request: NextRequest) {
  try {
    const user = await requireCurrentUser(request);
    if (user instanceof NextResponse) return user;
    return NextResponse.json(await getVisitData(request.nextUrl.searchParams));
  } catch (error) {
    console.error("Get visit data error:", error);
    return NextResponse.json({ detail: "获取访问统计失败" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const currentUser = await requireCurrentUser(request);
    if (currentUser instanceof NextResponse) {
      return currentUser;
    }

    const body = await request.json().catch(() => null);
    const mode = body?.mode;

    if (mode === "all") {
      const result = await prisma.visitLog.deleteMany();
      clearVisitReports();
      return NextResponse.json({
        deleted_count: result.count,
        message: `已清空 ${result.count} 条访问统计`,
      });
    }

    if (mode === "before_date") {
      const beforeDate = parseDateOnly(
        typeof body?.before_date === "string" ? body.before_date : null
      );

      if (!beforeDate) {
        return NextResponse.json(
          { detail: "请选择有效的清理日期" },
          { status: 400 }
        );
      }

      const result = await prisma.visitLog.deleteMany({
        where: {
          visitedAt: {
            lt: beforeDate,
          },
        },
      });

      clearVisitReports();
      return NextResponse.json({
        deleted_count: result.count,
        message: `已删除 ${result.count} 条 ${formatDateKey(beforeDate)} 之前的访问统计`,
      });
    }

    return NextResponse.json(
      { detail: "不支持的清理方式" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Clear visit stats error:", error);
    return NextResponse.json(
      { detail: "服务器内部错误" },
      { status: 500 }
    );
  }
}
