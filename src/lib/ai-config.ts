import { prisma } from "@/lib/prisma";

export async function getAiConfig() {
  const configs = await prisma.config.findMany({
    where: { key: { in: ["ai_endpoint", "ai_model", "ai_api_key"] } },
  });
  const values = new Map(configs.map(({ key, value }) => [key, value.trim()]));
  const endpoint = values.get("ai_endpoint");
  const model = values.get("ai_model");
  const apiKey = values.get("ai_api_key");

  if (!endpoint || !model || !apiKey) return null;

  return { url: `${endpoint.replace(/\/+$/, "")}/responses`, model, apiKey };
}
