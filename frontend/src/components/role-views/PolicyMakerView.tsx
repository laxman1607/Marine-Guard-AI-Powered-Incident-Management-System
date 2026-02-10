import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Settings, TrendingUp } from 'lucide-react';
import PolicyDashboard from './policy_maker/PolicyDashboard';
import PolicyManagement from './policy_maker/PolicyManagement';
import PolicyAnalysis from './policy_maker/PolicyAnalysis';

export function PolicyMakerView() {
  const [activeTab, setActiveTab] = useState('dashboard');

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-6 w-6 text-ocean-primary" />
            Policy Intelligence Center
          </CardTitle>
          <CardDescription>
            Comprehensive policy management, analysis, and insights for marine conservation
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="dashboard" className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                Policy Dashboard
              </TabsTrigger>
              <TabsTrigger value="management" className="flex items-center gap-2">
                <Settings className="h-4 w-4" />
                Policy Management
              </TabsTrigger>
              <TabsTrigger value="analysis" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Policy Analysis
              </TabsTrigger>
            </TabsList>

            <TabsContent value="dashboard" className="mt-6">
              <PolicyDashboard />
            </TabsContent>

            <TabsContent value="management" className="mt-6">
              <PolicyManagement />
            </TabsContent>

            <TabsContent value="analysis" className="mt-6">
              <PolicyAnalysis />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

export default PolicyMakerView;
