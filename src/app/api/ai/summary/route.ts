import { NextRequest, NextResponse } from "next/server";
import { getAiConfig } from "@/lib/ai-config";
import { requireCurrentUser } from "@/lib/api-route";

interface ResponsesResult {
  status?: string;
  output?: Array<{
    type: string;
    content?: Array<{ type: string; text?: string }>;
  }>;
}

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

    const aiResponse = await fetch(config.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        instructions: SUMMARY_INSTRUCTIONS,
        input: content,
        max_output_tokens: 500,
        store: false,
      }),
    });

    if (!aiResponse.ok) {
      console.error("AI Responses API HTTP error:", aiResponse.status);
      return NextResponse.json(
        { detail: "AI 服务调用失败，请检查配置是否正确" },
        { status: 502 }
      );
    }

    const aiResult: ResponsesResult = await aiResponse.json();
    if (aiResult.status !== "completed") {
      console.error("AI Responses API generation status:", aiResult.status);
      return NextResponse.json(
        { detail: "AI 未完成摘要生成，请重试" },
        { status: 502 }
      );
    }

    const summary = aiResult.output
      ?.filter((item) => item.type === "message")
      .flatMap((item) => item.content ?? [])
      .filter((part) => part.type === "output_text")
      .map((part) => part.text)
      .join("")
      .trim();

    if (!summary) {
      return NextResponse.json(
        { detail: "AI 未能生成有效的摘要" },
        { status: 500 }
      );
    }

    return NextResponse.json({ summary });
  } catch (error) {
    console.error("Generate summary error:", error);
    return NextResponse.json(
      { detail: "服务器内部错误" },
      { status: 500 }
    );
  }
}
