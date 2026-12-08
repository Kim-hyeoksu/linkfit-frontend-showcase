"use client";

import { useState } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { Provider as JotaiProvider } from "jotai";
import { createQueryClient } from "@/shared/api/queryClient";
import { SessionInitializer } from "@/features/session/ui/SessionInitializer";
import { SyncPromptModal } from "@/features/session/ui/SyncPromptModal";
import { ToastProvider } from "@/shared/ui/toast";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(createQueryClient);
  return <QueryClientProvider client={queryClient}><JotaiProvider><ToastProvider><SessionInitializer /><SyncPromptModal />{children}</ToastProvider></JotaiProvider></QueryClientProvider>;
}
