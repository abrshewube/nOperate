import { useNavigate } from 'react-router-dom';
import PortalCard from '../../components/common/PortalCard.jsx';

function RestaurantPortalLanding() {
  const navigate = useNavigate();

  return (
    <section className="space-y-12">
      <div className="max-w-3xl space-y-4">
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-12 rounded-full bg-amber-500"></div>
          <p className="text-sm font-bold uppercase tracking-wider text-gray-600">
            Operations Portal
          </p>
        </div>
        <h1 className="text-5xl font-bold tracking-tight text-gray-900">
          Restaurant Portal
        </h1>
        <p className="text-xl text-gray-700 leading-relaxed">
          Choose your operational access level to manage daily execution, track
          performance, and unlock live operational intelligence.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <PortalCard
          title="Team Member"
          description="Daily tasks, orders, checklists, attendance, and training — built for front-line restaurant staff."
          badge="Staff"
          accent="bg-amber-500/15 text-amber-300"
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
          accent="bg-amber-500/15 text-amber-300"
          actionLabel="Command Center"
          onClick={() => navigate('/login')}
        />
      </div>
    </section>
  );
}

export default RestaurantPortalLanding;


