"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { getAccountLinks } from "@/lib/navigation";
import { AccountLink } from "@/lib/navigation";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import { cn } from "cn";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, hydrated } = useAuth();

  // Redirect unauthenticated users to signin
  if (!hydrated) {
    return <div className="min-h-screen w-full h-screen bg-warm-ivory flex items-center justify-center">Loading...</div>;
  }

  // Redirect to appropriate dashboard based on role
  const getDashboardUrl = () => {
    if (!user) return "/signin";
    
    const role = user.role;
    if (role === "seller" && user.sellerStatus === "approved") return "/dashboard/seller";
    if (role === "admin") return "/dashboard/admin";
    if (role === "user") return "/dashboard/user";
    
    return "/signin";
  };

  // Only redirect if not already on dashboard page
  React.useEffect(() => {
    if (pathname.startsWith("/dashboard/") && user) return;
    if (pathname === "/") return;
    
    const dashboardUrl = getDashboardUrl();
    if (pathname !== dashboardUrl) {
      router.replace(dashboardUrl);
    }
  }, [pathname, user, router]);

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}