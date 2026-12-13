import { NextRequest, NextResponse } from "next/server";
import { getAiConfig } from "@/lib/ai-config";
import { AiResponseError, requestAiText } from "@/lib/ai-response";
import { requireCurrentUser } from "@/lib/api-route";

const SUMMARY_INSTRUCTIONS = `你是一个专业的文章摘要生成助手。请为用户提供的文章生成一个简洁的摘要。

要求：
1. 保持原文的写作风格和语气，可以适当修改原文的表达方式，但不要改变原文的意思
2. 突出文章核心要点
3. 保持原文的人称（第一人称/第三人称）
4. 摘要长度控制在 50-80 字之间
5. 不要添加原文没有的信息
6. 直接输出摘要内容，不要添加任何前缀或说明`;

export async function POST(request: NextRequest) {
  try {
    const authResult = await requireCurrentUser(request);
    if (authResult instanceof NextResponse) {
      return authResult;
    }

    const body = await request.json();
    const { content } = body;

    if (!content || typeof content !== "string") {
      return NextResponse.json(
        { detail: "content 是必填项" },
        { status: 400 }
      );
    }

    if (content.trim().length < 50) {
      return NextResponse.json(
        { detail: "文章内容太短，无法生成摘要" },
        { status: 400 }
      );
    }

    const config = await getAiConfig();
    if (!config) {
      return NextResponse.json(
        { detail: "AI 配置不完整，请先在系统设置中配置 AI 参数" },
        { status: 400 }
      );
    }

    const summary = await requestAiText(config, {
      feature: "ARTICLE_SUMMARY",
      instructions: SUMMARY_INSTRUCTIONS,
      input: content,
    });

    return NextResponse.json({ summary });
  } catch (error) {
    console.error("Generate summary error:", error);
    if (error instanceof AiResponseError) {
      return NextResponse.json({ detail: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { detail: "服务器内部错误" },
      { status: 500 }
    );
  }
}
