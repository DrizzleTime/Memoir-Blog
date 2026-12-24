"use client";

import type { FormInstance } from "antd";
import { Button, Card, Form, Input, Space, Typography } from "antd";
import { RobotOutlined, SaveOutlined } from "@ant-design/icons";
import type { QQConfigFormValues } from "@/components/admin/settings/types";

interface QQConfigCardProps {
  form: FormInstance<QQConfigFormValues>;
  siteUrl: string;
  saving: boolean;
  onSubmit: (values: QQConfigFormValues) => void | Promise<void>;
}

export function QQConfigCard({ form, siteUrl, saving, onSubmit }: QQConfigCardProps) {
  return (
    <Card
      title={(
        <Space>
          <RobotOutlined />
          <span>QQ 机器人配置</span>
        </Space>
      )}
      style={{ marginBottom: 24 }}
    >
      <Typography.Paragraph>
        保存凭证后，在 QQ 开放平台订阅单聊消息（C2C_MESSAGE_CREATE），使用以下公网 HTTPS 回调地址：
        <br />
        <Typography.Text code copyable>
          {`${siteUrl.replace(/\/+$/, "")}/api/integrations/qq/events`}
        </Typography.Text>
      </Typography.Paragraph>
      <Form
        form={form}
        layout="vertical"
        onFinish={onSubmit}
      >
        <Form.Item
          name="qq_app_id"
          label="AppID"
          rules={[{ required: true, pattern: /^\d+$/, message: "请输入数字格式的 AppID" }]}
        >
          <Input placeholder="请输入 QQ 机器人 AppID" />
        </Form.Item>

        <Form.Item
          name="qq_app_secret"
          label="AppSecret"
          rules={[{ required: true, whitespace: true, message: "请输入 AppSecret" }]}
        >
          <Input.Password placeholder="请输入 QQ 机器人 AppSecret" />
        </Form.Item>

        <Form.Item
          name="qq_user_openid"
          label="发布者 OpenID"
          extra="留空时暂停发布。首次配置可先留空，订阅后私聊机器人发送 /openid，机器人会回复你的 OpenID（同时写入服务端日志）。绑定后，该账号发送的文字和图片会自动公开发布，机器人会回复发布结果。"
        >
          <Input allowClear placeholder="请输入 user_openid，不是 QQ 号" />
        </Form.Item>

        <Form.Item style={{ marginBottom: 0 }}>
          <Button
            type="primary"
            htmlType="submit"
            loading={saving}
            icon={<SaveOutlined />}
          >
            保存 QQ 机器人配置
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
}
