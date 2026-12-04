"use client";

import { Provider } from "jotai";
import { SessionDemo } from "@/features/session-control/ui/SessionDemo";

export default function SessionsPage() {
  return <Provider><SessionDemo /></Provider>;
}
