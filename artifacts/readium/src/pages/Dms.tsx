import React, { useState } from "react";
import { Link, useLocation } from "wouter";
import { 
  useListConversations, 
  useListUsers, 
  useCreateConversation,
  getListConversationsQueryKey 
} from "@workspace/api-client-react";
import { Layout } from "../components/Layout";
import { useQueryClient } from "@tanstack/react-query";
import { useUser } from "../lib/UserContext";

export default function Dms() {
  const [isNewDmOpen, setIsNewDmOpen] = useState(false);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { user } = useUser();

  const { data: conversations, isLoading: isConvosLoading } = useListConversations({
    query: {
      refetchInterval: 5000
    }
  });

  const { data: users, isLoading: isUsersLoading } = useListUsers({
    query: {
      enabled: isNewDmOpen
    }
  });

  const createConvo = useCreateConversation();

  const startConversation = (userId: number) => {
    createConvo.mutate(
      { data: { userId } },
      {
        onSuccess: (convo) => {
          queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
          setLocation(`/dms/${convo.id}`);
        }
      }
    );
  };

  return (
    <Layout>
      <div className="mb-6 flex justify-between items-center border-b-2 border-black pb-4">
        <h2 className="text-2xl font-bold uppercase">Direct Messages</h2>
        <button 
          onClick={() => setIsNewDmOpen(!isNewDmOpen)}
          className="px-4 py-2 border-2 border-black bg-white text-black font-bold uppercase hover:bg-black hover:text-white transition-colors"
        >
          {isNewDmOpen ? "Cancel" : "New Message"}
        </button>
      </div>

      {isNewDmOpen && (
        <div className="mb-8 border-2 border-black p-4 bg-white">
          <h3 className="text-lg font-bold mb-4 uppercase">Select a User</h3>
          {isUsersLoading ? (
            <p>Loading users...</p>
          ) : (
            <div className="max-h-60 overflow-y-auto space-y-2">
              {users?.filter(u => u.id !== user?.id).map((u) => (
                <button
                  key={u.id}
                  onClick={() => startConversation(u.id)}
                  disabled={createConvo.isPending}
                  className="w-full text-left p-3 border border-black hover:bg-black hover:text-white transition-colors flex justify-between items-center"
                >
                  <span className="font-bold">{u.displayName}</span>
                  <span className="text-sm opacity-70">Start Chat &rarr;</span>
                </button>
              ))}
              {users?.filter(u => u.id !== user?.id).length === 0 && (
                <p>No other users found.</p>
              )}
            </div>
          )}
        </div>
      )}

      <div>
        {isConvosLoading ? (
          <p>Loading conversations...</p>
        ) : conversations?.length === 0 ? (
          <p className="text-lg italic p-8 border-2 border-black text-center">No active conversations. Start one above.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {conversations?.map((convo) => (
              <Link 
                key={convo.id} 
                href={`/dms/${convo.id}`}
                className="block border-2 border-black p-4 hover:bg-black hover:text-white transition-colors group"
              >
                <div className="flex justify-between items-baseline mb-2">
                  <h3 className="text-xl font-bold uppercase">{convo.otherUser.displayName}</h3>
                  <span className="text-sm opacity-75">
                    {convo.lastMessageAt ? new Date(convo.lastMessageAt).toLocaleDateString() : ""}
                  </span>
                </div>
                <p className="truncate opacity-80 group-hover:opacity-100">
                  {convo.lastMessage || <span className="italic">No messages yet</span>}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
