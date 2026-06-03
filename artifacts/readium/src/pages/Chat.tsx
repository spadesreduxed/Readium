import { useState, useRef, useEffect } from "react";
import { useListMessages, useCreateMessage, useDeleteMessage, getListMessagesQueryKey } from "@workspace/api-client-react";
import { Layout } from "../components/Layout";
import { useQueryClient } from "@tanstack/react-query";
import { useUser, hasRole, roleBadge, type UserRole } from "../lib/UserContext";

export default function Chat() {
  const [content, setContent] = useState("");
  const queryClient = useQueryClient();
  const bottomRef = useRef<HTMLDivElement>(null);
  const { user } = useUser();

  const { data: messages, isLoading } = useListMessages({
    query: { refetchInterval: 5000 },
  });

  const createMessage = useCreateMessage();
  const deleteMessage = useDeleteMessage();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    createMessage.mutate(
      { data: { content } },
      {
        onSuccess: () => {
          setContent("");
          queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey() });
        },
      }
    );
  };

  const handleDelete = (messageId: number) => {
    deleteMessage.mutate(
      { messageId },
      {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey() }),
      }
    );
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const canModerate = hasRole(user, "moderator");

  return (
    <Layout>
      <div className="flex flex-col border-2 border-black" style={{ height: "calc(100vh - 140px)", minHeight: "400px" }}>
        <div className="bg-black text-white p-3 font-bold uppercase tracking-wider text-center border-b-2 border-black">
          Global Chat
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {isLoading ? (
            <p className="text-center">Loading...</p>
          ) : !messages?.length ? (
            <p className="text-center">No messages yet. Be the first.</p>
          ) : (
            <div className="space-y-4">
              {messages.map((msg) => {
                const isOwn = msg.userId === user?.id;
                const msgRole = msg.role as UserRole | undefined;
                const badge = msgRole ? roleBadge(msgRole) : null;

                return (
                  <div
                    key={msg.id}
                    className={`border-b border-black pb-3 group ${isOwn ? "border-l-4 border-l-black pl-3" : ""}`}
                  >
                    <div className="flex justify-between items-baseline mb-1 gap-2">
                      <div className="flex items-baseline gap-2 min-w-0">
                        <span className="font-bold truncate">{isOwn ? "You" : msg.displayName}</span>
                        {badge && (
                          <span className="text-xs font-bold px-1 py-0.5 bg-black text-white shrink-0">
                            {badge}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs opacity-50">
                          {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                        {canModerate && (
                          <button
                            onClick={() => handleDelete(msg.id)}
                            disabled={deleteMessage.isPending}
                            className="text-xs px-1.5 py-0.5 border border-black opacity-0 group-hover:opacity-100 hover:bg-black hover:text-white font-bold"
                            title="Delete message"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <div className="p-3 border-t-2 border-black">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write a message..."
              data-testid="input-message"
              className="flex-1 border-2 border-black p-2 outline-none rounded-none bg-white text-black"
              disabled={createMessage.isPending}
            />
            <button
              type="submit"
              disabled={createMessage.isPending || !content.trim()}
              data-testid="button-send"
              className="px-5 py-2 bg-black text-white font-bold uppercase border-2 border-black hover:bg-white hover:text-black disabled:opacity-40 rounded-none"
            >
              {createMessage.isPending ? "..." : "Send"}
            </button>
          </form>
        </div>
      </div>
    </Layout>
  );
}
