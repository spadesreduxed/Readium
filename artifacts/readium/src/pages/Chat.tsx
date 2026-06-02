import React, { useState, useRef, useEffect } from "react";
import { useListMessages, useCreateMessage, getListMessagesQueryKey } from "@workspace/api-client-react";
import { Layout } from "../components/Layout";
import { useQueryClient } from "@tanstack/react-query";

export default function Chat() {
  const [content, setContent] = useState("");
  const queryClient = useQueryClient();
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: messages, isLoading } = useListMessages({
    query: {
      refetchInterval: 5000,
    }
  });

  const createMessage = useCreateMessage();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    createMessage.mutate(
      { data: { content } },
      {
        onSuccess: () => {
          setContent("");
          queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey() });
        }
      }
    );
  };

  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  return (
    <Layout>
      <div className="flex flex-col h-[75vh] border-2 border-black">
        <div className="bg-black text-white p-3 font-bold uppercase tracking-wider text-center">
          Global Bulletin Board
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {isLoading ? (
            <p className="text-center italic">Loading messages...</p>
          ) : messages?.length === 0 ? (
            <p className="text-center italic">No messages yet. Be the first.</p>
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
              placeholder="Type your message here..."
              className="flex-1 border-2 border-black p-3 outline-none focus:ring-2 focus:ring-black rounded-none bg-white text-black"
              disabled={createMessage.isPending}
            />
            <button 
              type="submit"
              disabled={createMessage.isPending || !content.trim()}
              className="px-6 py-3 bg-black text-white font-bold uppercase border-2 border-black hover:bg-white hover:text-black disabled:opacity-50 transition-colors rounded-none"
            >
              {createMessage.isPending ? "Sending..." : "Send"}
            </button>
          </form>
        </div>
      </div>
    </Layout>
  );
}
