import { Link } from "wouter";
import { useGetStats } from "@workspace/api-client-react";
import { useUser } from "../lib/UserContext";
import { Layout } from "../components/Layout";

interface AppTileProps {
  href: string;
  label: string;
  icon: string;
  description: string;
  badge?: string | number;
}

function AppTile({ href, label, icon, description, badge }: AppTileProps) {
  return (
    <Link href={href}>
      <div className="border-2 border-black p-5 cursor-pointer hover:bg-black hover:text-white group relative select-none">
        {badge !== undefined && (
          <div className="absolute top-2 right-2 bg-black text-white text-xs font-bold px-1.5 py-0.5 group-hover:bg-white group-hover:text-black">
            {badge}
          </div>
        )}
        <div className="text-3xl mb-3 font-bold leading-none">{icon}</div>
        <div className="font-bold uppercase tracking-wide text-sm mb-1">{label}</div>
        <div className="text-xs opacity-60 group-hover:opacity-90">{description}</div>
      </div>
    </Link>
  );
}

function LockedTile({ label, icon, description }: { label: string; icon: string; description: string }) {
  return (
    <div className="border-2 border-black p-5 opacity-30 cursor-not-allowed select-none">
      <div className="text-3xl mb-3 font-bold leading-none">{icon}</div>
      <div className="font-bold uppercase tracking-wide text-sm mb-1">{label}</div>
      <div className="text-xs">{description}</div>
    </div>
  );
}

export default function Home() {
  const { user } = useUser();
  const { data: stats } = useGetStats({ query: { refetchInterval: 30000 } });

  return (
    <Layout>
      <div className="max-w-md mx-auto">
        <div className="border-b-2 border-black pb-4 mb-6">
          <p className="text-xs uppercase tracking-widest opacity-50 mb-1">Signed in as</p>
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-bold">{user?.displayName}</span>
            {user?.username && (
              <span className="text-sm opacity-50">@{user.username}</span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-6">
          <AppTile
            href="/chat"
            label="Global Chat"
            icon="[=]"
            description="Public bulletin board"
            badge={stats?.totalMessages ?? undefined}
          />
          <AppTile
            href="/dms"
            label="Messages"
            icon="[>]"
            description="Direct messages"
          />
          <AppTile
            href="/settings"
            label="Settings"
            icon="[*]"
            description="Profile & account"
          />
          <LockedTile
            label="Explore"
            icon="[?]"
            description="Coming soon"
          />
        </div>

        <div className="border-2 border-black">
          <div className="bg-black text-white px-4 py-2 text-xs uppercase tracking-widest font-bold">
            Network
          </div>
          <div className="grid grid-cols-3 divide-x-2 divide-black text-center">
            <div className="py-4">
              <div className="text-2xl font-bold">{stats?.onlineUsers ?? "--"}</div>
              <div className="text-xs uppercase opacity-50 mt-1">Online</div>
            </div>
            <div className="py-4">
              <div className="text-2xl font-bold">{stats?.totalUsers ?? "--"}</div>
              <div className="text-xs uppercase opacity-50 mt-1">Users</div>
            </div>
            <div className="py-4">
              <div className="text-2xl font-bold">{stats?.totalMessages ?? "--"}</div>
              <div className="text-xs uppercase opacity-50 mt-1">Posts</div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
