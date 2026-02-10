import { useMemo } from 'react';
import { usePollutionData } from '@/hooks/usePollutionData';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  BarChart3, 
  TrendingUp, 
  AlertTriangle, 
  Loader2,
  MapPin,
  Activity,
  PieChart as PieChartIcon
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  PieChart, 
  Pie, 
  Cell, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';
import IncidentClusterMap from './IncidentClusterMap';

export default function ResearchDashboard() {
  const { incidents, loading, error } = usePollutionData();

  // Calculate statistics
  const statistics = useMemo(() => {
    const total = incidents.length;
    
    // By severity
    const bySeverity = incidents.reduce((acc, inc) => {
      const severity = inc.severity || 'unknown';
      acc[severity] = (acc[severity] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // By incident class
    const byClass = incidents.reduce((acc, inc) => {
      const incClass = inc.incident_class || 'unknown';
      acc[incClass] = (acc[incClass] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // By status
    const byStatus = incidents.reduce((acc, inc) => {
      const status = inc.status || 'reported';
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Timeline data (by month)
    const byMonth = incidents.reduce((acc, inc) => {
      const date = new Date(inc.created_at);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      acc[monthKey] = (acc[monthKey] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      total,
      bySeverity,
      byClass,
      byStatus,
      byMonth,
    };
  }, [incidents]);

  // Prepare chart data
  const severityData = Object.entries(statistics.bySeverity).map(([name, value]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    value,
  }));

  const classData = Object.entries(statistics.byClass).map(([name, value]) => ({
    name,
    count: value,
  }));

  const timelineData = Object.entries(statistics.byMonth)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-12) // Last 12 months
    .map(([month, count]) => ({
      month: new Date(month + '-01').toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
      incidents: count,
    }));

  const statusData = Object.entries(statistics.byStatus).map(([name, value]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    value,
  }));

  // Colors for charts
  const SEVERITY_COLORS = {
    'Critical': '#ef4444',
    'High': '#f97316',
    'Medium': '#eab308',
    'Low': '#22c55e',
    'Unknown': '#9ca3af',
  };

  const STATUS_COLORS = {
    'Reported': '#3b82f6',
    'Verified': '#22c55e',
    'Investigating': '#eab308',
    'Resolved': '#8b5cf6',
  };

  if (loading && incidents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary mb-2" />
        <p className="text-muted-foreground">Loading incident data...</p>
      </div>
    );
  }

  if (!loading && incidents.length === 0 && error) {
    return (
      <div className="space-y-6">
        <Alert className="bg-red-50 border-red-200">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            <div className="font-semibold mb-2">Database Connection Error</div>
            <div className="text-sm">{error}</div>
            <div className="mt-3 text-sm">
              <p className="font-medium">Possible causes:</p>
              <ul className="list-disc list-inside mt-1 space-y-1">
                <li>MongoDB service is not running or not accessible</li>
                <li>Network connectivity issues with MongoDB Atlas</li>
                <li>Database credentials may need to be updated</li>
              </ul>
              <p className="mt-3 font-medium">To fix this issue:</p>
              <ul className="list-disc list-inside mt-1 space-y-1">
                <li>Ensure MongoDB is running locally or check cloud database connectivity</li>
                <li>Verify the MONGODB_URI in the backend .env file</li>
                <li>Check firewall settings and network access</li>
              </ul>
            </div>
          </AlertDescription>
        </Alert>
        <Card>
          <CardContent className="p-12 text-center">
            <Activity className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Incident Data Available</h3>
            <p className="text-muted-foreground">
              Once the database connection is restored, incident data and visualizations will appear here.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!loading && incidents.length === 0) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <Activity className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No Incidents Reported Yet</h3>
          <p className="text-muted-foreground">
            Incident data and visualizations will appear here once reports are submitted.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <Alert className="bg-red-50 border-red-200">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            {error}
          </AlertDescription>
        </Alert>
      )}

      {/* Statistics Overview */}
      <div>
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Activity className="h-5 w-5 text-ocean-primary" />
          Incident Statistics Overview
        </h3>
        
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border-2 border-blue-200 bg-blue-50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs uppercase font-semibold text-blue-700 mb-1">Total Incidents</div>
                  <div className="text-3xl font-bold text-blue-900">{statistics.total}</div>
                </div>
                <AlertTriangle className="h-10 w-10 text-blue-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 border-red-200 bg-red-50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs uppercase font-semibold text-red-700 mb-1">Critical</div>
                  <div className="text-3xl font-bold text-red-900">
                    {statistics.bySeverity?.critical || 0}
                  </div>
                </div>
                <AlertTriangle className="h-10 w-10 text-red-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 border-green-200 bg-green-50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs uppercase font-semibold text-green-700 mb-1">Verified</div>
                  <div className="text-3xl font-bold text-green-900">
                    {statistics.byStatus?.verified || 0}
                  </div>
                </div>
                <TrendingUp className="h-10 w-10 text-green-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 border-purple-200 bg-purple-50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs uppercase font-semibold text-purple-700 mb-1">Categories</div>
                  <div className="text-3xl font-bold text-purple-900">
                    {Object.keys(statistics.byClass).length}
                  </div>
                </div>
                <BarChart3 className="h-10 w-10 text-purple-400" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Interactive Map with Clustering */}
      <div>
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <MapPin className="h-5 w-5 text-ocean-primary" />
          Geographic Distribution & Clustering
        </h3>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Incident Location Map with Clustering Analysis</CardTitle>
            <CardDescription>
              Visualization of all reported incidents with K-means clustering to identify pollution hotspots
            </CardDescription>
          </CardHeader>
          <CardContent>
            <IncidentClusterMap incidents={incidents} />
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Severity Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <PieChartIcon className="h-4 w-4" />
              Incidents by Severity
            </CardTitle>
            <CardDescription>Distribution of pollution severity levels</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={severityData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {severityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={SEVERITY_COLORS[entry.name as keyof typeof SEVERITY_COLORS] || '#9ca3af'} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <PieChartIcon className="h-4 w-4" />
              Incidents by Status
            </CardTitle>
            <CardDescription>Current validation and investigation status</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={STATUS_COLORS[entry.name as keyof typeof STATUS_COLORS] || '#9ca3af'} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Incident Types */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Incidents by Type
            </CardTitle>
            <CardDescription>Classification of pollution incidents</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={classData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="count" fill="#0ea5e9" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Timeline */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Incident Trend Over Time
            </CardTitle>
            <CardDescription>Monthly incident reports (last 12 months)</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={timelineData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="incidents" stroke="#8b5cf6" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Breakdown */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Detailed Breakdown</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Severity Levels</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Object.entries(statistics.bySeverity).map(([severity, count]) => (
                  <div key={severity} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={
                        severity === 'critical' ? 'border-red-500 text-red-700' :
                        severity === 'high' ? 'border-orange-500 text-orange-700' :
                        severity === 'medium' ? 'border-yellow-500 text-yellow-700' :
                        'border-green-500 text-green-700'
                      }>
                        {severity.toUpperCase()}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-bold">{count}</span>
                      <span className="text-sm text-muted-foreground">
                        ({((count / statistics.total) * 100).toFixed(1)}%)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Incident Types</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Object.entries(statistics.byClass).slice(0, 5).map(([type, count]) => (
                  <div key={type} className="flex items-center justify-between">
                    <span className="text-sm font-medium">{type}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-bold">{count}</span>
                      <span className="text-sm text-muted-foreground">
                        ({((count / statistics.total) * 100).toFixed(1)}%)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
