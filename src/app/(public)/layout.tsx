"use client";

import * as React from "react";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col min-h-screen bg-warm-ivory">
      {children}
    </div>
  );
}