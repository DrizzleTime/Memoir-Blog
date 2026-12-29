"use client";

import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from "react";
import { Form, Modal, Typography, type FormInstance } from "antd";
import { z } from "zod";
import type { ArticleFormValues } from "./types";

// Local recovery never stores a publishing action or changes the server status.
const draftSchema = z.object({
  savedAt: z.number(),
  title: z.string(),
  summary: z.string(),
  cover_image: z.string(),
  category_id: z.number().int().nullable(),
  content: z.string(),
});

type Draft = z.infer<typeof draftSchema>;
export interface DraftHandle {
  markSaved: () => void;
}

interface Props {
  storageKey: string;
  form: FormInstance<ArticleFormValues>;
  content: string;
  onRestore: (value: string) => void;
  ref: Ref<DraftHandle>;
}

function snapshot(form: FormInstance<ArticleFormValues>, content: string) {
  const values = form.getFieldsValue(true);
  return {
    title: values.title ?? "",
    summary: values.summary ?? "",
    cover_image: values.cover_image ?? "",
    category_id: values.category_id ?? null,
    content,
  };
}

function sameDraft(a: Omit<Draft, "savedAt">, b: Omit<Draft, "savedAt">) {
  return a.title === b.title && a.summary === b.summary && a.cover_image === b.cover_image &&
    a.category_id === b.category_id && a.content === b.content;
}

export default function LocalDraft({ storageKey, form, content, onRestore, ref }: Props) {
  const fields = Form.useWatch([], { form, preserve: true });
  const [original] = useState(() => snapshot(form, content));
  const initial = useRef(original);
  const latestContent = useRef(content);
  const stored = useRef<Draft | null>(null);
  const recovering = useRef(false);
  const [pending, setPending] = useState<Draft | null>(null);
  const [status, setStatus] = useState("");

  const clear = useCallback(() => {
    try {
      localStorage.removeItem(storageKey);
      stored.current = null;
      setStatus("");
    } catch {
      setStatus("无法清除本地草稿");
    }
  }, [storageKey]);

  const flush = useCallback(() => {
    if (recovering.current) return true;
    const current = snapshot(form, latestContent.current);
    if (sameDraft(initial.current, current)) {
      if (stored.current) clear();
      return true;
    }
    if (stored.current && sameDraft(current, stored.current)) return true;
    try {
      const draft = { ...current, savedAt: Date.now() };
      localStorage.setItem(storageKey, JSON.stringify(draft));
      stored.current = draft;
      setStatus(`本地已保存 ${new Date(draft.savedAt).toLocaleTimeString("zh-CN")}`);
      return true;
    } catch {
      setStatus("本地保存失败，请手动保存");
      return false;
    }
  }, [storageKey, clear, form]);

  useImperativeHandle(ref, () => ({
    markSaved() {
      initial.current = snapshot(form, latestContent.current);
      clear();
    },
  }), [clear, form]);

  useEffect(() => {
    let mounted = true;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const result = draftSchema.safeParse(JSON.parse(raw));
        if (result.success && !sameDraft(initial.current, result.data)) {
          recovering.current = true;
          stored.current = result.data;
          queueMicrotask(() => { if (mounted) setPending(result.data); });
        } else {
          localStorage.removeItem(storageKey);
        }
      }
    } catch {
      queueMicrotask(() => { if (mounted) setStatus("本地草稿读取失败"); });
    }

    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        flush();
      }
    };
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!flush()) {
        event.preventDefault();
        event.returnValue = true;
      }
    };
    const onVisibilityChange = () => { if (document.hidden) flush(); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      mounted = false;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      flush();
    };
  }, [flush, storageKey]);

  useLayoutEffect(() => {
    latestContent.current = content;
    const timer = window.setTimeout(flush, 2000);
    return () => window.clearTimeout(timer);
  }, [form, fields, content, flush]);

  return (
    <>
      <Typography.Text type="secondary" style={{ fontSize: 12 }} aria-live="polite">
        {status}
      </Typography.Text>
      <Modal
        open={!!pending}
        title="发现本地草稿"
        okText="恢复到编辑器"
        cancelText="放弃本地草稿"
        closable={false}
        keyboard={false}
        mask={{ closable: false }}
        onOk={() => {
          if (!pending) return;
          const { savedAt, content: recovered, ...values } = pending;
          form.setFieldsValue(values);
          onRestore(recovered);
          latestContent.current = recovered;
          recovering.current = false;
          setStatus(`已恢复 ${new Date(savedAt).toLocaleTimeString("zh-CN")} 的草稿`);
          setPending(null);
        }}
        onCancel={() => {
          recovering.current = false;
          setPending(null);
          clear();
        }}
      >
        <p>{pending?.title || "未命名文章"} · {pending && new Date(pending.savedAt).toLocaleString("zh-CN")}</p>
        <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", margin: "12px 0" }}>{pending?.content.slice(0, 150)}</p>
        恢复只会替换编辑器中的内容。手动保存或发布后才会更新服务器。
      </Modal>
    </>
  );
}
