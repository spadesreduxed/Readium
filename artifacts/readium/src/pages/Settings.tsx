import { useState, useEffect } from "react";
import { useUser, roleBadge, type UserRole } from "../lib/UserContext";
import { useUpdateMe, useLogout, getGetMeQueryKey } from "@workspace/api-client-react";
import { Layout } from "../components/Layout";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";

export default function Settings() {
  const { user, setUser } = useUser();
  const [displayName, setDisplayName] = useState("");
  const updateMe = useUpdateMe();
  const logout = useLogout();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (user) setDisplayName(user.displayName);
  }, [user]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || displayName === user?.displayName) return;

    updateMe.mutate(
      { data: { displayName } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
          setMessage("Display name updated.");
          setTimeout(() => setMessage(""), 3000);
        },
        onError: () => setMessage("Error: Failed to update display name."),
      }
    );
  };

  const handleLogout = () => {
    logout.mutate({}, {
      onSuccess: () => {
        setUser(null);
        queryClient.clear();
        setLocation("/auth");
      },
    });
  };

  const badge = user?.role ? roleBadge(user.role as UserRole) : null;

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
              data-testid="input-display-name"
              className="w-full border-2 border-black p-3 outline-none focus:ring-2 focus:ring-black rounded-none bg-white text-black"
              maxLength={32}
            />
          </div>

          <button
            type="submit"
            disabled={updateMe.isPending || !displayName.trim() || displayName === user?.displayName}
            data-testid="button-save-display-name"
            className="w-full px-6 py-4 bg-black text-white font-bold uppercase border-2 border-black hover:bg-white hover:text-black disabled:opacity-50 rounded-none"
          >
            {updateMe.isPending ? "SAVING..." : "SAVE CHANGES"}
          </button>

          {message && (
            <p className="font-bold">{message}</p>
          )}
        </form>

        <div className="mt-8 pt-6 border-t-2 border-black">
          <h3 className="font-bold uppercase mb-4">Account</h3>
          {user?.username && (
            <p className="mb-1">Username: @{user.username}</p>
          )}
          <p className="mb-1">Display Name: {user?.displayName}</p>
          <div className="mb-1 flex items-center gap-2">
            <span>Role:</span>
            <span className="font-bold">{user?.role?.toUpperCase()}</span>
            {badge && (
              <span className="text-xs font-bold px-1.5 py-0.5 bg-black text-white">{badge}</span>
            )}
          </div>
          <p className="mb-4">Member since: {user ? new Date(user.createdAt).toLocaleDateString() : ""}</p>

          <button
            onClick={handleLogout}
            disabled={logout.isPending}
            data-testid="button-sign-out"
            className="px-6 py-3 bg-white text-black font-bold uppercase border-2 border-black hover:bg-black hover:text-white disabled:opacity-50 rounded-none"
          >
            {logout.isPending ? "SIGNING OUT..." : "SIGN OUT"}
          </button>
        </div>
      </div>
    </Layout>
  );
}
