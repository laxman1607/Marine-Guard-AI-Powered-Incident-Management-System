import { useState, useMemo } from 'react';
import { usePolicyData, Policy } from '@/hooks/usePolicyData';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  FileText, 
  CheckCircle, 
  Clock, 
  Archive, 
  TrendingUp, 
  AlertTriangle,
  Loader2,
  BarChart3,
  Filter,
  X,
  Calendar
} from 'lucide-react';

export default function PolicyDashboard() {
  const { policies, statistics, loading, error } = usePolicyData();
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [impactFilter, setImpactFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPolicyForDetails, setSelectedPolicyForDetails] = useState<Policy | null>(null);

  const filteredPolicies = useMemo(() => {
    return policies.filter(policy => {
      const matchesCategory = categoryFilter === 'all' || policy.category === categoryFilter;
      const matchesStatus = statusFilter === 'all' || policy.status === statusFilter;
      const matchesImpact = impactFilter === 'all' || policy.impact_level === impactFilter;
      const matchesSearch = !searchQuery || 
        policy.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        policy.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        policy.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));

      return matchesCategory && matchesStatus && matchesImpact && matchesSearch;
    });
  }, [policies, categoryFilter, statusFilter, impactFilter, searchQuery]);

  const analysisData = useMemo(() => {
    const avgCompliance = filteredPolicies.length > 0
      ? filteredPolicies.reduce((sum, p) => sum + p.compliance_rate, 0) / filteredPolicies.length
      : 0;

    const totalBudget = filteredPolicies.reduce((sum, p) => sum + (p.budget_allocated || 0), 0);

    const byCategory = filteredPolicies.reduce((acc, p) => {
      acc[p.category] = (acc[p.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const byStatus = filteredPolicies.reduce((acc, p) => {
      acc[p.status] = (acc[p.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      avgCompliance: avgCompliance.toFixed(1),
      totalBudget,
      byCategory,
      byStatus,
      totalPolicies: filteredPolicies.length,
    };
  }, [filteredPolicies]);

  const clearFilters = () => {
    setCategoryFilter('all');
    setStatusFilter('all');
    setImpactFilter('all');
    setSearchQuery('');
  };

  const activeFiltersCount = [categoryFilter, statusFilter, impactFilter].filter(f => f !== 'all').length + (searchQuery ? 1 : 0);

  const categories = Array.from(new Set(policies.map(p => p.category)));
  const statuses = Array.from(new Set(policies.map(p => p.status)));
  const impactLevels = Array.from(new Set(policies.map(p => p.impact_level).filter(Boolean)));

  if (loading && !policies.length) {
    return (
      <div className="flex flex-col items-center justify-center p-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary mb-2" />
        <p className="text-muted-foreground">Loading policy data...</p>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-500';
      case 'implemented':
        return 'bg-blue-500';
      case 'under_review':
        return 'bg-yellow-500';
      case 'draft':
        return 'bg-gray-500';
      case 'archived':
        return 'bg-gray-400';
      default:
        return 'bg-gray-500';
    }
  };

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'critical':
        return 'text-red-600 border-red-600';
      case 'high':
        return 'text-orange-600 border-orange-600';
      case 'medium':
        return 'text-yellow-600 border-yellow-600';
      case 'low':
        return 'text-green-600 border-green-600';
      default:
        return 'text-gray-600 border-gray-600';
    }
  };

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

      {/* Filters */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Filter className="h-5 w-5" />
                Filters & Search
              </CardTitle>
              <CardDescription>
                Refine your policy analysis with filters
              </CardDescription>
            </div>
            {activeFiltersCount > 0 && (
              <Button variant="outline" size="sm" onClick={clearFilters}>
                <X className="h-4 w-4 mr-1" />
                Clear ({activeFiltersCount})
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <Label>Search</Label>
              <Input
                placeholder="Search policies..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div>
              <Label>Category</Label>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map(cat => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Status</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {statuses.map(status => (
                    <SelectItem key={status} value={status}>
                      {status.replace('_', ' ').toUpperCase()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Impact Level</Label>
              <Select value={impactFilter} onValueChange={setImpactFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Levels</SelectItem>
                  {impactLevels.map(level => (
                    <SelectItem key={level} value={level}>
                      {level?.toUpperCase()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Analysis Results */}
      <div>
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-ocean-primary" />
          Analysis Results ({analysisData.totalPolicies} policies)
        </h3>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
          <Card className="border-2 border-blue-200 bg-blue-50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs uppercase font-semibold text-blue-700 mb-1">Total Policies</div>
                  <div className="text-3xl font-bold text-blue-900">{analysisData.totalPolicies}</div>
                </div>
                <FileText className="h-10 w-10 text-blue-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 border-green-200 bg-green-50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs uppercase font-semibold text-green-700 mb-1">Avg Compliance</div>
                  <div className="text-3xl font-bold text-green-900">{analysisData.avgCompliance}%</div>
                </div>
                <TrendingUp className="h-10 w-10 text-green-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 border-purple-200 bg-purple-50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs uppercase font-semibold text-purple-700 mb-1">Total Budget</div>
                  <div className="text-2xl font-bold text-purple-900">
                    ${(analysisData.totalBudget / 1000000).toFixed(1)}M
                  </div>
                </div>
                <BarChart3 className="h-10 w-10 text-purple-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 border-orange-200 bg-orange-50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs uppercase font-semibold text-orange-700 mb-1">Categories</div>
                  <div className="text-3xl font-bold text-orange-900">
                    {Object.keys(analysisData.byCategory).length}
                  </div>
                </div>
                <Filter className="h-10 w-10 text-orange-400" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Statistics Overview */}
      {statistics && (
        <div>
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-ocean-primary" />
            Policy Statistics Overview
          </h3>
          
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card className="border-2 border-blue-200 bg-blue-50">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs uppercase font-semibold text-blue-700 mb-1">Total Policies</div>
                    <div className="text-3xl font-bold text-blue-900">{statistics.total_policies}</div>
                  </div>
                  <FileText className="h-10 w-10 text-blue-400" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-2 border-green-200 bg-green-50">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs uppercase font-semibold text-green-700 mb-1">Active Policies</div>
                    <div className="text-3xl font-bold text-green-900">
                      {statistics.by_status?.active || 0}
                    </div>
                  </div>
                  <CheckCircle className="h-10 w-10 text-green-400" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-2 border-yellow-200 bg-yellow-50">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs uppercase font-semibold text-yellow-700 mb-1">Under Review</div>
                    <div className="text-3xl font-bold text-yellow-900">
                      {statistics.by_status?.under_review || 0}
                    </div>
                  </div>
                  <Clock className="h-10 w-10 text-yellow-400" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-2 border-purple-200 bg-purple-50">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs uppercase font-semibold text-purple-700 mb-1">Avg Compliance</div>
                    <div className="text-3xl font-bold text-purple-900">
                      {statistics.average_compliance}%
                    </div>
                  </div>
                  <TrendingUp className="h-10 w-10 text-purple-400" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Policy Breakdown by Category */}
      {statistics && Object.keys(statistics.by_category).length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-4">Policies by Category</h3>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {Object.entries(statistics.by_category).map(([category, count]) => (
              <Card key={category}>
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <div className="font-medium">{category}</div>
                    <div className="text-sm text-muted-foreground">
                      {count} {count === 1 ? 'policy' : 'policies'}
                    </div>
                  </div>
                  <Badge variant="outline" className="text-lg">{count}</Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Policy Breakdown by Impact Level */}
      {statistics && Object.keys(statistics.by_impact_level).length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-4">Policies by Impact Level</h3>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            {Object.entries(statistics.by_impact_level).map(([level, count]) => (
              <Card key={level} className="border-2">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Badge variant="outline" className={`mb-2 ${getImpactColor(level)}`}>
                        {level?.toUpperCase() || 'UNKNOWN'}
                      </Badge>
                      <div className="text-2xl font-bold">{count}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Recent Policies */}
      <div>
        <h3 className="text-lg font-semibold mb-4">
          {activeFiltersCount > 0 ? 'Filtered Policies' : 'All Policies'}
        </h3>
        
        {loading ? (
          <div className="flex flex-col items-center justify-center p-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary mb-2" />
            <p className="text-muted-foreground">Loading policies...</p>
          </div>
        ) : filteredPolicies.length === 0 ? (
          <div className="text-center py-12 border rounded-lg">
            <FileText className="h-12 w-12 mx-auto text-muted-foreground/30 mb-4" />
            <h3 className="font-medium text-lg mb-2">No Policies Found</h3>
            <p className="text-muted-foreground">
              {activeFiltersCount > 0 ? 'Try adjusting your filters' : 'Start by creating your first marine policy'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredPolicies.map((policy) => (
              <Card 
                key={policy.id}
                className="hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => setSelectedPolicyForDetails(policy)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{policy.title}</CardTitle>
                      <CardDescription className="line-clamp-2 mt-1">
                        {policy.description}
                      </CardDescription>
                    </div>
                    <div className="flex flex-col gap-1">
                      <Badge className={getStatusColor(policy.status)}>
                        {policy.status.replace('_', ' ').toUpperCase()}
                      </Badge>
                      {policy.impact_level && (
                        <Badge variant="outline" className={getImpactColor(policy.impact_level)}>
                          {policy.impact_level.toUpperCase()} Impact
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-3">
                    <div>
                      <div className="text-muted-foreground">Category</div>
                      <div className="font-medium">{policy.category}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Compliance</div>
                      <div className="font-medium">{policy.compliance_rate}%</div>
                    </div>
                    {policy.budget_allocated && (
                      <div>
                        <div className="text-muted-foreground">Budget</div>
                        <div className="font-medium">${(policy.budget_allocated / 1000000).toFixed(1)}M</div>
                      </div>
                    )}
                    {policy.implementation_date && (
                      <div>
                        <div className="text-muted-foreground flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Implemented
                        </div>
                        <div className="font-medium">
                          {new Date(policy.implementation_date).toLocaleDateString()}
                        </div>
                      </div>
                    )}
                  </div>
                  {policy.tags && policy.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {policy.tags.slice(0, 5).map((tag, idx) => (
                        <Badge key={idx} variant="secondary" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Policy Details Modal */}
      {selectedPolicyForDetails && (
        <div 
          className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
          onClick={() => setSelectedPolicyForDetails(null)}
        >
          <Card 
            className="max-w-3xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-2xl mb-2">{selectedPolicyForDetails.title}</CardTitle>
                  <div className="flex gap-2">
                    <Badge variant="default">{selectedPolicyForDetails.status.replace('_', ' ').toUpperCase()}</Badge>
                    {selectedPolicyForDetails.impact_level && (
                      <Badge variant="outline">{selectedPolicyForDetails.impact_level.toUpperCase()} Impact</Badge>
                    )}
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setSelectedPolicyForDetails(null)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Description</h4>
                <p className="text-muted-foreground">{selectedPolicyForDetails.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold mb-1">Category</h4>
                  <p>{selectedPolicyForDetails.category}</p>
                </div>
                {selectedPolicyForDetails.target_region && (
                  <div>
                    <h4 className="font-semibold mb-1">Target Region</h4>
                    <p>{selectedPolicyForDetails.target_region}</p>
                  </div>
                )}
                {selectedPolicyForDetails.regulatory_body && (
                  <div>
                    <h4 className="font-semibold mb-1">Regulatory Body</h4>
                    <p>{selectedPolicyForDetails.regulatory_body}</p>
                  </div>
                )}
                <div>
                  <h4 className="font-semibold mb-1">Compliance Rate</h4>
                  <p>{selectedPolicyForDetails.compliance_rate}%</p>
                </div>
              </div>

              {selectedPolicyForDetails.enforcement_mechanism && (
                <div>
                  <h4 className="font-semibold mb-2">Enforcement Mechanism</h4>
                  <p className="text-muted-foreground">{selectedPolicyForDetails.enforcement_mechanism}</p>
                </div>
              )}

              {selectedPolicyForDetails.tags && selectedPolicyForDetails.tags.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-2">Tags</h4>
                  <div className="flex flex-wrap gap-1">
                    {selectedPolicyForDetails.tags.map((tag, idx) => (
                      <Badge key={idx} variant="secondary">{tag}</Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
