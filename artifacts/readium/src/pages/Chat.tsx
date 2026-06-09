import { useState, useRef, useEffect } from "react";
import {
  useListMessages,
  useCreateMessage,
  useDeleteMessage,
  useSearchImages,
  getListMessagesQueryKey,
} from "@workspace/api-client-react";
import { Layout } from "../components/Layout";
import { useQueryClient } from "@tanstack/react-query";
import { useUser, hasRole, roleBadge, type UserRole } from "../lib/UserContext";

function ImagePickerModal({
  onSelect,
  onClose,
}: {
  onSelect: (url: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const { data, isFetching, isError } = useSearchImages(
    { q: submitted },
    { query: { enabled: !!submitted } }
  );

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) setSubmitted(query.trim());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white border-2 border-black w-full max-w-2xl mx-4 flex flex-col" style={{ maxHeight: "80vh" }}>
        <div className="flex items-center justify-between px-4 py-3 border-b-2 border-black">
          <span className="font-bold uppercase tracking-wide">Image Search</span>
          <button onClick={onClose} className="font-bold text-xl leading-none hover:opacity-50">✕</button>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2 p-3 border-b-2 border-black">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search images..."
            className="flex-1 border-2 border-black p-2 rounded-none outline-none bg-white text-black"
          />
          <button
            type="submit"
            disabled={!query.trim() || isFetching}
            className="px-4 py-2 bg-black text-white font-bold border-2 border-black hover:bg-white hover:text-black disabled:opacity-40 rounded-none"
          >
            {isFetching ? "..." : "Search"}
          </button>
        </form>

        <div className="flex-1 overflow-y-auto p-3">
          {!submitted && (
            <p className="text-center py-8 opacity-50">Type a query and press Search</p>
          )}
          {isError && (
            <p className="text-center py-8 font-bold">
              Image search not available. Set BRAVE_API_KEY to enable it.
            </p>
          )}
          {data?.results && data.results.length === 0 && (
            <p className="text-center py-8 opacity-50">No results found.</p>
          )}
          {data?.results && data.results.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {data.results.map((img, i) => (
                <button
                  key={i}
                  onClick={() => { onSelect(img.url); onClose(); }}
                  className="border-2 border-black hover:border-4 overflow-hidden aspect-square flex items-center justify-center bg-black"
                  title={img.title}
                >
                  <img
                    src={img.thumbnailUrl || img.url}
                    alt={img.title}
                    className="w-full h-full object-cover"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="px-4 py-2 border-t-2 border-black text-xs opacity-50">
          Click an image to send it in chat
        </div>
      </div>
    </div>
  );
}

export default function Chat() {
  const [content, setContent] = useState("");
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [muteError, setMuteError] = useState("");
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
          setMuteError("");
          queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey() });
        },
        onError: (err: unknown) => {
          const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "";
          if (msg.includes("muted")) setMuteError(msg);
        },
      }
    );
  };

  const handleSendImage = (imageUrl: string) => {
    createMessage.mutate(
      { data: { content: "", imageUrl } },
      {
        onSuccess: () => {
          setMuteError("");
          queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey() });
        },
        onError: (err: unknown) => {
          const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "";
          if (msg.includes("muted")) setMuteError(msg);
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
      {showImagePicker && (
        <ImagePickerModal
          onSelect={handleSendImage}
          onClose={() => setShowImagePicker(false)}
        />
      )}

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

                    {msg.imageUrl ? (
                      <div>
                        {msg.content && (
                          <p className="leading-relaxed whitespace-pre-wrap mb-2">{msg.content}</p>
                        )}
                        <img
                          src={msg.imageUrl}
                          alt="image"
                          className="max-w-xs max-h-64 border-2 border-black object-contain bg-black"
                          onError={(e) => {
                            (e.target as HTMLImageElement).parentElement!.innerHTML =
                              '<span class="text-xs opacity-50">[image failed to load]</span>';
                          }}
                        />
                      </div>
                    ) : (
                      <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                    )}
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <div className="p-3 border-t-2 border-black space-y-2">
          {muteError && (
            <p className="text-sm font-bold">{muteError}</p>
          )}
          <form onSubmit={handleSubmit} className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowImagePicker(true)}
              title="Send an image"
              className="px-3 py-2 border-2 border-black font-bold hover:bg-black hover:text-white rounded-none shrink-0"
            >
              IMG
            </button>
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write a message..."
              className="flex-1 border-2 border-black p-2 outline-none rounded-none bg-white text-black"
              disabled={createMessage.isPending}
            />
            <button
              type="submit"
              disabled={createMessage.isPending || !content.trim()}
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
