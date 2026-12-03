"use client";

import BranchForm from "@/components/branch/BranchForm";
import BranchList from "@/components/branch/BranchList";
import { selectCurrentUser } from "@/Redux/Features/Auth/authSlice";
import { useState } from "react";
import { useSelector } from "react-redux";

import { canEditSection, isKnownRole } from "../../roleAccess";

// Agences / hubs / entrepôts: create form on top (Owner/Admin), list below.
export default function BranchesPage() {
  const user = useSelector(selectCurrentUser);
  const role = user?.role;
  const canCreate = isKnownRole(role) && canEditSection(role, "branches");
  // a new key reloads the list after a branch is created
  const [version, setVersion] = useState(0);

  return (
    <div className="min-h-screen w-full bg-[#F4F7FC]">
      {canCreate && (
        <div className="px-3 pt-3 sm:px-5 sm:pt-5 lg:px-7 lg:pt-7 [&>section]:m-0 [&>section]:max-w-none">
          <BranchForm mode="create" onSuccess={() => setVersion((v) => v + 1)} />
        </div>
      )}
      <BranchList key={version} />
    </div>
  );
}
