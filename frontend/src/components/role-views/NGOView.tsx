import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  MapPin, 
  AlertTriangle, 
  CheckCircle, 
  X, 
  Eye, 
  Users, 
  Filter,
  MoreHorizontal,
  Loader2,
  Search
} from 'lucide-react';
import { useAuth } from "@/hooks/useAuth";
import { usePollutionData } from "@/hooks/usePollutionData";
import { CloudinaryImage } from "@/components/ui/CloudinaryImage";
import { Separator } from "@/components/ui/separator";

export function NGOView() {
  const { profile } = useAuth();
  const { incidents, loading, error, usesMockData, updateIncidentStatus, fetchIncidents } = usePollutionData();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIncident, setSelectedIncident] = useState<any | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [validatorComment, setValidatorComment] = useState("");
  
  // Filter for pending incidents (those with status reported or undefined)
  const pendingIncidents = incidents.filter(incident => 
    !incident.status || incident.status === 'reported'
  );
  
  // Filter for validated incidents (accepted)
  const validatedIncidents = incidents.filter(incident => 
    incident.status === 'verified'
  );
  
  // Filter for rejected incidents
  const rejectedIncidents = incidents.filter(incident => 
    incident.status === 'rejected'
  );
  
  // Filter for incidents under investigation
  const investigatingIncidents = incidents.filter(incident => 
    incident.status === 'investigating'
  );
  
  // Search and filter functionality
  const filteredIncidents = incidents.filter(incident => {
    const searchTerms = searchQuery.toLowerCase().trim();
    if (!searchTerms) return true;
    
    return (
      (incident.name?.toLowerCase().includes(searchTerms)) ||
      (incident.title?.toLowerCase().includes(searchTerms)) ||
      (incident.description?.toLowerCase().includes(searchTerms)) ||
      (incident.incident_class?.toLowerCase().includes(searchTerms))
    );
  });
  
  // Helper function to format coordinates for display
  const formatCoordinates = (lat?: number, lng?: number) => {
    if (lat === undefined || lng === undefined) return 'Location unavailable';
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  };
  
  // Handle status update for an incident
  const handleStatusUpdate = async (incidentId: string, newStatus: 'validated' | 'rejected' | 'investigating') => {
    setIsUpdatingStatus(true);
    try {
      // Pass the comment if it's not empty
      const comment = validatorComment.trim() ? validatorComment : undefined;
      const success = await updateIncidentStatus(incidentId, newStatus, comment);
      if (success) {
        // Reset comment but keep modal open so user can see the updated status
        setValidatorComment("");
        // Update the selected incident's status locally for immediate feedback
        if (selectedIncident) {
          setSelectedIncident({
            ...selectedIncident,
            status: newStatus === 'validated' ? 'verified' : newStatus,
            validator_comment: comment
          });
        }
      }
    } catch (error) {
      console.error("Failed to update incident status:", error);
    } finally {
      setIsUpdatingStatus(false);
    }
  };
  
  // Get severity badge
  const getSeverityBadge = (severity?: string) => {
    if (!severity) return <Badge variant="outline">Unknown</Badge>;
    
    switch (severity.toLowerCase()) {
      case 'critical':
        return <Badge variant="destructive">Critical</Badge>;
      case 'high':
        return <Badge variant="destructive" className="bg-red-500">High</Badge>;
      case 'medium':
        return <Badge variant="default" className="bg-yellow-500">Medium</Badge>;
      case 'low':
        return <Badge variant="outline" className="border-yellow-500 text-yellow-600">Low</Badge>;
      default:
        return <Badge variant="outline">{severity}</Badge>;
    }
  };
  
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-ocean-primary" />
                Incidents Validation Dashboard
              </CardTitle>
              <CardDescription className="mt-1">
                Review and validate pollution incidents reported by citizens
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        
        {/* Error and mock data alerts */}
        {error && (
          <Alert className="mx-6 bg-red-50 border-red-200">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">
              {error}
            </AlertDescription>
          </Alert>
        )}
        {usesMockData && (
          <Alert className="mx-6 bg-yellow-50 border-yellow-200">
            <AlertTriangle className="h-4 w-4 text-yellow-600" />
            <AlertDescription className="text-yellow-800">
              Using demo data - database connection unavailable. Your validation actions will not be saved to the server.
            </AlertDescription>
          </Alert>
        )}
        
        <CardContent>
          {/* Search and filters */}
          <div className="flex items-center space-x-2 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search incidents..."
                className="pl-8"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" className="shrink-0">
                  <Filter className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setSearchQuery('')}>
                  All Incidents
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSearchQuery('plastic')}>
                  Plastic Pollution
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSearchQuery('oil')}>
                  Oil Spills
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSearchQuery('chemical')}>
                  Chemical Pollution
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant="ghost" size="sm" onClick={() => fetchIncidents()}>
              Refresh
            </Button>
          </div>

          {/* Statistics Dashboard - Always visible at the top */}
          <div className="mb-8">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-ocean-primary" />
              Incident Statistics
            </h3>
            <div className="grid gap-4 grid-cols-4">
              <Card className="border-2 border-yellow-200 bg-yellow-50">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs uppercase font-semibold text-yellow-700 mb-1">Pending Validation</div>
                      <div className="text-3xl font-bold text-yellow-900">{pendingIncidents.length}</div>
                      <p className="text-xs text-yellow-600 mt-1">Awaiting review</p>
                    </div>
                    <AlertTriangle className="h-10 w-10 text-yellow-400" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-2 border-green-200 bg-green-50">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs uppercase font-semibold text-green-700 mb-1">Accepted</div>
                      <div className="text-3xl font-bold text-green-900">{validatedIncidents.length}</div>
                      <p className="text-xs text-green-600 mt-1">Validated incidents</p>
                    </div>
                    <CheckCircle className="h-10 w-10 text-green-400" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-2 border-red-200 bg-red-50">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs uppercase font-semibold text-red-700 mb-1">Rejected</div>
                      <div className="text-3xl font-bold text-red-900">{rejectedIncidents.length}</div>
                      <p className="text-xs text-red-600 mt-1">Not validated</p>
                    </div>
                    <X className="h-10 w-10 text-red-400" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-2 border-blue-200 bg-blue-50">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs uppercase font-semibold text-blue-700 mb-1">Investigating</div>
                      <div className="text-3xl font-bold text-blue-900">{investigatingIncidents.length}</div>
                      <p className="text-xs text-blue-600 mt-1">Under review</p>
                    </div>
                    <Eye className="h-10 w-10 text-blue-400" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Loading state */}
          {loading ? (
            <div className="flex flex-col items-center justify-center p-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary mb-2" />
              <p className="text-muted-foreground">Loading incident data...</p>
            </div>
          ) : filteredIncidents.length === 0 ? (
            <div className="text-center py-12 border rounded-lg">
              <Users className="h-12 w-12 mx-auto text-muted-foreground/30 mb-4" />
              <h3 className="font-medium text-lg mb-2">No Incidents Found</h3>
              <p className="text-muted-foreground mb-4">There are no incidents matching your search criteria.</p>
              <Button variant="outline" onClick={() => setSearchQuery('')}>Clear Search</Button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredIncidents.map((incident) => (
                <div key={incident.id} className="border rounded-lg p-4 hover:bg-muted/50 transition-colors">
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-medium">{incident.name || incident.title || incident.description.substring(0, 30) + '...'}</h3>
                        {incident.status === 'verified' && (
                          <Badge variant="default" className="bg-green-600">Accepted</Badge>
                        )}
                        {incident.status === 'rejected' && (
                          <Badge variant="destructive" className="bg-red-600">Rejected</Badge>
                        )}
                        {incident.status === 'investigating' && (
                          <Badge variant="outline" className="border-yellow-500 text-yellow-600">Investigating</Badge>
                        )}
                        {(!incident.status || incident.status === 'reported') && (
                          <Badge variant="outline" className="border-yellow-500 text-yellow-600">Pending</Badge>
                        )}
                      </div>
                      <div className="flex items-center text-sm text-muted-foreground gap-2">
                        <MapPin className="h-3 w-3" /> 
                        {formatCoordinates(incident.latitude, incident.longitude)}
                        <span>•</span>
                        <span>{new Date(incident.created_at).toLocaleDateString()}</span>
                      </div>
                      <div className="text-sm">
                        <span className="font-medium">Type:</span> {incident.incident_class || 'Unknown'}
                        <span className="ml-3 font-medium">Severity:</span> {getSeverityBadge(incident.severity)}
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                        {incident.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {/* Always show Details button - validator must open modal to review and add comments */}
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => {
                          setSelectedIncident(incident);
                          setValidatorComment(""); // Reset comment when opening a new incident
                          setIsDetailModalOpen(true);
                        }}
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        Review & Decide
                      </Button>
                    </div>
                  </div>
                  
                  {/* Show image thumbnail if available */}
                  {incident.image_path && (
                    <div className="mt-3 flex justify-start">
                      <div 
                        className="relative cursor-pointer h-20 w-20 rounded-md overflow-hidden"
                        onClick={() => {
                          setSelectedIncident(incident);
                          setValidatorComment(""); // Reset comment when opening a new incident
                          setIsDetailModalOpen(true);
                        }}
                      >
                        <CloudinaryImage
                          src={incident.image_path}
                          alt={incident.name || "Incident image"}
                          width={80}
                          height={80}
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                          <Eye className="h-6 w-6 text-white" />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      
      {/* Incident detail modal */}
      {selectedIncident && (
        <Dialog open={isDetailModalOpen} onOpenChange={setIsDetailModalOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
            <DialogHeader>
              <DialogTitle>Incident Details</DialogTitle>
              <DialogDescription>
                Review the complete information about this incident
              </DialogDescription>
            </DialogHeader>
            
            {/* Scrollable content area */}
            <div className="overflow-y-auto flex-1 pr-2" style={{ maxHeight: 'calc(90vh - 200px)' }}>
              {/* Images (if available) */}
              {selectedIncident.image_path && (
                <div className="space-y-2 mb-4">
                  <div className="text-sm text-muted-foreground font-medium">Original Image</div>
                  <div className="w-full h-64 rounded-md overflow-hidden border">
                    <CloudinaryImage 
                      src={selectedIncident.image_path}
                      alt={selectedIncident.name || "Incident image"}
                      className="w-full h-full object-contain bg-gray-50"
                    />
                  </div>
                  
                  {selectedIncident.annotated_image_path && (
                    <>
                      <div className="text-sm text-muted-foreground font-medium mt-4">AI Analyzed Image</div>
                      <div className="w-full h-64 rounded-md overflow-hidden border">
                        <CloudinaryImage 
                          src={selectedIncident.annotated_image_path}
                          alt="AI analyzed image"
                          className="w-full h-full object-contain bg-gray-50"
                        />
                      </div>
                    </>
                  )}
                </div>
              )}
              
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-lg">{selectedIncident.name || selectedIncident.title || "Untitled Incident"}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    {getSeverityBadge(selectedIncident.severity)}
                    {selectedIncident.status === 'verified' && (
                      <Badge variant="default" className="bg-green-600">Validated</Badge>
                    )}
                    {selectedIncident.status === 'investigating' && (
                      <Badge variant="outline" className="border-yellow-500 text-yellow-600">Investigating</Badge>
                    )}
                  </div>
                </div>
                
                <p className="text-sm">{selectedIncident.description}</p>
                
                <Separator />
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-muted-foreground">Reported On</div>
                    <div>{new Date(selectedIncident.created_at).toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Coordinates</div>
                    <div>{formatCoordinates(selectedIncident.latitude, selectedIncident.longitude)}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Classification</div>
                    <div>{selectedIncident.incident_class}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Reporter ID</div>
                    <div>{selectedIncident.reporter_id}</div>
                  </div>
                </div>
                
                {/* Show object detection results if available */}
                {selectedIncident.detection_results && selectedIncident.detection_results.length > 0 && (
                  <div className="mt-4">
                    <div className="text-muted-foreground mb-1">AI Detection Results</div>
                    <div className="flex flex-wrap gap-2">
                      {selectedIncident.detection_results.map((result, index) => (
                        <Badge key={index} variant="outline" className="bg-blue-50">
                          {result.class} ({Math.round(result.confidence * 100)}%)
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Show existing validator comment if present */}
                {selectedIncident.validator_comment && (
                  <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
                    <div className="text-sm font-medium text-blue-900 mb-1">Validator Comment</div>
                    <p className="text-sm text-blue-800">{selectedIncident.validator_comment}</p>
                  </div>
                )}
              </div>
              
              {/* Comment field for validators - shown for pending incidents */}
              {(!selectedIncident.status || selectedIncident.status === 'reported' || selectedIncident.status === 'investigating') && (
                <div className="space-y-2 mt-6 p-4 bg-blue-50 border-2 border-blue-200 rounded-lg">
                  <div className="text-sm font-semibold text-blue-900 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" />
                    Add Your Comment (Optional but Recommended)
                  </div>
                  <Textarea
                    className="h-24 resize-none bg-white"
                    placeholder="Provide feedback, explanation, or additional information about your decision. This will be visible to the citizen who reported the incident..."
                    value={validatorComment}
                    onChange={(e) => setValidatorComment(e.target.value)}
                  />
                  <p className="text-xs text-blue-700">
                    💡 Adding a comment helps citizens understand your decision and improves transparency.
                  </p>
                </div>
              )}
            </div>
            
            <DialogFooter className="mt-4">
              {(!selectedIncident.status || selectedIncident.status === 'reported') && (
                <div className="flex gap-2">
                  <Button 
                    variant="default"
                    className="bg-green-600 hover:bg-green-700"
                    onClick={() => handleStatusUpdate(selectedIncident.id, 'validated')}
                    disabled={isUpdatingStatus}
                  >
                    {isUpdatingStatus ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <CheckCircle className="h-4 w-4 mr-1" />}
                    Validate
                  </Button>
                  <Button 
                    variant="outline"
                    onClick={() => handleStatusUpdate(selectedIncident.id, 'investigating')}
                    disabled={isUpdatingStatus}
                    className="border-yellow-500 text-yellow-600 hover:bg-yellow-50"
                  >
                    Mark for Investigation
                  </Button>
                  <Button 
                    variant="destructive"
                    onClick={() => handleStatusUpdate(selectedIncident.id, 'rejected')}
                    disabled={isUpdatingStatus}
                  >
                    <X className="h-4 w-4 mr-1" />
                    Reject
                  </Button>
                </div>
              )}
              {selectedIncident.status === 'investigating' && (
                <div className="flex gap-2">
                  <Button 
                    variant="default"
                    className="bg-green-600 hover:bg-green-700"
                    onClick={() => handleStatusUpdate(selectedIncident.id, 'validated')}
                    disabled={isUpdatingStatus}
                  >
                    Complete Investigation & Validate
                  </Button>
                  <Button 
                    variant="destructive"
                    onClick={() => handleStatusUpdate(selectedIncident.id, 'rejected')}
                    disabled={isUpdatingStatus}
                  >
                    Reject After Investigation
                  </Button>
                </div>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

export default NGOView;