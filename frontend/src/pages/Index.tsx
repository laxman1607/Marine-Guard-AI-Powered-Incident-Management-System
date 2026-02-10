import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { usePollutionData } from '@/hooks/usePollutionData';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import Dashboard from '@/components/Dashboard';
import { PollutionDetector } from '@/components/PollutionDetector';
import { InteractiveMap } from '@/components/InteractiveMap';
import { PolicyAnalyzer } from '@/components/PolicyAnalyzer';
import { Waves, User, LogOut, Shield, Brain, FileText, Camera, MapPin, BookOpen } from 'lucide-react';
import { UserRole } from '@/hooks/useAuth';

interface TabItem {
  id: string;
  label: string;
  component: React.ComponentType | null;
  route?: string;
  icon: React.ReactNode;
  allowedRoles: UserRole[];
}

export default function Index() {
  const { user, profile, loading, signOut } = useAuth();
  const { incidents } = usePollutionData();
  const [activeTab, setActiveTab] = useState('dashboard');
  const navigate = useNavigate();
  
  const userRole = profile?.role || 'citizen';

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  // Set the first available tab as active when user role changes
  useEffect(() => {
    if (profile && tabs.length > 0) {
      const availableTabs = tabs.filter(tab => tab.allowedRoles.includes(userRole as UserRole));
      if (availableTabs.length > 0 && !availableTabs.some(tab => tab.id === activeTab)) {
        setActiveTab(availableTabs[0].id);
      }
    }
  }, [userRole, profile]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-ocean-light/20 flex items-center justify-center">
        <div className="text-center space-y-4">
          <Waves className="h-12 w-12 text-ocean-primary animate-pulse mx-auto" />
          <p className="text-muted-foreground">Loading Marine Guard...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect to auth
  }

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  const handleTabClick = (tabId: string, route?: string) => {
    if (route) {
      navigate(route);
    } else {
      setActiveTab(tabId);
    }
  };

  const tabs: TabItem[] = [
    { 
      id: 'dashboard', 
      label: 'Dashboard', 
      component: Dashboard, 
      icon: <Waves className="h-4 w-4 mr-2" />, 
      allowedRoles: ['citizen', 'validator', 'researcher', 'policy_maker'] 
    },
    { 
      id: 'report', 
      label: 'Report Incident', 
      component: null, 
      route: '/report',
      icon: <Shield className="h-4 w-4 mr-2" />, 
      allowedRoles: ['citizen'] // Only citizens can report
    },
    { 
      id: 'detector', 
      label: 'Pollution Detection', 
      component: PollutionDetector,
      icon: <Camera className="h-4 w-4 mr-2" />,
      allowedRoles: [] // Hidden from all users
    },
    { 
      id: 'map', 
      label: 'Interactive Map', 
      component: InteractiveMap,
      icon: <MapPin className="h-4 w-4 mr-2" />,
      allowedRoles: [] // Hidden from all users
    },
    { 
      id: 'classify', 
      label: 'AI Classifier', 
      component: null, 
      route: '/classify',
      icon: <Brain className="h-4 w-4 mr-2" />,
      allowedRoles: ['citizen', 'validator', 'researcher', 'policy_maker'] // Available to all users
    },
    { 
      id: 'policy', 
      label: 'Policy Analysis', 
      component: PolicyAnalyzer,
      icon: <FileText className="h-4 w-4 mr-2" />,
      allowedRoles: [] // Hidden - policy analysis is built into dashboards
    },
  ];

  // Filter tabs based on user role
  const allowedTabs = tabs.filter(tab => tab.allowedRoles.includes(userRole as UserRole));
  
  // Find the active component
  const ActiveComponent = allowedTabs.find(tab => tab.id === activeTab && tab.component)?.component || Dashboard;

  // Get role-specific title
  const getRoleTitle = () => {
    switch(userRole) {
      case 'citizen': return 'Citizen Reporting Portal';
      case 'validator': return 'NGO Monitoring Dashboard';
      case 'researcher': return 'Research & Analysis Platform';
      case 'policy_maker': return 'Policy Intelligence Center';
      default: return 'Marine Protection Platform';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-ocean-light/20">
      {/* Header */}
      <header className="border-b bg-background/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Waves className="h-8 w-8 text-ocean-primary" />
              <div>
                <h1 className="text-2xl font-bold text-foreground">Marine Guard</h1>
                <p className="text-sm text-muted-foreground">{getRoleTitle()}</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* Conditional header buttons based on role */}
              {userRole === 'citizen' && (
                <Link to="/report">
                  <Button size="sm" className="flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    Report Incident
                  </Button>
                </Link>
              )}
              
              {/* AI Classifier available to all users */}
              <Link to="/classify">
                <Button variant="outline" size="sm" className="flex items-center gap-2">
                  <Brain className="h-4 w-4" />
                  AI Classifier
                </Button>
              </Link>

              {profile && (
                <Card className="p-3">
                  <div className="flex items-center space-x-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="font-medium text-sm">{profile.display_name}</p>
                      <div className="flex items-center space-x-2">
                        <Badge 
                          variant={userRole === 'citizen' ? 'default' : 
                                  userRole === 'validator' ? 'secondary' :
                                  userRole === 'researcher' ? 'outline' : 'destructive'} 
                          className="text-xs"
                        >
                          {userRole.replace('_', ' ')}
                        </Badge>
                        {profile.organization && (
                          <span className="text-xs text-muted-foreground">{profile.organization}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              )}
              
              <Button variant="outline" size="sm" onClick={handleSignOut}>
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs - Role-Based */}
      <nav className="border-b bg-background/60 backdrop-blur-sm">
        <div className="container mx-auto px-4">
          <div className="flex space-x-8">
            {allowedTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => handleTabClick(tab.id, tab.route)}
                className={`py-4 text-sm font-medium border-b-2 transition-colors flex items-center ${
                  activeTab === tab.id && !tab.route
                    ? 'border-ocean-primary text-ocean-primary'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Role-Specific Banner */}
      <div className="bg-gradient-to-r from-ocean-primary/10 to-background py-2">
        <div className="container mx-auto px-4">
          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
            {userRole === 'citizen' && (
              <>
                <Shield className="h-4 w-4 text-ocean-primary" />
                <span>Welcome to Marine Guard! Report pollution incidents to help protect our oceans.</span>
              </>
            )}
            {userRole === 'validator' && (
              <>
                <Camera className="h-4 w-4 text-ocean-primary" />
                <span>NGO Dashboard - Monitor citizen reports and validate AI predictions.</span>
              </>
            )}
            {userRole === 'researcher' && (
              <>
                <BookOpen className="h-4 w-4 text-ocean-primary" />
                <span>Research Platform - Analyze data and contribute to policy development.</span>
              </>
            )}
            {userRole === 'policy_maker' && (
              <>
                <FileText className="h-4 w-4 text-ocean-primary" />
                <span>Policy Center - Access comprehensive data and develop informed marine policies.</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <ActiveComponent />
      </main>
    </div>
  );
}