import { useAuth } from "@/hooks/useAuth";
import { Card } from "@/components/ui/card";
import { AlertTriangle, Camera, FileText, MapPin, Waves, Users, Activity } from "lucide-react";
import CitizenView from "@/components/role-views/CitizenView";
import NGOView from "@/components/role-views/NGOView";
import ResearcherView from "@/components/role-views/ResearcherView";
import PolicyMakerView from "@/components/role-views/PolicyMakerView";
import { UserRole } from "@/hooks/useAuth";

/**
 * Role-based dashboard that renders different views based on the user's role
 */
const Dashboard = () => {
  const { profile } = useAuth();
  const userRole = profile?.role || 'citizen';

  // Render different dashboard views based on user role
  const renderDashboardByRole = () => {
    switch (userRole) {
      case 'citizen':
        return <CitizenView />;
      case 'validator': // NGO role is referred to as 'validator' in the backend
        return <NGOView />;
      case 'researcher':
        return <ResearcherView />;
      case 'policy_maker':
        return <PolicyMakerView />;
      default:
        return <CitizenView />; // Default to citizen view if role is unknown
    }
  };

  return (
    <div>
      {renderDashboardByRole()}
    </div>
  );
};

export default Dashboard;