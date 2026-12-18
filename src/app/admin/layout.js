import { wajibRole } from "@/lib/auth-helper";
import SidebarDashboard from "@/components/SidebarDashboard";


const MENU_ADMIN = [
  { href: "/admin", label: "Dashboard", icon: "dashboard", exact: true },
  { href: "/admin/kamar", label: "Kamar & Fasilitas", icon: "kamar" },
  { href: "/admin/penyewa", label: "Penyewa", icon: "penyewa" },
  { href: "/admin/sewa", label: "Sewa", icon: "sewa" },
  { href: "/admin/tagihan", label: "Tagihan", icon: "tagihan" },
  { href: "/admin/pembayaran", label: "Pembayaran", icon: "pembayaran" },
  { href: "/admin/keluhan", label: "Keluhan", icon: "keluhan" },
  { href: "/admin/checkout", label: "Check-out", icon: "checkout" },
];

export default async function AdminLayout({ children }) {
  const session = await wajibRole(["ADMIN"]);
  const user = {
    name: session.user?.name || "Admin",
    email: session.user?.email || "",
    role: session.user?.role || "ADMIN",
  };

  return (
    <SidebarDashboard roleLabel="Panel Admin" menu={MENU_ADMIN} user={user}>
      {children}
    </SidebarDashboard>
  );
}