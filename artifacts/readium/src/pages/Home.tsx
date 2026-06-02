import React from "react";
import { Link } from "wouter";
import { useGetStats, getGetStatsQueryKey } from "@workspace/api-client-react";
import { useUser } from "../lib/UserContext";
import { Layout } from "../components/Layout";

export default function Home() {
  const { user } = useUser();
  const { data: stats, isLoading: statsLoading } = useGetStats({
    query: {
      refetchInterval: 10000,
    }
  });

  return (
    <Layout>
      <div className="space-y-8">
        <section className="border-2 border-black p-6">
          <h2 className="text-3xl font-bold mb-4 uppercase">Welcome to Readium</h2>
          <p className="text-lg leading-relaxed mb-6">
            A high-contrast, distraction-free chat platform designed for e-ink displays. 
            Crisp typography, solid borders, and zero clutter. 
          </p>
          <div className="text-xl mb-4 font-bold border-l-4 border-black pl-4 py-1">
            Current Identity: {user ? user.displayName : "Loading..."}
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 mt-8">
            <Link 
              href="/chat" 
              className="inline-block px-6 py-3 bg-black text-white text-center font-bold uppercase hover:bg-white hover:text-black border-2 border-black transition-colors"
            >
              Enter Global Chat
            </Link>
            <Link 
              href="/dms" 
              className="inline-block px-6 py-3 bg-white text-black text-center font-bold uppercase border-2 border-black hover:bg-black hover:text-white transition-colors"
            >
              Direct Messages
            </Link>
          </div>
        </section>

        <section className="border-2 border-black p-6">
          <h3 className="text-xl font-bold mb-4 uppercase border-b-2 border-black pb-2">Network Statistics</h3>
          {statsLoading ? (
            <p>Loading stats...</p>
          ) : stats ? (
            <ul className="space-y-2 text-lg">
              <li className="flex justify-between border-b border-black pb-1">
                <span>Online Users:</span>
                <span className="font-bold">{stats.onlineUsers}</span>
              </li>
              <li className="flex justify-between border-b border-black pb-1">
                <span>Total Users:</span>
                <span className="font-bold">{stats.totalUsers}</span>
              </li>
              <li className="flex justify-between pb-1">
                <span>Total Messages:</span>
                <span className="font-bold">{stats.totalMessages}</span>
              </li>
            </ul>
          ) : (
            <p>Unable to load statistics.</p>
          )}
        </section>
      </div>
    </Layout>
  );
}
