import { createPrivateKey, createPublicKey, sign, verify } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getQQConfig, publishQQMessageAsMemo } from "@/lib/qq";

const payloadSchema = z.object({
  op: z.number().int(),
  t: z.string().optional(),
  d: z.unknown(),
});

const challengeSchema = z.object({
  event_ts: z.string().regex(/^\d+$/),
  plain_token: z.string().regex(/^[A-Za-z0-9_+/=-]{1,256}$/),
});

function getSigningKey(secret: string) {
  const ed25519Pkcs8Prefix = Buffer.from("302e020100300506032b657004220420", "hex");
  const seed = Buffer.alloc(32, secret);
  return createPrivateKey({
    key: Buffer.concat([ed25519Pkcs8Prefix, seed]),
    format: "der",
    type: "pkcs8",
  });
}

export async function POST(request: Request) {
  try {
    const config = await getQQConfig();
    if (!config) {
      return NextResponse.json({ error: "QQ 机器人未配置" }, { status: 503 });
    }
    if (request.headers.get("X-Bot-Appid") !== config.appId) {
      return NextResponse.json({ error: "AppID 不匹配" }, { status: 401 });
    }

    const body = Buffer.from(await request.arrayBuffer());
    const payload = payloadSchema.safeParse(JSON.parse(body.toString("utf8")));
    if (!payload.success) {
      return NextResponse.json({ error: "回调格式错误" }, { status: 400 });
    }

    const key = getSigningKey(config.appSecret);
    const { op, t: eventType, d: data } = payload.data;
    if (op === 13) {
      const challenge = challengeSchema.safeParse(data);
      if (!challenge.success) {
        return NextResponse.json({ error: "回调验证参数错误" }, { status: 400 });
      }
      const { event_ts, plain_token } = challenge.data;
      const signature = sign(null, Buffer.from(event_ts + plain_token), key);
      return NextResponse.json({ plain_token, signature: signature.toString("hex") });
    }

    const timestamp = request.headers.get("X-Signature-Timestamp") ?? "";
    const signature = request.headers.get("X-Signature-Ed25519") ?? "";
    if (
      !/^\d+$/.test(timestamp) ||
      Math.abs(Date.now() / 1000 - Number(timestamp)) > 300 ||
      !/^[a-f0-9]{128}$/i.test(signature) ||
      !verify(null, Buffer.concat([Buffer.from(timestamp), body]), createPublicKey(key), Buffer.from(signature, "hex"))
    ) {
      return NextResponse.json({ error: "QQ 回调验签失败" }, { status: 401 });
    }

    if (op === 0 && eventType === "C2C_MESSAGE_CREATE") {
      await publishQQMessageAsMemo(config, data);
    }
    return NextResponse.json({ op: 12, d: 0 });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "无效的 JSON" }, { status: 400 });
    }
    console.error("[qq] 处理回调失败", error);
    return NextResponse.json({ op: 12, d: 1 }, { status: 500 });
  }
}
