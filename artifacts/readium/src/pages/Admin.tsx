import { useState } from "react";
import { useAdminListUsers, useSetUserRole, useBanUser } from "@workspace/api-client-react";
import { Layout } from "../components/Layout";
import { useUser, hasRole, roleBadge, type UserRole } from "../lib/UserContext";
import { useQueryClient } from "@tanstack/react-query";
import { getAdminListUsersQueryKey } from "@workspace/api-client-react";
import { Redirect } from "wouter";

export default function Admin() {
  const { user } = useUser();
  const queryClient = useQueryClient();
  const { data: users, isLoading } = useAdminListUsers();
  const setRoleMutation = useSetUserRole();
  const banMutation = useBanUser();
  const [confirmBan, setConfirmBan] = useState<number | null>(null);
  const [msg, setMsg] = useState("");

  if (!hasRole(user, "admin")) {
    return <Redirect to="/" />;
  }

  const refresh = () => queryClient.invalidateQueries({ queryKey: getAdminListUsersQueryKey() });

  const handleRoleChange = (userId: number, role: string) => {
    setRoleMutation.mutate(
      { userId, data: { role: role as UserRole } },
      {
        onSuccess: () => { setMsg("Role updated."); refresh(); setTimeout(() => setMsg(""), 3000); },
        onError: (e: unknown) => setMsg((e as { message?: string })?.message ?? "Error updating role."),
      }
    );
  };

  const handleBan = (userId: number) => {
    banMutation.mutate(
      { userId },
      {
        onSuccess: () => { setMsg("User banned."); setConfirmBan(null); refresh(); setTimeout(() => setMsg(""), 3000); },
        onError: (e: unknown) => setMsg((e as { message?: string })?.message ?? "Error banning user."),
      }
    );
  };

  const ROLE_OPTIONS: UserRole[] = ["user", "moderator", "admin"];

  return (
    <Layout>
      <div className="max-w-3xl">
        <div className="border-b-2 border-black pb-3 mb-6">
          <h2 className="text-2xl font-bold uppercase tracking-wide">Admin Panel</h2>
          <p className="text-xs opacity-50 mt-1 uppercase">Manage users and roles</p>
        </div>

        {msg && (
          <div className="border-2 border-black p-3 mb-4 font-bold">{msg}</div>
        )}

        {isLoading ? (
          <p>Loading users...</p>
        ) : (
          <div className="border-2 border-black">
            <div className="bg-black text-white px-4 py-2 text-xs uppercase tracking-widest font-bold grid grid-cols-12 gap-2">
              <span className="col-span-4">User</span>
              <span className="col-span-3">Username</span>
              <span className="col-span-3">Role</span>
              <span className="col-span-2">Action</span>
            </div>
            {users?.map((u, i) => {
              const badge = roleBadge(u.role as UserRole);
              const isOwner = u.role === "owner";
              const isSelf = u.id === user?.id;
              const canModify = !isOwner && !isSelf && hasRole(user, "owner") || (!isOwner && !isSelf && user?.role === "admin" && u.role !== "admin");

              return (
                <div
                  key={u.id}
                  className={`grid grid-cols-12 gap-2 items-center px-4 py-3 ${i % 2 === 0 ? "bg-white" : ""} border-t border-black`}
                >
                  <div className="col-span-4">
                    <span className="font-bold">{u.displayName}</span>
                    {isSelf && <span className="text-xs ml-1 opacity-50">(you)</span>}
                  </div>
                  <div className="col-span-3 text-sm opacity-70">
                    {u.username ? `@${u.username}` : "—"}
                  </div>
                  <div className="col-span-3">
                    {canModify ? (
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        className="border-2 border-black bg-white text-black text-xs px-1 py-1 rounded-none w-full outline-none"
                        disabled={setRoleMutation.isPending}
                      >
                        {ROLE_OPTIONS.map((r) => (
                          <option key={r} value={r}>{r.toUpperCase()}</option>
                        ))}
                      </select>
                    ) : (
                      <span className={`text-xs font-bold px-2 py-1 border-2 border-black ${isOwner ? "bg-black text-white" : ""}`}>
                        {badge ?? u.role.toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="col-span-2">
                    {canModify && (
                      confirmBan === u.id ? (
                        <div className="flex gap-1">
                          <button
                            onClick={() => handleBan(u.id)}
                            className="text-xs px-2 py-1 bg-black text-white font-bold border-2 border-black hover:bg-white hover:text-black"
                            disabled={banMutation.isPending}
                          >
                            Yes
                          </button>
                          <button
                            onClick={() => setConfirmBan(null)}
                            className="text-xs px-2 py-1 font-bold border-2 border-black hover:bg-black hover:text-white"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmBan(u.id)}
                          className="text-xs px-2 py-1 font-bold border-2 border-black hover:bg-black hover:text-white"
                        >
                          Ban
                        </button>
                      )
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
