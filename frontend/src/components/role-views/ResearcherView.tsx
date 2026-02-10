import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart3, Brain, FileText } from 'lucide-react';
import ResearchDashboard from './researcher/ResearchDashboard';
import { PolicyAnalyzer } from '@/components/PolicyAnalyzer';

export function ResearcherView() {
  const [activeTab, setActiveTab] = useState('dashboard');

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-ocean-primary" />
            Marine Research & Analysis Center
          </CardTitle>
          <CardDescription>
            Advanced incident analysis, visualizations, and policy insights for marine pollution research
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="dashboard" className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                Research Dashboard
              </TabsTrigger>
              <TabsTrigger value="policy" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Policy Analysis
              </TabsTrigger>
            </TabsList>

            <TabsContent value="dashboard" className="mt-6">
              <ResearchDashboard />
            </TabsContent>

            <TabsContent value="policy" className="mt-6">
              <PolicyAnalyzer />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

export default ResearcherView;
