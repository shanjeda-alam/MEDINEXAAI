import { Link } from "@tanstack/react-router";
import { LayoutDashboard, LogOut, ShieldCheck, Stethoscope, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/use-auth";
import { isStaffEmail } from "@/lib/accounts";

/** Header account area. It always follows the real session: Login / Get Started when signed out, the account menu when signed in. */
export function AccountLinks({ stacked = false }: { stacked?: boolean }) {
  const { user, loading, isAdmin, isDoctor, signOut } = useAuth();
  const showDoctor = isDoctor || isAdmin || isStaffEmail(user?.email);
  const size = stacked ? "lg" : "sm";

  if (loading) return <span className="h-9 w-24 animate-pulse rounded-full bg-muted" aria-hidden="true" />;

  if (!user) {
    return (
      <>
        <Button asChild variant="ghost" size={size} className={stacked ? "h-11" : "h-9"}>
          <Link to="/auth">Login</Link>
        </Button>
        <Button asChild variant="hero" size={size} className={stacked ? "h-11" : "h-9 px-4"}>
          <Link to="/auth" search={{ mode: "signup" }}>Get Started</Link>
        </Button>
      </>
    );
  }

  if (stacked) {
    return (
      <>
        <p className="truncate px-1 text-sm text-muted-foreground">{user.email}</p>
        <Button asChild variant="hero" size="lg" className="h-11"><Link to="/dashboard">My dashboard</Link></Button>
        {showDoctor && <Button asChild variant="outline" size="lg" className="h-11"><Link to="/dashboard/doctor">Doctor workspace</Link></Button>}
        {isAdmin && <Button asChild variant="outline" size="lg" className="h-11"><Link to="/admin">Admin</Link></Button>}
        <Button variant="ghost" size="lg" className="h-11" onClick={() => void signOut()}>Sign out</Button>
      </>
    );
  }

  return (
    <>
      <Button asChild variant="hero" size="sm" className="h-9 px-4">
        <Link to="/dashboard"><LayoutDashboard aria-hidden="true" /> Dashboard</Link>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" aria-label="Account menu"><UserRound /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel className="truncate font-normal text-muted-foreground">{user.email}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild><Link to="/dashboard"><LayoutDashboard /> My dashboard</Link></DropdownMenuItem>
          {showDoctor && <DropdownMenuItem asChild><Link to="/dashboard/doctor"><Stethoscope /> Doctor workspace</Link></DropdownMenuItem>}
          {isAdmin && <DropdownMenuItem asChild><Link to="/admin"><ShieldCheck /> Admin</Link></DropdownMenuItem>}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => void signOut()}><LogOut /> Sign out</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
