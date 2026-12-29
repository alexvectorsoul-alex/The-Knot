import { Settings } from "lucide-react";
import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";

export function Navbar() {
  return (
      <header className="z-40 flex items-center justify-between p-4">
        
      <NavLink to="/" >
        <img className="w-36" src="/logo-bk.png" alt="Bond Knot" />
      </NavLink>
        
      <NavLink
        to="/config"
        aria-label="Settings"
        className={({ isActive }) =>
          cn(
            "-m-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full",
            isActive ? "text-primary rotate-180" : "text-foreground",
          )
        }
      >
        <Settings className="h-7 w-7" strokeWidth={2} />
      </NavLink>
   
      </header>
  );
}
