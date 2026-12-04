"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Старый мастер /build больше не используется — редирект на новый флоу. */
export default function BuildRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/");
  }, [router]);

  return null;
}
