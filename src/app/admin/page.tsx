import AdminApp from "@/components/admin/AdminApp";
import LoginForm from "@/components/admin/LoginForm";
import { isAdmin } from "@/lib/auth";
import { getEvent, listRsvps } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "ניהול אירוע", robots: { index: false, follow: false } };

export default async function AdminPage() {
  if (!(await isAdmin())) return <LoginForm />;
  return <AdminApp initialEvent={await getEvent()} initialRsvps={await listRsvps()} />;
}
