import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { scheduleCommentModeration } from "@/lib/comment-moderation";
import { commentSelect, getCommentTarget, mapCommentResponse } from "@/lib/comments";
import { findThreadRoot } from "@/lib/comment-pages";
import { commentUpdateSchema } from "@/lib/validation";
import { revalidateCommentTarget } from "@/lib/revalidate";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const commentId = Number(id);

    if (!/^[1-9]\d*$/.test(id) || commentId > 2147483647) {
      return NextResponse.json(
        { detail: "无效的评论ID" },
        { status: 400 }
      );
    }

    const comment = await prisma.comment.findUnique({
      where: {
        id: commentId,
        isApproved: true,
        OR: [{ article: { status: "PUBLISHED" } }, { memo: { isPublished: true } }],
      },
      select: commentSelect,
    });

    if (!comment || (comment.parentId && !await findThreadRoot(getCommentTarget(comment), comment.id))) {
      return NextResponse.json(
        { detail: "评论不存在" },
        { status: 404 }
      );
    }

    const replies = await prisma.comment.findMany({
      where: {
        parentId: commentId,
        isApproved: true,
      },
      select: commentSelect,
    });

    const response = mapCommentResponse(comment);
    response.replies = replies.map(mapCommentResponse);

    return NextResponse.json(response);
  } catch (error) {
    console.error("Get comment error:", error);
    return NextResponse.json(
      { detail: "服务器内部错误" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const commentId = Number(id);

    if (!/^[1-9]\d*$/.test(id) || commentId > 2147483647) {
      return NextResponse.json(
        { detail: "无效的评论ID" },
        { status: 400 }
      );
    }

    const currentUser = await getCurrentUser(request);
    if (!currentUser) {
      return NextResponse.json(
        { detail: "无法验证凭据" },
        { status: 401, headers: { "WWW-Authenticate": "Bearer" } }
      );
    }

    const comment = await prisma.comment.findUnique({
      where: { id: commentId },
      select: commentSelect,
    });

    if (!comment) {
      return NextResponse.json(
        { detail: "评论不存在" },
        { status: 404 }
      );
    }

    if (!comment.author || comment.author.id !== currentUser.id) {
      return NextResponse.json(
        { detail: "无权限修改此评论" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const result = commentUpdateSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json(
        { detail: result.error.issues[0].message },
        { status: 400 }
      );
    }

    const { content } = result.data;
    if (content === undefined || content === comment.content) {
      return NextResponse.json(mapCommentResponse(comment));
    }

    const updatedComment = await prisma.comment.update({
      where: { id: commentId },
      data: { content },
      select: commentSelect,
    });

    revalidateCommentTarget({
      articleId: updatedComment.articleId,
      memoId: updatedComment.memoId,
    });
    scheduleCommentModeration(updatedComment);

    return NextResponse.json(mapCommentResponse(updatedComment));
  } catch (error) {
    console.error("Update comment error:", error);
    return NextResponse.json(
      { detail: "服务器内部错误" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const commentId = Number(id);

    if (!/^[1-9]\d*$/.test(id) || commentId > 2147483647) {
      return NextResponse.json(
        { detail: "无效的评论ID" },
        { status: 400 }
      );
    }

    const currentUser = await getCurrentUser(request);
    if (!currentUser) {
      return NextResponse.json(
        { detail: "无法验证凭据" },
        { status: 401, headers: { "WWW-Authenticate": "Bearer" } }
      );
    }

    const comment = await prisma.comment.findUnique({
      where: { id: commentId },
    });

    if (!comment) {
      return NextResponse.json(
        { detail: "评论不存在" },
        { status: 404 }
      );
    }

    if (!comment.authorId || comment.authorId !== currentUser.id) {
      return NextResponse.json(
        { detail: "无权限删除此评论" },
        { status: 403 }
      );
    }

    await prisma.comment.delete({
      where: { id: commentId },
    });

    revalidateCommentTarget({
      articleId: comment.articleId,
      memoId: comment.memoId,
    });

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Delete comment error:", error);
    return NextResponse.json(
      { detail: "服务器内部错误" },
      { status: 500 }
    );
  }
}
