import { wajibRole } from "@/lib/auth-helper";
import SidebarDashboard from "@/components/SidebarDashboard";

const MENU_PENGELOLA = [
  { href: "/pengelola", label: "Keluhan", icon: "keluhan", exact: true },
];

export default async function PengelolaLayout({ children }) {
  const session = await wajibRole(["PENGELOLA"]);
  const user = {
    name: session.user?.name || "Pengelola",
    email: session.user?.email || "",
    role: session.user?.role || "PENGELOLA",
  };

  return (
    <SidebarDashboard
      roleLabel="Panel Pengelola"
      menu={MENU_PENGELOLA}
      user={user}
    >
      {children}
    </SidebarDashboard>
  );
}