import { z } from "zod";
import type { AiTraceFeature } from "@/generated/prisma/enums";
import type { getAiConfig } from "@/lib/ai-config";
import { prisma } from "@/lib/prisma";

const responseSchema = z.object({
  status: z.string(),
  incomplete_details: z.object({ reason: z.string() }).nullish(),
  error: z.object({ code: z.string() }).nullish(),
  output: z.unknown(),
  usage: z.unknown(),
});

const outputSchema = z.array(z.object({
  type: z.string(),
  name: z.string().optional(),
  arguments: z.string().optional(),
  status: z.string().optional(),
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
};

type AiConfig = NonNullable<Awaited<ReturnType<typeof getAiConfig>>>;
type AiTool<Schema extends z.ZodObject> = {
  name: string;
  description: string;
  schema: Schema;
};

const generationSettings = {
  COMMENT_MODERATION: { reasoning: { effort: "none" }, max_output_tokens: 2048 },
  ARTICLE_SUMMARY: { reasoning: { effort: "low" }, max_output_tokens: 2048 },
} satisfies Record<AiTraceFeature, { reasoning: { effort: string }; max_output_tokens: number }>;

export function requestAi(config: AiConfig, request: AiRequest): Promise<string>;
export function requestAi<Schema extends z.ZodObject>(
  config: AiConfig,
  request: AiRequest,
  tool: AiTool<Schema>
): Promise<z.infer<Schema>>;
export async function requestAi(config: AiConfig, request: AiRequest, tool?: AiTool<z.ZodObject>) {
  const createdAt = new Date();
  const start = performance.now();
  let httpStatus: number | undefined;
  let usage: z.infer<typeof usageSchema> | undefined;
  let failure: string | undefined;
  let responseText: string | undefined;

  try {
    const settings = generationSettings[request.feature];
    const send = (reasoning?: { effort: string }) => fetch(config.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        instructions: request.instructions,
        input: request.input,
        max_output_tokens: settings.max_output_tokens,
        reasoning,
        tools: tool && [{
          type: "function",
          name: tool.name,
          description: tool.description,
          strict: true,
          parameters: z.toJSONSchema(tool.schema, { target: "openapi-3.0" }),
        }],
        tool_choice: tool && { type: "function", name: tool.name },
        parallel_tool_calls: tool && false,
        store: false,
      }),
      signal: request.signal,
    });
    let response = await send(settings.reasoning);
    if (response.status === 400) {
      const body = await response.json().catch(() => null);
      if (["reasoning", "reasoning.effort"].includes(body?.error?.param)) {
        response = await send();
      }
    }
    httpStatus = response.status;
    if (!response.ok) {
      throw new AiResponseError("AI 服务调用失败，请检查配置是否正确", 502);
    }

    const result = responseSchema.parse(await response.json());
    usage = usageSchema.safeParse(result.usage).data;
    if (result.status !== "completed") {
      const reason = result.incomplete_details?.reason ?? result.error?.code ?? result.status;
      throw new AiResponseError(
        reason === "max_output_tokens"
          ? `AI 生成达到输出上限（${settings.max_output_tokens} Token）`
          : `AI 未完成生成（${reason}）`,
        502
      );
    }

    const output = outputSchema.parse(result.output ?? []);
    if (tool) {
      const calls = output.filter((item) => item.type === "function_call");
      const [call] = calls;
      if (calls.length !== 1 || call.name !== tool.name ||
          (call.status !== undefined && call.status !== "completed")) {
        throw new AiResponseError(`AI 未正确调用 ${tool.name}，预期一次完整调用`, 502);
      }
      responseText = call.arguments;
      try {
        const args = tool.schema.parse(JSON.parse(call.arguments ?? ""));
        responseText = JSON.stringify(args, null, 2);
        return args;
      } catch {
        throw new AiResponseError(`AI 工具 ${tool.name} 参数无效`, 502);
      }
    }

    responseText = output
      .filter((item) => item.type === "message")
      .flatMap((item) => item.content ?? [])
      .filter((part) => part.type === "output_text")
      .map((part) => part.text)
      .join("")
      .trim();
    if (!responseText) {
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
