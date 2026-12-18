import { wajibRole } from "@/lib/auth-helper";
import SidebarDashboard from "@/components/SidebarDashboard";

const MENU_PENYEWA = [
  { href: "/penyewa", label: "Dashboard", icon: "dashboard", exact: true },
  { href: "/penyewa/ajukan", label: "Ajukan Sewa", icon: "sewa" }, // Tambahan menu Fitur 3 (Pengajuan Sewa & Timer Booking)
  { href: "/penyewa/tagihan", label: "Tagihan", icon: "tagihan" },
  { href: "/penyewa/keluhan", label: "Keluhan", icon: "keluhan" },
  { href: "/penyewa/checkout", label: "Check-out", icon: "checkout" },
];

export default async function PenyewaLayout({ children }) {
  const session = await wajibRole(["PENYEWA"]);
  const user = {
    name: session.user?.name || "Penyewa",
    email: session.user?.email || "",
    role: session.user?.role || "PENYEWA",
  };

  return (
    <SidebarDashboard roleLabel="Area Penyewa" menu={MENU_PENYEWA} user={user}>
      {children}
    </SidebarDashboard>
  );
}