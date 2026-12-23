import { Outlet } from "react-router-dom";
import { BottomNav } from "./BottomNav";
import {Navbar} from "./Navbar"
import { KnotWatch } from "@/components/KnotWatch";

export function AppLayout() {
  return (
    <div className="min-h-screen ">
      <Navbar />

      <main className="pb-20 px-4 py-4">
        <Outlet />
      </main>
      
      <BottomNav />
      <KnotWatch />
    </div>
  );
}
