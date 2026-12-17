import { createHash } from "node:crypto";
import sharp from "sharp";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { revalidateMemos } from "@/lib/revalidate";
import { saveBufferAsUploadFile } from "@/lib/upload-file";

interface QQConfig {
  appId: string;
  appSecret: string;
  userOpenId: string;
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
  const text = message.content?.replaceAll("\r\n", "\n").trim();
  if (text === "/openid") {
    if (!config.userOpenId) {
      console.info("[qq] 单聊发送者 OpenID:", message.author.user_openid);
    }
    return;
  }
  if (message.author.user_openid !== config.userOpenId) return;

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

  const blocks = text ? [text] : [];
  for (const attachment of message.attachments ?? []) {
    if (attachment.url && attachment.content_type?.startsWith("image/")) {
      blocks.push(`![](${await saveQQImage(attachment.url)})`);
    }
  }
  if (!blocks.length) return;
  const content = blocks.join("\n\n");

  const target = parentSourceMessageId && await prisma.memoSourceMessage.findUnique({
    where: { sourceMessageId: parentSourceMessageId },
    select: { memoId: true, rootSourceMessageId: true },
  });
  try {
    if (target) {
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
      await prisma.memo.create({
        data: {
          content,
          isPublished: true,
          source: "qq",
          sourceMessageId,
          sourceMessages: { create: { sourceMessageId, parentSourceMessageId } },
        },
      });
    }
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "P2002") return;
    throw error;
  }
  revalidateMemos();
}
