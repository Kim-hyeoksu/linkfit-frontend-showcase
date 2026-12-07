"use client";

import { useEffect, useState } from "react";
import { ActiveSessionFAB } from "./ActiveSessionFAB";

export function ActiveSessionFABBoundary() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? <ActiveSessionFAB /> : null;
}
