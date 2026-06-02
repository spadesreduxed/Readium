// @refresh reset
import { createContext, useContext, useState, type ReactNode } from "react";
import { useGetMe, getGetMeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

interface User {
  id: number;
  sessionId: string;
  username: string | null;
  displayName: string;
  createdAt: string;
}

interface UserContextType {
  user: User | null;
  isLoading: boolean;
  setUser: (user: User | null) => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  const [overrideUser, setOverrideUser] = useState<User | null | undefined>(undefined);
  const queryClient = useQueryClient();

  const { data: fetchedUser, isLoading } = useGetMe({
    query: { retry: false },
  });

  const user = overrideUser !== undefined ? overrideUser : (fetchedUser as User | undefined) ?? null;

  function setUser(u: User | null) {
    setOverrideUser(u);
    queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
  }

  return (
    <UserContext.Provider value={{ user, isLoading, setUser }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
}
