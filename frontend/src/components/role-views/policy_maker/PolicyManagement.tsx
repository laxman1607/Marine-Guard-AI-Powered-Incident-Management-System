import { useState } from 'react';
import { usePolicyData, Policy } from '@/hooks/usePolicyData';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Plus, 
  Edit, 
  Trash2, 
  Loader2, 
  AlertTriangle,
  FileText,
  Search,
  Calendar
} from 'lucide-react';

export default function PolicyManagement() {
  const { policies, loading, error, createPolicy, updatePolicy, deletePolicy } = usePolicyData();
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedPolicy, setSelectedPolicy] = useState<Policy | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    status: 'draft',
    implementation_date: '',
    target_region: '',
    impact_level: '',
    regulatory_body: '',
    compliance_rate: 0,
    budget_allocated: 0,
    enforcement_mechanism: '',
    tags: '',
  });

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      category: '',
      status: 'draft',
      implementation_date: '',
      target_region: '',
      impact_level: '',
      regulatory_body: '',
      compliance_rate: 0,
      budget_allocated: 0,
      enforcement_mechanism: '',
      tags: '',
    });
    setFormError(null);
  };

  const handleCreateClick = () => {
    resetForm();
    setIsCreateModalOpen(true);
  };

  const handleEditClick = (policy: Policy) => {
    setSelectedPolicy(policy);
    setFormData({
      title: policy.title,
      description: policy.description,
      category: policy.category,
      status: policy.status,
      implementation_date: policy.implementation_date ? policy.implementation_date.split('T')[0] : '',
      target_region: policy.target_region || '',
      impact_level: policy.impact_level || '',
      regulatory_body: policy.regulatory_body || '',
      compliance_rate: policy.compliance_rate || 0,
      budget_allocated: policy.budget_allocated || 0,
      enforcement_mechanism: policy.enforcement_mechanism || '',
      tags: policy.tags?.join(', ') || '',
    });
    setIsEditModalOpen(true);
  };

  const handleDeleteClick = (policy: Policy) => {
    setSelectedPolicy(policy);
    setIsDeleteDialogOpen(true);
  };

  const handleSubmitCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFormError(null);

    try {
      const policyData: any = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        status: formData.status,
        compliance_rate: formData.compliance_rate,
        tags: formData.tags.split(',').map(t => t.trim()).filter(t => t),
        related_policies: [],
      };

      if (formData.implementation_date) {
        policyData.implementation_date = new Date(formData.implementation_date).toISOString();
      }
      if (formData.target_region) policyData.target_region = formData.target_region;
      if (formData.impact_level) policyData.impact_level = formData.impact_level;
      if (formData.regulatory_body) policyData.regulatory_body = formData.regulatory_body;
      if (formData.budget_allocated) policyData.budget_allocated = formData.budget_allocated;
      if (formData.enforcement_mechanism) policyData.enforcement_mechanism = formData.enforcement_mechanism;

      await createPolicy(policyData);
      setIsCreateModalOpen(false);
      resetForm();
    } catch (err: any) {
      setFormError(err.message || 'Failed to create policy');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPolicy) return;

    setIsSubmitting(true);
    setFormError(null);

    try {
      const updates: any = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        status: formData.status,
        compliance_rate: formData.compliance_rate,
        tags: formData.tags.split(',').map(t => t.trim()).filter(t => t),
      };

      if (formData.implementation_date) {
        updates.implementation_date = new Date(formData.implementation_date).toISOString();
      }
      if (formData.target_region) updates.target_region = formData.target_region;
      if (formData.impact_level) updates.impact_level = formData.impact_level;
      if (formData.regulatory_body) updates.regulatory_body = formData.regulatory_body;
      if (formData.budget_allocated) updates.budget_allocated = formData.budget_allocated;
      if (formData.enforcement_mechanism) updates.enforcement_mechanism = formData.enforcement_mechanism;

      await updatePolicy(selectedPolicy.id, updates);
      setIsEditModalOpen(false);
      setSelectedPolicy(null);
      resetForm();
    } catch (err: any) {
      setFormError(err.message || 'Failed to update policy');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedPolicy) return;

    setIsSubmitting(true);
    try {
      await deletePolicy(selectedPolicy.id);
      setIsDeleteDialogOpen(false);
      setSelectedPolicy(null);
    } catch (err: any) {
      alert(`Failed to delete policy: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredPolicies = policies.filter(policy => {
    const searchTerms = searchQuery.toLowerCase().trim();
    if (!searchTerms) return true;
    
    return (
      policy.title.toLowerCase().includes(searchTerms) ||
      policy.description.toLowerCase().includes(searchTerms) ||
      policy.category.toLowerCase().includes(searchTerms) ||
      policy.tags?.some(tag => tag.toLowerCase().includes(searchTerms))
    );
  });

  // Render the form content directly to avoid re-creating component on each render
  const renderPolicyForm = () => (
    <form onSubmit={isCreateModalOpen ? handleSubmitCreate : handleSubmitEdit} className="space-y-4">
      {formError && (
        <Alert className="bg-red-50 border-red-200">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">{formError}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4">
        <div>
          <Label htmlFor="title">Policy Title *</Label>
          <Input
            id="title"
            value={formData.title}
            onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
            required
            placeholder="Enter policy title"
          />
        </div>

        <div>
          <Label htmlFor="description">Description *</Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
            required
            rows={4}
            placeholder="Detailed policy description"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="category">Category *</Label>
            <Select value={formData.category} onValueChange={(value) => setFormData(prev => ({ ...prev, category: value }))}>
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Marine Conservation">Marine Conservation</SelectItem>
                <SelectItem value="Pollution Control">Pollution Control</SelectItem>
                <SelectItem value="Fisheries Management">Fisheries Management</SelectItem>
                <SelectItem value="Climate Change">Climate Change</SelectItem>
                <SelectItem value="Coastal Management">Coastal Management</SelectItem>
                <SelectItem value="Wildlife Protection">Wildlife Protection</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="status">Status *</Label>
            <Select value={formData.status} onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}>
              <SelectTrigger>
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="under_review">Under Review</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="implemented">Implemented</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="impact_level">Impact Level</Label>
            <Select value={formData.impact_level} onValueChange={(value) => setFormData(prev => ({ ...prev, impact_level: value }))}>
              <SelectTrigger>
                <SelectValue placeholder="Select impact level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="implementation_date">Implementation Date</Label>
            <Input
              id="implementation_date"
              type="date"
              value={formData.implementation_date}
              onChange={(e) => setFormData(prev => ({ ...prev, implementation_date: e.target.value }))}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="target_region">Target Region</Label>
            <Input
              id="target_region"
              value={formData.target_region}
              onChange={(e) => setFormData(prev => ({ ...prev, target_region: e.target.value }))}
              placeholder="e.g., Pacific Coast"
            />
          </div>

          <div>
            <Label htmlFor="regulatory_body">Regulatory Body</Label>
            <Input
              id="regulatory_body"
              value={formData.regulatory_body}
              onChange={(e) => setFormData(prev => ({ ...prev, regulatory_body: e.target.value }))}
              placeholder="e.g., EPA, NOAA"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="compliance_rate">Compliance Rate (%)</Label>
            <Input
              id="compliance_rate"
              type="number"
              min="0"
              max="100"
              step="0.1"
              value={formData.compliance_rate}
              onChange={(e) => setFormData(prev => ({ ...prev, compliance_rate: parseFloat(e.target.value) || 0 }))}
            />
          </div>

          <div>
            <Label htmlFor="budget_allocated">Budget Allocated ($)</Label>
            <Input
              id="budget_allocated"
              type="number"
              min="0"
              value={formData.budget_allocated}
              onChange={(e) => setFormData(prev => ({ ...prev, budget_allocated: parseFloat(e.target.value) || 0 }))}
            />
          </div>
        </div>

        <div>
          <Label htmlFor="enforcement_mechanism">Enforcement Mechanism</Label>
          <Textarea
            id="enforcement_mechanism"
            value={formData.enforcement_mechanism}
            onChange={(e) => setFormData(prev => ({ ...prev, enforcement_mechanism: e.target.value }))}
            rows={2}
            placeholder="Describe enforcement methods"
          />
        </div>

        <div>
          <Label htmlFor="tags">Tags (comma-separated)</Label>
          <Input
            id="tags"
            value={formData.tags}
            onChange={(e) => setFormData(prev => ({ ...prev, tags: e.target.value }))}
            placeholder="e.g., ocean, protection, sustainability"
          />
        </div>
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            isCreateModalOpen ? setIsCreateModalOpen(false) : setIsEditModalOpen(false);
            resetForm();
          }}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isCreateModalOpen ? 'Create Policy' : 'Update Policy'}
        </Button>
      </DialogFooter>
    </form>
  );

  return (
    <div className="space-y-6">
      {error && (
        <Alert className="bg-red-50 border-red-200">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">{error}</AlertDescription>
        </Alert>
      )}

      {/* Header with Search and Create */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search policies..."
            className="pl-8"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <Button onClick={handleCreateClick} className="gap-2">
          <Plus className="h-4 w-4" />
          Create Policy
        </Button>
      </div>

      {/* Policies List */}
      {loading && policies.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary mb-2" />
          <p className="text-muted-foreground">Loading policies...</p>
        </div>
      ) : filteredPolicies.length === 0 ? (
        <div className="text-center py-12 border rounded-lg">
          <FileText className="h-12 w-12 mx-auto text-muted-foreground/30 mb-4" />
          <h3 className="font-medium text-lg mb-2">No Policies Found</h3>
          <p className="text-muted-foreground mb-4">
            {searchQuery ? 'Try adjusting your search criteria' : 'Create your first policy to get started'}
          </p>
          {!searchQuery && (
            <Button onClick={handleCreateClick}>
              <Plus className="h-4 w-4 mr-2" />
              Create Policy
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPolicies.map((policy) => (
            <Card key={policy.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <CardTitle className="text-lg">{policy.title}</CardTitle>
                      <Badge variant={policy.status === 'active' ? 'default' : 'secondary'}>
                        {policy.status.replace('_', ' ').toUpperCase()}
                      </Badge>
                      {policy.impact_level && (
                        <Badge variant="outline">
                          {policy.impact_level.toUpperCase()} Impact
                        </Badge>
                      )}
                    </div>
                    <CardDescription className="line-clamp-2">
                      {policy.description}
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditClick(policy)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteClick(policy)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <div className="text-muted-foreground">Category</div>
                    <div className="font-medium">{policy.category}</div>
                  </div>
                  {policy.target_region && (
                    <div>
                      <div className="text-muted-foreground">Region</div>
                      <div className="font-medium">{policy.target_region}</div>
                    </div>
                  )}
                  <div>
                    <div className="text-muted-foreground">Compliance</div>
                    <div className="font-medium">{policy.compliance_rate}%</div>
                  </div>
                  {policy.implementation_date && (
                    <div>
                      <div className="text-muted-foreground flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        Implementation
                      </div>
                      <div className="font-medium">
                        {new Date(policy.implementation_date).toLocaleDateString()}
                      </div>
                    </div>
                  )}
                </div>
                {policy.tags && policy.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-3">
                    {policy.tags.map((tag, idx) => (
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

      {/* Create Modal */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Policy</DialogTitle>
            <DialogDescription>
              Add a new marine conservation policy to the system
            </DialogDescription>
          </DialogHeader>
          {renderPolicyForm()}
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Policy</DialogTitle>
            <DialogDescription>
              Update policy information
            </DialogDescription>
          </DialogHeader>
          {renderPolicyForm()}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Policy?</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{selectedPolicy?.title}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsDeleteDialogOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isSubmitting}
            >
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
