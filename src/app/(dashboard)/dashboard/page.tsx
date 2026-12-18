"use client";
import { useAuth } from "@/components/auth-provider";
import { useRouter } from "next/navigation";

export default function DashboardRedirect() {
  const { user, hydrated } = useAuth();
  const router = useRouter();

  if (!hydrated) return <div>Loading...</div>;

  const role = user?.role;
  let path = "/signin";
  if (role === "buyer") path = "/dashboard/buyer";
  if (role === "seller" && user?.sellerStatus === "approved") path = "/dashboard/seller";
  if (role === "admin") path = "/dashboard/admin";

  router.replace(path);
  return null;
}