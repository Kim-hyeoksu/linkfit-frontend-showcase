"use client";

import { useEffect, useState } from "react";
import { QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { useAtomValue, useSetAtom } from "jotai";
import { userState } from "@/entities/user/model/userState";
import { USER_QUERY_KEYS } from "@/entities/user/api/queries";
import type { User } from "@/entities/user/model/types";
import { createQueryClient } from "@/shared/api/queryClient";
import { setAccessToken } from "@/shared/api/tokenStore";

export function CommunitySession({
  user,
  children,
}: {
  user: User;
  children: React.ReactNode;
}) {
  const currentUser = useAtomValue(userState);
  const setUser = useSetAtom(userState);
  const parentQueryClient = useQueryClient();
  const previousUser = currentUser ?? parentQueryClient.getQueryData<User>(USER_QUERY_KEYS.me());
  const isDifferentUser = !!previousUser && previousUser.id !== user.id;
  const [queryClient] = useState(() => {
    const client = createQueryClient();
    client.setQueryData(USER_QUERY_KEYS.me(), user);
    return client;
  });

  useEffect(() => {
    if (isDifferentUser) {
      setAccessToken(null);
      parentQueryClient.clear();
    }
    parentQueryClient.setQueryData(USER_QUERY_KEYS.me(), user);
    setUser(user);
  }, [isDifferentUser, parentQueryClient, setUser, user]);

  if (isDifferentUser) return null;

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
