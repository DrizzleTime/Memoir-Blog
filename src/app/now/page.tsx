import type { Metadata } from "next";
import { Container } from "@/components/ui";
import { NowMemoList } from "@/components/NowMemoList";
import { getPublicNowPageData } from "@/lib/public-content";

export const revalidate = 300;

const NOW_PAGE_SIZE = 10;

export const metadata: Metadata = {
  title: "Now",
  description: "最近的动态和想法",
  alternates: {
    canonical: "/now",
  },
};

export default async function NowPage() {
  const { memos, hasMore } = await getPublicNowPageData(1, NOW_PAGE_SIZE);

  return (
    <Container className="max-w-3xl">
      <NowMemoList
        initialMemos={memos}
        initialHasMore={hasMore}
        pageSize={NOW_PAGE_SIZE}
      />
    </Container>
  );
}
