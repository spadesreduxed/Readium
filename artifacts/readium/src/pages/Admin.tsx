import { useState } from "react";
import {
  useAdminListUsers,
  useSetUserRole,
  useBanUser,
  useKickUser,
  useMuteUser,
  getAdminListUsersQueryKey,
} from "@workspace/api-client-react";
import { Layout } from "../components/Layout";
import { useUser, hasRole, roleBadge, type UserRole } from "../lib/UserContext";
import { useQueryClient } from "@tanstack/react-query";
import { Redirect } from "wouter";

const MUTE_OPTIONS = [
  { label: "Unmute", value: 0 },
  { label: "5 min", value: 5 },
  { label: "30 min", value: 30 },
  { label: "1 hour", value: 60 },
  { label: "6 hours", value: 360 },
  { label: "24 hours", value: 1440 },
  { label: "1 week", value: 10080 },
];

export default function Admin() {
  const { user } = useUser();
  const queryClient = useQueryClient();
  const { data: users, isLoading } = useAdminListUsers();
  const setRoleMutation = useSetUserRole();
  const banMutation = useBanUser();
  const kickMutation = useKickUser();
  const muteMutation = useMuteUser();

  const [confirmBan, setConfirmBan] = useState<number | null>(null);
  const [confirmKick, setConfirmKick] = useState<number | null>(null);
  const [msg, setMsg] = useState("");

  if (!hasRole(user, "admin")) return <Redirect to="/" />;

  const flash = (text: string) => { setMsg(text); setTimeout(() => setMsg(""), 4000); };
  const refresh = () => queryClient.invalidateQueries({ queryKey: getAdminListUsersQueryKey() });

  const handleRoleChange = (userId: number, role: string) => {
    setRoleMutation.mutate(
      { userId, data: { role: role as UserRole } },
      { onSuccess: () => { flash("Role updated."); refresh(); }, onError: () => flash("Failed to update role.") }
    );
  };

  const handleKick = (userId: number) => {
    kickMutation.mutate(
      { userId },
      { onSuccess: () => { flash("User kicked."); setConfirmKick(null); refresh(); }, onError: () => flash("Failed to kick user.") }
    );
  };

  const handleMute = (userId: number, durationMinutes: number) => {
    muteMutation.mutate(
      { userId, data: { durationMinutes } },
      {
        onSuccess: () => {
          flash(durationMinutes === 0 ? "User unmuted." : `User muted for ${MUTE_OPTIONS.find((o) => o.value === durationMinutes)?.label ?? durationMinutes + " min"}.`);
          refresh();
        },
        onError: () => flash("Failed to mute user."),
      }
    );
  };

  const handleBan = (userId: number) => {
    banMutation.mutate(
      { userId },
      { onSuccess: () => { flash("User banned."); setConfirmBan(null); refresh(); }, onError: () => flash("Failed to ban user.") }
    );
  };

  const ROLE_OPTIONS: UserRole[] = ["user", "moderator", "admin"];

  const canActOn = (target: { id: number; role: string }) => {
    if (target.role === "owner") return false;
    if (target.id === user?.id) return false;
    if (user?.role === "owner") return true;
    const actorRank = user?.role === "admin" ? 2 : user?.role === "moderator" ? 1 : 0;
    const targetRank = target.role === "admin" ? 2 : target.role === "moderator" ? 1 : 0;
    return targetRank < actorRank;
  };

  return (
    <Layout>
      <div className="max-w-4xl">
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
          <div className="border-2 border-black overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-black text-white">
                  <th className="text-left px-3 py-2 uppercase text-xs tracking-widest font-bold">User</th>
                  <th className="text-left px-3 py-2 uppercase text-xs tracking-widest font-bold">Username</th>
                  <th className="text-left px-3 py-2 uppercase text-xs tracking-widest font-bold">Role</th>
                  <th className="text-left px-3 py-2 uppercase text-xs tracking-widest font-bold">Status</th>
                  <th className="text-left px-3 py-2 uppercase text-xs tracking-widest font-bold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users?.map((u, i) => {
                  const badge = roleBadge(u.role as UserRole);
                  const isSelf = u.id === user?.id;
                  const canAct = canActOn(u);
                  const isMuted = u.mutedUntil && new Date(u.mutedUntil) > new Date();

                  return (
                    <tr key={u.id} className={i % 2 === 0 ? "bg-white" : "bg-white"} style={{ borderTop: "1px solid black" }}>
                      <td className="px-3 py-3">
                        <span className="font-bold">{u.displayName}</span>
                        {isSelf && <span className="text-xs ml-1 opacity-50">(you)</span>}
                      </td>

                      <td className="px-3 py-3 opacity-70">
                        {u.username ? `@${u.username}` : "—"}
                      </td>

                      <td className="px-3 py-3">
                        {canAct && u.role !== "owner" ? (
                          <select
                            value={u.role}
                            onChange={(e) => handleRoleChange(u.id, e.target.value)}
                            className="border-2 border-black bg-white text-black text-xs px-1 py-1 rounded-none outline-none w-full"
                            disabled={setRoleMutation.isPending}
                          >
                            {ROLE_OPTIONS.map((r) => (
                              <option key={r} value={r}>{r.toUpperCase()}</option>
                            ))}
                          </select>
                        ) : (
                          <span className={`text-xs font-bold px-2 py-1 border-2 border-black ${badge ? "bg-black text-white" : ""}`}>
                            {badge ?? u.role.toUpperCase()}
                          </span>
                        )}
                      </td>

                      <td className="px-3 py-3">
                        {isMuted ? (
                          <span className="text-xs font-bold">
                            MUTED until {new Date(u.mutedUntil!).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        ) : (
                          <span className="text-xs opacity-40">—</span>
                        )}
                      </td>

                      <td className="px-3 py-3">
                        {canAct && (
                          <div className="flex flex-wrap gap-1 items-center">
                            {confirmKick === u.id ? (
                              <>
                                <button onClick={() => handleKick(u.id)} disabled={kickMutation.isPending}
                                  className="text-xs px-2 py-1 bg-black text-white font-bold border-2 border-black hover:bg-white hover:text-black">
                                  Kick?
                                </button>
                                <button onClick={() => setConfirmKick(null)}
                                  className="text-xs px-2 py-1 font-bold border-2 border-black hover:bg-black hover:text-white">
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <button onClick={() => setConfirmKick(u.id)}
                                className="text-xs px-2 py-1 font-bold border-2 border-black hover:bg-black hover:text-white">
                                Kick
                              </button>
                            )}

                            <select
                              onChange={(e) => { const v = parseInt(e.target.value); if (!isNaN(v)) handleMute(u.id, v); e.target.value = ""; }}
                              defaultValue=""
                              disabled={muteMutation.isPending}
                              className="text-xs border-2 border-black bg-white rounded-none outline-none px-1 py-1"
                            >
                              <option value="" disabled>Timeout</option>
                              {MUTE_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>{o.label}</option>
                              ))}
                            </select>

                            {hasRole(user, "admin") && (
                              confirmBan === u.id ? (
                                <>
                                  <button onClick={() => handleBan(u.id)} disabled={banMutation.isPending}
                                    className="text-xs px-2 py-1 bg-black text-white font-bold border-2 border-black hover:bg-white hover:text-black">
                                    Ban?
                                  </button>
                                  <button onClick={() => setConfirmBan(null)}
                                    className="text-xs px-2 py-1 font-bold border-2 border-black hover:bg-black hover:text-white">
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <button onClick={() => setConfirmBan(u.id)}
                                  className="text-xs px-2 py-1 font-bold border-2 border-black hover:bg-black hover:text-white">
                                  Ban
                                </button>
                              )
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
