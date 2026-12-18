import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

export async function getSessionServer() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

export async function wajibLogin() {
  const session = await getSessionServer();
  if (!session) {
    redirect("/login");
  }
  return session;
}

export function getHomeByRole(role) {
  if (role === "ADMIN") return "/admin";
  if (role === "PENGELOLA") return "/pengelola";
  return "/penyewa";
}

export async function wajibRole(allowedRoles) {
  const session = await wajibLogin();
  const role = session.user?.role || "PENYEWA";

  if (!allowedRoles.includes(role)) {
    redirect(getHomeByRole(role));
  }

  return session;
}