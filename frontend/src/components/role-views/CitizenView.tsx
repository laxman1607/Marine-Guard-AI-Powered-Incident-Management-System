import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Camera, FileText, MapPin, Waves, Shield, History, ArrowRight, Loader2, AlertTriangle, Eye } from 'lucide-react';
import heroImage from "@/assets/hero-ocean-monitoring.jpg";
import { useAuth } from "@/hooks/useAuth";
import { usePollutionData } from "@/hooks/usePollutionData";
import { CloudinaryImage } from "@/components/ui/CloudinaryImage";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function CitizenView() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [activeSection, setActiveSection] = useState(() => {
    // Check if there's a URL parameter indicating we should show reports
    const params = new URLSearchParams(window.location.search);
    return params.get('tab') === 'reports' ? 'reports' : 'welcome';
  });
  const { incidents, loading, error, usesMockData, fetchIncidents } = usePollutionData();
  const [selectedIncident, setSelectedIncident] = useState<any | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Map backend status values to frontend badge labels
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'reported':
        return <Badge variant="secondary">Processing</Badge>;
      case 'verified':
      case 'validated':
        return <Badge variant="default" className="bg-green-600">Validated</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      case 'investigating':
        return <Badge variant="outline" className="border-yellow-500 text-yellow-600">Investigating</Badge>;
      case 'resolved':
        return <Badge variant="outline" className="border-green-500 text-green-600">Resolved</Badge>;
      default:
        return <Badge>Unknown</Badge>;
    }
  };
  
  // Filter incidents to only show the current user's reports
  const userReports = incidents.filter(incident => incident.reporter_id === profile?.id);

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <div className="relative h-[300px] overflow-hidden rounded-xl">
        <img
          src={heroImage}
          alt="Marine Conservation"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-primary/80 via-primary/60 to-transparent" />
        <div className="absolute inset-0 flex items-center">
          <div className="text-primary-foreground max-w-2xl px-8">
            <h1 className="text-3xl font-bold mb-3">Welcome, {profile?.display_name || 'Citizen'}</h1>
            <p className="text-lg mb-6 opacity-90">
              Help protect our oceans by reporting marine pollution incidents
            </p>
            <Button size="lg" onClick={() => navigate('/report')} className="gap-2">
              <Shield className="w-5 h-5" />
              Report New Incident
            </Button>
          </div>
        </div>
      </div>

      <Tabs value={activeSection} onValueChange={setActiveSection} className="space-y-6">
        <TabsList>
          <TabsTrigger value="welcome" className="gap-2">
            <Waves className="h-4 w-4" /> 
            Welcome
          </TabsTrigger>
          <TabsTrigger value="reports" className="gap-2">
            <History className="h-4 w-4" />
            My Reports
          </TabsTrigger>
        </TabsList>

        <TabsContent value="welcome">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Quick Report Card */}
            <Card className="md:col-span-2 shadow-md border-ocean-primary/20 bg-gradient-to-br from-background to-ocean-light/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-ocean-primary" />
                  Quick Report
                </CardTitle>
                <CardDescription>
                  See something concerning? Report a marine incident in a few simple steps.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-background rounded-lg border border-border flex items-center gap-4">
                    <div className="rounded-full bg-ocean-primary/10 p-3">
                      <Camera className="h-5 w-5 text-ocean-primary" />
                    </div>
                    <div>
                      <h3 className="font-medium">Photo Evidence</h3>
                      <p className="text-sm text-muted-foreground">Upload photos of the pollution incident</p>
                    </div>
                  </div>
                  <div className="p-4 bg-background rounded-lg border border-border flex items-center gap-4">
                    <div className="rounded-full bg-ocean-primary/10 p-3">
                      <FileText className="h-5 w-5 text-ocean-primary" />
                    </div>
                    <div>
                      <h3 className="font-medium">Description</h3>
                      <p className="text-sm text-muted-foreground">Provide details about what you've observed</p>
                    </div>
                  </div>
                  <div className="p-4 bg-background rounded-lg border border-border flex items-center gap-4">
                    <div className="rounded-full bg-ocean-primary/10 p-3">
                      <MapPin className="h-5 w-5 text-ocean-primary" />
                    </div>
                    <div>
                      <h3 className="font-medium">Location</h3>
                      <p className="text-sm text-muted-foreground">Mark the exact location of the incident</p>
                    </div>
                  </div>
                  <div className="p-4 bg-background rounded-lg border border-border flex items-center gap-4">
                    <div className="rounded-full bg-ocean-primary/10 p-3">
                      <Shield className="h-5 w-5 text-ocean-primary" />
                    </div>
                    <div>
                      <h3 className="font-medium">AI Analysis</h3>
                      <p className="text-sm text-muted-foreground">Our AI will classify the pollution type</p>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button onClick={() => navigate('/report')} className="gap-2">
                    Start Reporting <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Information Card */}
            <Card className="shadow-md">
              <CardHeader>
                <CardTitle className="text-lg">Your Impact</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <Alert className="bg-ocean-primary/10 border-ocean-primary/30">
                  <AlertDescription className="text-sm">
                    Citizens like you have helped identify over 1,200 pollution incidents this year!
                  </AlertDescription>
                </Alert>

                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span>Reports validated:</span>
                    <span className="font-medium">87%</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Reports leading to action:</span>
                    <span className="font-medium">64%</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Cleanup efforts initiated:</span>
                    <span className="font-medium">320</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-border">
                  <Button variant="outline" className="w-full" onClick={() => setActiveSection('reports')}>
                    View My Reports
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* How It Works Section */}
          <div className="mt-8">
            <h2 className="text-2xl font-bold mb-6">How It Works</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card className="bg-background">
                <CardContent className="pt-6">
                  <div className="rounded-full bg-ocean-primary/10 w-10 h-10 flex items-center justify-center mb-4">
                    <span className="font-bold text-ocean-primary">1</span>
                  </div>
                  <h3 className="font-medium mb-2">Report Incident</h3>
                  <p className="text-sm text-muted-foreground">
                    Submit detailed information about the marine pollution you've observed
                  </p>
                </CardContent>
              </Card>
              
              <Card className="bg-background">
                <CardContent className="pt-6">
                  <div className="rounded-full bg-ocean-primary/10 w-10 h-10 flex items-center justify-center mb-4">
                    <span className="font-bold text-ocean-primary">2</span>
                  </div>
                  <h3 className="font-medium mb-2">AI Classification</h3>
                  <p className="text-sm text-muted-foreground">
                    Our machine learning models analyze and classify the incident type and severity
                  </p>
                </CardContent>
              </Card>
              
              <Card className="bg-background">
                <CardContent className="pt-6">
                  <div className="rounded-full bg-ocean-primary/10 w-10 h-10 flex items-center justify-center mb-4">
                    <span className="font-bold text-ocean-primary">3</span>
                  </div>
                  <h3 className="font-medium mb-2">NGO Validation</h3>
                  <p className="text-sm text-muted-foreground">
                    Environmental organizations validate the reports and assess impact
                  </p>
                </CardContent>
              </Card>
              
              <Card className="bg-background">
                <CardContent className="pt-6">
                  <div className="rounded-full bg-ocean-primary/10 w-10 h-10 flex items-center justify-center mb-4">
                    <span className="font-bold text-ocean-primary">4</span>
                  </div>
                  <h3 className="font-medium mb-2">Action Taken</h3>
                  <p className="text-sm text-muted-foreground">
                    Authorities are notified and appropriate cleanup or preventive actions initiated
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="reports">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5 text-ocean-primary" />
                My Reported Incidents
              </CardTitle>
              <CardDescription>
                Track the status of pollution incidents you've reported
              </CardDescription>
            </CardHeader>
            {usesMockData && (
              <Alert className="mx-6 bg-yellow-50 border-yellow-200">
                <AlertTriangle className="h-4 w-4 text-yellow-600" />
                <AlertDescription className="text-yellow-800">
                  Using demo data - database connection unavailable. Your reports will be saved locally.
                </AlertDescription>
              </Alert>
            )}
            <CardContent>
              {loading ? (
                <div className="flex justify-center items-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-ocean-primary" />
                  <span className="ml-2">Loading your reports...</span>
                </div>
              ) : error ? (
                <div className="text-center py-12">
                  <AlertTriangle className="h-12 w-12 mx-auto text-red-500 mb-4" />
                  <h3 className="font-medium text-lg mb-2">Error Loading Reports</h3>
                  <p className="text-muted-foreground mb-6">{error}</p>
                  <Button onClick={() => fetchIncidents()}>Try Again</Button>
                </div>
              ) : userReports.length > 0 ? (
                <div className="space-y-4">
                  {userReports.map((report) => (
                    <div key={report.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="space-y-1 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-medium">{report.title || report.name || "Untitled Incident"}</h3>
                          {report.image_path && (
                            <div 
                              className="h-5 w-5 rounded-full bg-ocean-primary/10 flex items-center justify-center cursor-pointer"
                              onClick={() => {
                                setSelectedIncident(report);
                                setIsDetailModalOpen(true);
                              }}
                            >
                              <Camera className="h-3 w-3 text-ocean-primary" />
                            </div>
                          )}
                        </div>
                        <div className="flex items-center text-sm text-muted-foreground gap-2">
                          <MapPin className="h-3 w-3" /> 
                          {report.latitude && report.longitude ? `${report.latitude.toFixed(4)}, ${report.longitude.toFixed(4)}` : 'Location unavailable'}
                          <span>•</span>
                          <span>{new Date(report.created_at).toLocaleDateString()}</span>
                        </div>
                        <div className="text-sm">
                          <span className="font-medium">Type:</span> {report.incident_class || report.pollution_type || 'Unknown'}
                          <span className="ml-3 font-medium">Severity:</span> {report.severity || 'Unknown'}
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        {getStatusBadge(report.status || 'reported')}
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => {
                            setSelectedIncident(report);
                            setIsDetailModalOpen(true);
                          }}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}

                  <div className="flex justify-end mt-4">
                    <Button variant="outline" onClick={() => navigate('/report')}>
                      Report New Incident
                    </Button>
                  </div>
                  
                  {/* Incident detail modal */}
                  {selectedIncident && (
                    <Dialog open={isDetailModalOpen} onOpenChange={setIsDetailModalOpen}>
                      <DialogContent className="max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
                        <DialogHeader>
                          <DialogTitle>Incident Details</DialogTitle>
                          <DialogDescription>
                            Information about your reported incident
                          </DialogDescription>
                        </DialogHeader>
                        
                        {/* Scrollable content area */}
                        <div className="overflow-y-auto flex-1 pr-2" style={{ maxHeight: 'calc(90vh - 150px)' }}>
                          {/* Images (if available) */}
                          {selectedIncident.image_path && (
                            <div className="space-y-2 mb-4">
                              {/* Show the annotated image if available, otherwise show the original */}
                              {selectedIncident.annotated_image_path ? (
                                <div className="space-y-2">
                                  <div className="w-full h-64 rounded-md overflow-hidden border">
                                    <CloudinaryImage 
                                      src={selectedIncident.annotated_image_path}
                                      alt="AI analyzed image"
                                      className="w-full h-full object-contain bg-gray-50"
                                    />
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    This image has been analyzed by AI to detect pollution objects
                                  </div>
                                </div>
                              ) : (
                                <div className="w-full h-64 rounded-md overflow-hidden border">
                                  <CloudinaryImage 
                                    src={selectedIncident.image_path}
                                    alt={selectedIncident.name || "Incident image"}
                                    className="w-full h-full object-contain bg-gray-50"
                                  />
                                </div>
                              )}
                            </div>
                          )}
                          
                          <div className="space-y-4">
                            <div>
                              <h3 className="font-semibold text-lg">{selectedIncident.name || selectedIncident.title || "Untitled Incident"}</h3>
                              <div className="flex items-center gap-2 mt-1">
                                {getStatusBadge(selectedIncident.status || 'reported')}
                              </div>
                            </div>
                            
                            <p className="text-sm">{selectedIncident.description}</p>
                            
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div>
                                <div className="text-muted-foreground">Reported On</div>
                                <div>{new Date(selectedIncident.created_at).toLocaleString()}</div>
                              </div>
                              <div>
                                <div className="text-muted-foreground">Coordinates</div>
                                <div>
                                  {selectedIncident.latitude && selectedIncident.longitude 
                                    ? `${selectedIncident.latitude.toFixed(4)}, ${selectedIncident.longitude.toFixed(4)}` 
                                    : 'Location unavailable'}
                                </div>
                              </div>
                              <div>
                                <div className="text-muted-foreground">Classification</div>
                                <div>{selectedIncident.incident_class || selectedIncident.pollution_type || 'Unknown'}</div>
                              </div>
                              <div>
                                <div className="text-muted-foreground">Severity</div>
                                <div>{selectedIncident.severity || 'Unknown'}</div>
                              </div>
                            </div>

                            {/* Show object detection results if available */}
                            {selectedIncident.detection_results && selectedIncident.detection_results.length > 0 && (
                              <div className="mt-4">
                                <div className="text-muted-foreground mb-1 text-sm">AI Detection Results</div>
                                <div className="flex flex-wrap gap-2">
                                  {selectedIncident.detection_results.map((result, index) => (
                                    <Badge key={index} variant="outline" className="bg-blue-50">
                                      {result.class} ({Math.round(result.confidence * 100)}%)
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            )}
                            
                            {/* Show validator comment if available */}
                            {selectedIncident.validator_comment && (
                              <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
                                <div className="text-sm font-medium text-blue-900 mb-1">Validator Feedback</div>
                                <p className="text-sm text-blue-800">{selectedIncident.validator_comment}</p>
                                {selectedIncident.validated_at && (
                                  <div className="text-xs text-blue-700 mt-2">
                                    Reviewed on {new Date(selectedIncident.validated_at).toLocaleString()}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  )}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Shield className="h-12 w-12 mx-auto text-muted-foreground opacity-30 mb-4" />
                  <h3 className="font-medium text-lg mb-2">No Reports Yet</h3>
                  <p className="text-muted-foreground mb-6">You haven't submitted any pollution reports</p>
                  <Button onClick={() => navigate('/report')}>Report Your First Incident</Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default CitizenView;