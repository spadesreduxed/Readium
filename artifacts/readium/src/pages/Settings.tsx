import React, { useState, useEffect } from "react";
import { useUser } from "../lib/UserContext";
import { useUpdateMe, getGetMeQueryKey } from "@workspace/api-client-react";
import { Layout } from "../components/Layout";
import { useQueryClient } from "@tanstack/react-query";

export default function Settings() {
  const { user } = useUser();
  const [displayName, setDisplayName] = useState("");
  const updateMe = useUpdateMe();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName);
    }
  }, [user]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || displayName === user?.displayName) return;

    updateMe.mutate(
      { data: { displayName } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
          setMessage("Display name updated successfully.");
          setTimeout(() => setMessage(""), 3000);
        },
        onError: () => {
          setMessage("Failed to update display name.");
        }
      }
    );
  };

  return (
    <Layout>
      <div className="max-w-xl border-2 border-black p-6">
        <h2 className="text-2xl font-bold uppercase mb-6 border-b-2 border-black pb-2">Settings</h2>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="displayName" className="block text-lg font-bold mb-2 uppercase">
              Display Name
            </label>
            <input
              id="displayName"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full border-2 border-black p-3 outline-none focus:ring-2 focus:ring-black rounded-none bg-white text-black"
              maxLength={32}
            />
          </div>

          <button 
            type="submit"
            disabled={updateMe.isPending || !displayName.trim() || displayName === user?.displayName}
            className="w-full px-6 py-4 bg-black text-white font-bold uppercase border-2 border-black hover:bg-white hover:text-black disabled:opacity-50 transition-colors rounded-none"
          >
            {updateMe.isPending ? "Saving..." : "Save Changes"}
          </button>

          {message && (
            <div className="p-3 border-l-4 border-black bg-gray-50 text-black font-bold">
              {message}
            </div>
          )}
        </form>

        <div className="mt-8 pt-6 border-t border-black">
          <h3 className="font-bold uppercase mb-2">Account Info</h3>
          <p className="opacity-80">User ID: {user?.id}</p>
          <p className="opacity-80">Session ID: {user?.sessionId.substring(0, 8)}...</p>
          <p className="opacity-80">Created: {user ? new Date(user.createdAt).toLocaleDateString() : ""}</p>
        </div>
      </div>
    </Layout>
  );
}
