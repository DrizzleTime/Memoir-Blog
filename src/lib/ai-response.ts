import { z } from "zod";
import type { AiTraceFeature } from "@/generated/prisma/enums";
import type { getAiConfig } from "@/lib/ai-config";
import { prisma } from "@/lib/prisma";

const responseSchema = z.object({
  status: z.unknown(),
  output: z.unknown(),
  usage: z.unknown(),
});

const outputSchema = z.array(z.object({
  type: z.string(),
  content: z.array(z.object({ type: z.string(), text: z.string().optional() })).optional(),
}));

const tokenCount = z.number().int().min(0).max(2_147_483_647).optional().catch(undefined);
const usageSchema = z.object({ input_tokens: tokenCount, output_tokens: tokenCount });

export class AiResponseError extends Error {
  constructor(message: string, readonly status = 500) {
    super(message);
  }
}

type AiRequest = {
  feature: AiTraceFeature;
  instructions: string;
  input: string;
  commentId?: number;
  signal?: AbortSignal;
  validateText?: (text: string) => boolean;
};

export async function requestAiText(
  config: NonNullable<Awaited<ReturnType<typeof getAiConfig>>>,
  request: AiRequest
) {
  const createdAt = new Date();
  const start = performance.now();
  let httpStatus: number | undefined;
  let usage: z.infer<typeof usageSchema> | undefined;
  let failure: string | undefined;
  let responseText: string | undefined;

  try {
    const response = await fetch(config.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        instructions: request.instructions,
        input: request.input,
        max_output_tokens: 500,
        store: false,
      }),
      signal: request.signal,
    });
    httpStatus = response.status;
    if (!response.ok) {
      throw new AiResponseError("AI 服务调用失败，请检查配置是否正确", 502);
    }

    const result = responseSchema.parse(await response.json());
    usage = usageSchema.safeParse(result.usage).data;
    if (result.status !== "completed") {
      throw new AiResponseError("AI 未完成生成，请重试", 502);
    }

    responseText = outputSchema.parse(result.output ?? [])
      .filter((item) => item.type === "message")
      .flatMap((item) => item.content ?? [])
      .filter((part) => part.type === "output_text")
      .map((part) => part.text)
      .join("")
      .trim();
    if (!responseText || (request.validateText && !request.validateText(responseText))) {
      throw new AiResponseError("AI 返回了无效的结果");
    }
    return responseText;
  } catch (error) {
    if (error instanceof AiResponseError) {
      failure = error.message;
    } else if (request.signal?.aborted) {
      failure = "AI 服务请求超时";
    } else if (httpStatus === undefined) {
      failure = "无法连接 AI 服务";
    } else {
      failure = "AI 服务响应格式无效";
    }
    throw error;
  } finally {
    try {
      await prisma.aiTrace.create({
        data: {
          feature: request.feature,
          model: config.model,
          commentId: request.commentId,
          succeeded: failure === undefined,
          durationMs: Math.round(performance.now() - start),
          httpStatus,
          inputTokens: usage?.input_tokens,
          outputTokens: usage?.output_tokens,
          error: failure,
          requestInstructions: request.instructions,
          requestInput: request.input,
          responseText,
          createdAt,
        },
      });
    } catch {
      console.error("写入 AI Trace 失败", request.feature);
    }
  }
}
