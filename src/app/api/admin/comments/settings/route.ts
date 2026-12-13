import { NextRequest, NextResponse } from "next/server";
import { getAiConfig } from "@/lib/ai-config";
import { requireCurrentUser } from "@/lib/api-route";
import { COMMENT_MODERATION_KEY, isCommentModerationEnabled } from "@/lib/comment-moderation";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const authResult = await requireCurrentUser(request);
    if (authResult instanceof NextResponse) return authResult;

    return NextResponse.json({ ai_enabled: await isCommentModerationEnabled() });
  } catch (error) {
    console.error("读取评论审核设置失败:", error);
    return NextResponse.json({ detail: "读取评论审核设置失败" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const authResult = await requireCurrentUser(request);
    if (authResult instanceof NextResponse) return authResult;

    const body = await request.json().catch(() => null);
    const enabled = body?.ai_enabled;
    if (typeof enabled !== "boolean") {
      return NextResponse.json({ detail: "ai_enabled 必须是布尔值" }, { status: 400 });
    }
    if (enabled && !(await getAiConfig())) {
      return NextResponse.json({ detail: "请先在系统设置中填写 AI 端点、模型和 API 密钥" }, { status: 400 });
    }

    const value = String(enabled);
    await prisma.config.upsert({
      where: { key: COMMENT_MODERATION_KEY },
      update: { value },
      create: { key: COMMENT_MODERATION_KEY, value, description: "评论 AI 审核开关" },
    });
    return NextResponse.json({ ai_enabled: enabled });
  } catch (error) {
    console.error("保存评论审核设置失败:", error);
    return NextResponse.json({ detail: "保存评论审核设置失败" }, { status: 500 });
  }
}
