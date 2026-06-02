import React from "react";
import { Link, useLocation } from "wouter";
import { useUser } from "../lib/UserContext";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { user } = useUser();

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/chat", label: "Chat" },
    { href: "/dms", label: "DMs" },
    { href: "/settings", label: "Settings" },
  ];

  return (
    <div className="min-h-screen bg-white text-black font-mono">
      <header className="border-b-2 border-black p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold uppercase tracking-widest">READIUM</h1>
          {user && (
            <p className="text-sm opacity-80 mt-1">Logged in as: {user.displayName}</p>
          )}
        </div>
        
        <nav className="flex flex-wrap gap-4 text-lg">
          {navLinks.map((link) => {
            const isActive = location === link.href || (link.href !== "/" && location.startsWith(link.href));
            return (
              <Link 
                key={link.href} 
                href={link.href}
                className={`pb-1 ${isActive ? 'border-b-4 border-black font-bold' : 'border-b-2 border-transparent hover:border-black'}`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </header>
      
      <main className="max-w-4xl mx-auto p-4 md:p-8">
        {children}
      </main>
    </div>
  );
}
