import { useNavigate } from 'react-router-dom';
import PortalCard from '../../components/common/PortalCard.jsx';

function RestaurantPortalLanding() {
  const navigate = useNavigate();

  return (
    <section className="space-y-10">
      <div className="max-w-3xl space-y-4">
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-amber-400">
          Operations Portal
        </p>
        <h1 className="text-4xl font-semibold tracking-tight text-zinc-50">
          Restaurant Portal
        </h1>
        <p className="text-zinc-300">
          Choose your operational access level to manage daily execution, track
          performance, and unlock live operational intelligence.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <PortalCard
          title="Team Member"
          description="Daily tasks, orders, checklists, attendance, and training — built for front-line restaurant staff."
          badge="Staff"
          accent="bg-emerald-500/15 text-emerald-300"
          actionLabel="Enter"
          onClick={() => navigate('/login')}
        />
        <PortalCard
          title="Management"
          description="Shift operations, staff performance, inventory, and incident oversight for restaurant managers."
          badge="Manager"
          accent="bg-amber-500/15 text-amber-300"
          actionLabel="Management Access"
          onClick={() => navigate('/login')}
        />
        <PortalCard
          title="Executives"
          description="Multi-branch revenue, compliance, waste, and risk analytics across your entire restaurant group."
          badge="Executive"
          accent="bg-fuchsia-500/15 text-fuchsia-300"
          actionLabel="Command Center"
          onClick={() => navigate('/login')}
        />
      </div>
    </section>
  );
}

export default RestaurantPortalLanding;


