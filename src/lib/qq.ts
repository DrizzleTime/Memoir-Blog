import { createHash } from "node:crypto";
import sharp from "sharp";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { resolveSiteUrl } from "@/lib/site";
import { revalidateMemos } from "@/lib/revalidate";
import { saveBufferAsUploadFile } from "@/lib/upload-file";

interface QQConfig {
  appId: string;
  appSecret: string;
  userOpenId: string;
}

const QQ_API_BASE = "https://api.bot.qq.com";
const QQ_API_TIMEOUT_MS = 10000;

interface QQAccessTokenPayload {
  access_token?: string;
  expires_in?: number | string;
  code?: number | string;
  message?: string;
}

interface QQReplyPayload {
  err_code?: number;
  message?: string;
}

const accessTokenCache = new Map<string, { token: string; expiresAt: number }>();
const accessTokenRequests = new Map<string, Promise<string>>();

function accessTokenCacheKey(config: QQConfig) {
  return `${config.appId}:${createHash("sha256").update(config.appSecret).digest("hex")}`;
}

async function fetchQQAccessToken(config: QQConfig) {
  const response = await fetch(`${QQ_API_BASE}/app/getAppAccessToken`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      appId: config.appId,
      clientSecret: config.appSecret,
    }),
    signal: AbortSignal.timeout(QQ_API_TIMEOUT_MS),
  });
  const payload = await response.json().catch(() => null) as QQAccessTokenPayload | null;
  if (!response.ok || !payload?.access_token) {
    throw new Error(
      `QQ AccessToken 获取失败：${payload?.code ?? response.status} ${payload?.message ?? ""}`.trim()
    );
  }

  const expiresIn = Number(payload.expires_in);
  const ttlSeconds = Number.isFinite(expiresIn) && expiresIn > 0 ? expiresIn : 7200;
  const cacheSeconds = Math.max(ttlSeconds - 60, 0);
  if (cacheSeconds > 0) {
    accessTokenCache.set(accessTokenCacheKey(config), {
      token: payload.access_token,
      expiresAt: Date.now() + cacheSeconds * 1000,
    });
  }
  return payload.access_token;
}

async function getQQAccessToken(config: QQConfig) {
  const cacheKey = accessTokenCacheKey(config);
  const cached = accessTokenCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.token;

  const pending = accessTokenRequests.get(cacheKey);
  if (pending) return pending;

  const request = fetchQQAccessToken(config).finally(() => {
    accessTokenRequests.delete(cacheKey);
  });
  accessTokenRequests.set(cacheKey, request);
  return request;
}

async function sendQQReply(
  config: QQConfig,
  openId: string,
  msgId: string,
  content: string,
  msgSeq = 1
) {
  let token = await getQQAccessToken(config);
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const response = await fetch(`${QQ_API_BASE}/v2/users/${encodeURIComponent(openId)}/messages`, {
      method: "POST",
      headers: {
        Authorization: `QQBot ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        content,
        msg_type: 0,
        msg_id: msgId,
        msg_seq: msgSeq,
      }),
      signal: AbortSignal.timeout(QQ_API_TIMEOUT_MS),
    });
    const payload = await response.json().catch(() => null) as QQReplyPayload | null;
    const errCode = typeof payload?.err_code === "number" ? payload.err_code : 0;

    if ((errCode === 40011027 || response.status === 401) && attempt === 0) {
      accessTokenCache.delete(accessTokenCacheKey(config));
      token = await getQQAccessToken(config);
      continue;
    }
    if (errCode === 40054005 || errCode === 40034014) return;
    if (!response.ok || errCode !== 0) {
      throw new Error(
        `QQ 回复发送失败：${errCode || response.status} ${payload?.message ?? ""}`.trim()
      );
    }
    return;
  }
}

async function sendQQFeedback(
  config: QQConfig,
  openId: string,
  msgId: string,
  content: string,
  msgSeq = 1
) {
  try {
    await sendQQReply(config, openId, msgId, content, msgSeq);
  } catch (error) {
    console.error("[qq] 回复消息失败", error);
  }
}

const messageSchema = z.object({
  id: z.string().min(1),
  author: z.object({
    user_openid: z.string().min(1),
    bot: z.boolean().optional(),
  }),
  content: z.string().nullish(),
  msg_seq: z.union([z.number(), z.string()]).optional(),
  message_scene: z.object({ ext: z.array(z.string()).nullish() }).nullish(),
  attachments: z.array(z.object({
    content_type: z.string().optional(),
    url: z.string().optional(),
  })).nullish(),
});

export async function getQQConfig(): Promise<QQConfig | null> {
  const configs = await prisma.config.findMany({
    where: { key: { in: ["qq_app_id", "qq_app_secret", "qq_user_openid"] } },
  });
  const values = new Map(configs.map(({ key, value }) => [key, value.trim()]));
  const appId = values.get("qq_app_id");
  const appSecret = values.get("qq_app_secret");
  if (!appId || !appSecret) return null;
  return { appId, appSecret, userOpenId: values.get("qq_user_openid") ?? "" };
}

const MAX_IMAGE_BYTES = 20 * 1024 * 1024;

async function saveQQImage(rawUrl: string) {
  const url = new URL(rawUrl.startsWith("//") ? `https:${rawUrl}` : rawUrl);
  const trustedHost = url.hostname === "multimedia.nt.qq.com.cn" ||
    /\.(qq\.com|qpic\.cn|qlogo\.cn)$/.test(url.hostname);
  if (
    !trustedHost || url.protocol !== "https:" || url.port || url.username || url.password
  ) {
    throw new Error("不支持的 QQ 图片地址");
  }

  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(10000) });
  if (!response.ok || !response.body) {
    throw new Error(`QQ 图片下载失败：${response.status}`);
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_IMAGE_BYTES) {
      await reader.cancel();
      throw new Error("QQ 图片超过 20 MB");
    }
    chunks.push(value);
  }

  const buffer = Buffer.concat(chunks);
  const { format } = await sharp(buffer).metadata();
  if (!["jpeg", "png", "gif", "webp"].includes(format)) {
    throw new Error("不支持的 QQ 图片格式");
  }
  const uploaded = await saveBufferAsUploadFile({
    buffer,
    originalName: `qq-${Date.now()}.${format === "jpeg" ? "jpg" : format}`,
    mimeType: `image/${format}`,
  });
  return uploaded.url;
}

function sourceId(config: QQConfig, index: string) {
  const key = JSON.stringify([config.appId, config.userOpenId, index]);
  return `qq:${createHash("sha256").update(key).digest("hex")}`;
}

export async function publishQQMessageAsMemo(config: QQConfig, data: unknown) {
  const parsed = messageSchema.safeParse(data);
  if (!parsed.success || parsed.data.author.bot) return;

  const message = parsed.data;
  const openId = message.author.user_openid;
  const text = message.content?.replaceAll("\r\n", "\n").trim();
  if (text === "/openid") {
    if (!config.userOpenId) {
      console.info("[qq] 单聊发送者 OpenID:", openId);
    }
    const content = config.userOpenId === openId
      ? `你的 OpenID：${openId}\n已绑定为发布者，可直接发送文字或图片发布动态。`
      : `你的 OpenID：${openId}\n请填写到博客后台「QQ 机器人配置 → 发布者 OpenID」并保存。`;
    await sendQQFeedback(config, openId, message.id, content);
    return;
  }
  if (openId !== config.userOpenId) return;

  const ext = message.message_scene?.ext ?? [];
  const index = ext.find((item) => item.startsWith("msg_idx="))?.slice("msg_idx=".length);
  const parent = ext.find((item) => item.startsWith("ref_msg_idx="))?.slice("ref_msg_idx=".length);
  const sourceMessageId = sourceId(config, index || `id:${message.id}:${message.msg_seq ?? ""}`);
  const parentSourceMessageId = parent ? sourceId(config, parent) : null;
  const existing = await prisma.memoSourceMessage.findUnique({
    where: { sourceMessageId },
    select: { id: true },
  });
  if (existing) return;

  let appended = false;
  let publishedId: number | undefined;
  try {
    const blocks = text ? [text] : [];
    for (const attachment of message.attachments ?? []) {
      if (attachment.url && attachment.content_type?.startsWith("image/")) {
        blocks.push(`![](${await saveQQImage(attachment.url)})`);
      }
    }
    if (!blocks.length) {
      await sendQQFeedback(config, openId, message.id, "没有可发布的内容，目前仅支持文字和图片。");
      return;
    }
    const content = blocks.join("\n\n");

    const target = parentSourceMessageId && await prisma.memoSourceMessage.findUnique({
      where: { sourceMessageId: parentSourceMessageId },
      select: { memoId: true, rootSourceMessageId: true, memo: { select: { isPublished: true } } },
    });
    appended = Boolean(target);
    if (target) {
      if (target.memo.isPublished) publishedId = target.memoId;
      await prisma.$transaction([
        prisma.memoSourceMessage.create({
          data: {
            memoId: target.memoId,
            sourceMessageId,
            parentSourceMessageId,
            rootSourceMessageId: target.rootSourceMessageId ?? parentSourceMessageId,
          },
        }),
        prisma.$executeRaw`
          UPDATE memos SET content = content || ${"\n\n" + content}, updated_at = NOW()
          WHERE id = ${target.memoId}
        `,
      ]);
    } else {
      const memo = await prisma.memo.create({
        select: { id: true },
        data: {
          content,
          isPublished: true,
          source: "qq",
          sourceMessageId,
          sourceMessages: { create: { sourceMessageId, parentSourceMessageId } },
        },
      });
      publishedId = memo.id;
    }
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "P2002") return;
    console.error("[qq] 发布动态失败", error);
    await sendQQFeedback(config, openId, message.id, "发布失败，请稍后重试。", 2);
    throw error;
  }
  revalidateMemos();
  const feedback = appended ? "已追加到动态。" : "已发布到动态。";
  const link = publishedId
    ? await resolveSiteUrl(`/now/${publishedId}`).catch(() => "")
    : "";
  await sendQQFeedback(config, openId, message.id, link ? `${feedback}\n${link}` : feedback);
}
