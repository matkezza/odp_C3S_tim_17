import { Link } from "react-router-dom";
import { PageHeader, StatCard } from "../../components/ui/UI";

export default function AdminDashboard() {
  return (
    <div>
      <PageHeader eyebrow="Admin" title="Admin dashboard" />

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          label="Section"
          value="Users"
          sub="View users and change roles"
        />

        <StatCard
          label="Access"
          value="Admin"
          sub="Protected with admin route guard"
          color="text-amber-300"
        />

        <StatCard
          label="Audit"
          value="Enabled"
          sub="Role changes are logged"
        />
      </div>

      <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-6">
        <h2 className="text-lg font-semibold text-white">Admin actions</h2>

        <p className="mt-2 text-sm text-white/45">
          Use the admin menu to manage platform users. Ordinary users cannot
          access this section.
        </p>

        <Link
          to="/admin/users"
          className="mt-5 inline-flex rounded-xl bg-amber-500 px-4 py-2 text-sm font-medium text-black hover:bg-amber-400"
        >
          Manage users
        </Link>
      </div>
    </div>
  );
}