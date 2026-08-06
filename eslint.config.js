import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import type { UIMessage } from "ai";

import { ChatWindow } from "@/components/chat-window";
import { Spinner } from "@/components/ui/spinner";
import { getThread } from "@/lib/workspace.functions";

export const Route = createFileRoute("/_authenticated/assistant/$threadId")({
  component: ThreadPage,
});

function ThreadPage() {
  const { threadId } = Route.useParams();
  const getThreadFn = useServerFn(getThread);

  const thread = useQuery({
    queryKey: ["thread", threadId],
    queryFn: () => getThreadFn({ data: { id: threadId } }),
    staleTime: Infinity,
  });

  if (thread.isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (!thread.data) {
    return (
      <div className="flex h-full items-center justify-center px-6 text-center">
        <p className="text-sm text-muted-foreground">This conversation no longer exists.</p>
      </div>
    );
  }

  return (
    <ChatWindow
      key={threadId}
      threadId={threadId}
      initialMessages={thread.data.messages as unknown as UIMessage[]}
    />
  );
}
