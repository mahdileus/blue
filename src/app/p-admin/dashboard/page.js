import AdminDashboard from "@/app/components/template/p-admin/dashboard/AdminDashboard";
import { getDashboardData } from "@/utils/dashboardData";

export const dynamic = "force-dynamic";

export default async function AdminPage({ searchParams }) {
  // Keep the project's existing server-side admin access guard in the admin layout.
  const data = await getDashboardData((await searchParams) || {});
  return( 
    <div className="min-w-0 space-y-5 p-4 md:p-6">
       <AdminDashboard data={data}/>

    </div>
  ) ;
}
