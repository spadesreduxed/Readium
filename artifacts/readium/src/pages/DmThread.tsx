import React, { useState, useEffect, useRef } from "react";
import { useRoute, Link } from "wouter";
import { 
  useGetDirectMessages, 
  useSendDirectMessage,
  useListConversations,
  getGetDirectMessagesQueryKey,
  getListConversationsQueryKey
} from "@workspace/api-client-react";
import { Layout } from "../components/Layout";
import { useQueryClient } from "@tanstack/react-query";

export default function DmThread() {
  const [, params] = useRoute("/dms/:id");
  const conversationId = params?.id ? parseInt(params.id, 10) : 0;
  
  const [content, setContent] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const { data: conversations } = useListConversations();
  const conversation = conversations?.find(c => c.id === conversationId);

  const { data: messages, isLoading } = useGetDirectMessages(conversationId, {
    query: {
      enabled: !!conversationId,
      refetchInterval: 5000
    }
  });

  const sendMessage = useSendDirectMessage();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !conversationId) return;

    sendMessage.mutate(
      { pathParams: { conversationId }, data: { content } },
      {
        onSuccess: () => {
          setContent("");
          queryClient.invalidateQueries({ queryKey: getGetDirectMessagesQueryKey(conversationId) });
          queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
        }
      }
    );
  };

  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  if (!conversationId) return <Layout><p>Invalid conversation</p></Layout>;

  return (
    <Layout>
      <div className="mb-4">
        <Link href="/dms" className="inline-block border-b-2 border-black hover:bg-black hover:text-white uppercase font-bold">&larr; Back to DMs</Link>
      </div>

      <div className="flex flex-col h-[70vh] border-2 border-black">
        <div className="bg-black text-white p-3 font-bold uppercase tracking-wider text-center">
          {conversation ? `Chatting with ${conversation.otherUser.displayName}` : `Conversation #${conversationId}`}
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {isLoading ? (
            <p className="text-center italic">Loading thread...</p>
          ) : messages?.length === 0 ? (
            <p className="text-center italic">No messages yet. Send a message to start.</p>
          ) : (
            <div className="space-y-6">
              {[...(messages || [])].reverse().map((msg) => (
                <div key={msg.id} className="border-b border-black pb-4">
                  <div className="flex justify-between items-baseline mb-2">
                    <span className="font-bold text-lg">{msg.displayName}</span>
                    <span className="text-xs opacity-75">{new Date(msg.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <div className="p-4 border-t-2 border-black bg-white">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Type your message..."
              className="flex-1 border-2 border-black p-3 outline-none focus:ring-2 focus:ring-black rounded-none bg-white text-black"
              disabled={sendMessage.isPending}
            />
            <button 
              type="submit"
              disabled={sendMessage.isPending || !content.trim()}
              className="px-6 py-3 bg-black text-white font-bold uppercase border-2 border-black hover:bg-white hover:text-black disabled:opacity-50 transition-colors rounded-none"
            >
              {sendMessage.isPending ? "..." : "Send"}
            </button>
          </form>
        </div>
      </div>
    </Layout>
  );
}
