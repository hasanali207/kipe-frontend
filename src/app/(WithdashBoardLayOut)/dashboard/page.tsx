"use client";

import { selectCurrentUser } from "@/Redux/Features/Auth/authSlice";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSelector } from "react-redux";
import { homeFor } from "../roleAccess";

// /dashboard -> the right first page for the logged-in role
export default function DashboardIndexPage() {
  const router = useRouter();
  const currentUser = useSelector(selectCurrentUser);

  useEffect(() => {
    router.replace(homeFor(currentUser?.role));
  }, [currentUser?.role, router]);

  return null;
}
