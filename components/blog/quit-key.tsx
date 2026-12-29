"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { isTyping } from "@/lib/sections";

/** Comme dans less : « q » pour quitter la lecture. */
export default function QuitKey() {
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "q" && !isTyping(e)) router.push("/blog");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  return null;
}
