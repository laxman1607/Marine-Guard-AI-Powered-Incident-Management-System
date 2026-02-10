import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Camera, Compass, FileText, Loader2, MapPin, ShieldAlert, Info } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/api";
import { usePollutionData } from "@/hooks/usePollutionData";

interface IncidentResponse {
  incident_class: string;
  severity: string;
  incident_id: string;
  confidence_scores?: {
    threat_confidence?: number;
    severity_confidence?: number;
  };
}

interface ModelInfo {
  model_available: boolean;
  model_type: string;
  status: string;
}

// Helper function to map backend incident class to frontend pollution type
const mapIncidentTypeToCategory = (incidentClass: string): 'plastic' | 'oil_spill' | 'debris' | 'chemical' | 'other' => {
  const lowerCaseType = incidentClass.toLowerCase();
  
  if (lowerCaseType.includes('plastic')) return 'plastic';
  if (lowerCaseType.includes('oil')) return 'oil_spill';
  if (lowerCaseType.includes('debris')) return 'debris';
  if (lowerCaseType.includes('chemical')) return 'chemical';
  
  return 'other';
};

export default function ReportIncident() {
  const navigate = useNavigate();
  const { user, profile, token, loading } = useAuth();
  const { toast } = useToast();
  const { createIncident } = usePollutionData();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<IncidentResponse | null>(null);
  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [loading, user, navigate]);

  useEffect(() => {
    // Fetch model information
    const fetchModelInfo = async () => {
      if (token) {
        try {
          const info = await apiRequest<ModelInfo>("/incidents/model-info", {
            method: "GET",
            token,
          });
          setModelInfo(info);
        } catch (error) {
          console.warn("Could not fetch model info:", error);
        }
      }
    };

    fetchModelInfo();
  }, [token]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "Geolocation unavailable",
        description: "Your browser doesn't support geolocation.",
        variant: "destructive",
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude.toFixed(6));
        setLongitude(position.coords.longitude.toFixed(6));
      },
      () => {
        toast({
          title: "Location access denied",
          description: "Unable to access your current location.",
          variant: "destructive",
        });
      }
    );
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!token) {
      toast({
        title: "Authentication required",
        description: "Please sign in to report an incident.",
        variant: "destructive",
      });
      navigate("/auth");
      return;
    }

    if (!description.trim() || !latitude || !longitude) {
      toast({
        title: "Missing information",
        description: "Please provide description and location details.",
        variant: "destructive",
      });
      return;
    }

    const formData = new FormData();
    formData.append("name", name);
    formData.append("description", description);
    formData.append("latitude", latitude);
    formData.append("longitude", longitude);

    if (imageFile) {
      formData.append("image", imageFile);
    }

    setSubmitting(true);
    setResult(null);

    try {
      const response = await apiRequest<IncidentResponse>("/incidents/classify", {
        method: "POST",
        body: formData,
        token,
      });

      setResult(response);
      
      // The backend already creates the incident when classifying, so we don't need to save it again
      // Just refresh the incidents list after submission
      if (profile) {
        try {
          // The creation is already handled by the backend, no need to call createIncident
          toast({
            title: "Report saved successfully",
            description: "Your report has been saved to the system.",
          });
        } catch (err) {
          console.error("Failed to process incident:", err);
          toast({
            title: "Warning",
            description: "Incident classified but there may be an issue displaying it in your dashboard.",
            variant: "destructive"
          });
        }
      }
      
      toast({
        title: "Incident reported successfully",
        description: `Type: ${response.incident_class}, Severity: ${response.severity}`,
      });
      
      // Wait a moment before navigating to show the classification result
      setTimeout(() => {
        // Navigate to the main page but with a query parameter to show the reports tab
        navigate('/?tab=reports');
      }, 3000);
    } catch (error: any) {
      toast({
        title: "Unable to classify incident",
        description: error?.message ?? "Something went wrong",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files[0]) {
      setImageFile(files[0]);
    }
  };

  const handleReset = () => {
    setName("");
    setDescription("");
    setLatitude("");
    setLongitude("");
    setImageFile(null);
    setResult(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-ocean-light/20">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Preparing incident reporter...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-ocean-light/20 py-10">
      <div className="container mx-auto px-4 max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
              <ShieldAlert className="h-8 w-8 text-ocean-primary" />
              Report Marine Incident
            </h1>
            <p className="text-muted-foreground">
              Submit detailed evidence to classify marine pollution incidents using our AI assistant.
            </p>
          </div>
          <Button variant="ghost" onClick={() => navigate(-1)}>
            Back
          </Button>
        </div>

        {modelInfo && (
          <Card className="border-blue-200 bg-blue-50/50">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <Info className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-medium">Classification Model Status:</span>
                <Badge variant={modelInfo.model_available ? "default" : "secondary"}>
                  {modelInfo.model_type === "machine_learning" ? "ML Model Active" : "Rule-based Fallback"}
                </Badge>
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Incident Details</CardTitle>
            <CardDescription>
              Provide as much context as possible. Attach imagery and precise coordinates to help authorities respond promptly.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-6" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <Label htmlFor="name" className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Incident Title (Optional)
                </Label>
                <Input
                  id="name"
                  placeholder="Brief title describing the incident"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description" className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Incident Description
                </Label>
                <Textarea
                  id="description"
                  placeholder="Describe what you observed, including materials, scale, and environmental impact."
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  required
                  rows={5}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="latitude" className="flex items-center gap-2">
                    <Compass className="h-4 w-4" />
                    Latitude
                  </Label>
                  <Input
                    id="latitude"
                    type="number"
                    step="any"
                    value={latitude}
                    onChange={(event) => setLatitude(event.target.value)}
                    placeholder="e.g., 12.345678"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="longitude" className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    Longitude
                  </Label>
                  <Input
                    id="longitude"
                    type="number"
                    step="any"
                    value={longitude}
                    onChange={(event) => setLongitude(event.target.value)}
                    placeholder="e.g., 98.765432"
                    required
                  />
                </div>
              </div>

              <Button type="button" variant="outline" onClick={handleUseCurrentLocation} className="flex items-center gap-2">
                <Compass className="h-4 w-4" />
                Use current location
              </Button>

              <div className="space-y-2">
                <Label htmlFor="evidence" className="flex items-center gap-2">
                  <Camera className="h-4 w-4" />
                  Upload Visual Evidence (optional)
                </Label>
                <Input id="evidence" type="file" accept="image/*" onChange={handleFileChange} />
                {imageFile && (
                  <p className="text-sm text-muted-foreground">Selected file: {imageFile.name}</p>
                )}
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Button type="submit" disabled={submitting} className="flex items-center gap-2">
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldAlert className="h-4 w-4" />}
                  {submitting ? "Classifying..." : "Submit for classification"}
                </Button>
                <Button type="button" variant="outline" onClick={handleReset} disabled={submitting}>
                  Reset
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {result && (
          <Card className="border-ocean-primary/40 bg-ocean-light/10">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-ocean-primary">
                <ShieldAlert className="h-5 w-5" />
                Classification Result
              </CardTitle>
              <CardDescription>Our AI classifier analysed your report.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium">
                <span>Threat Type:</span>
                <Badge variant="outline" className="uppercase tracking-wide">
                  {result.incident_class}
                </Badge>
                {result.confidence_scores?.threat_confidence && (
                  <span className="text-xs text-muted-foreground">
                    ({(result.confidence_scores.threat_confidence * 100).toFixed(1)}% confidence)
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-sm font-medium">
                <span>Severity Level:</span>
                <Badge 
                  variant={result.severity === 'high' ? 'destructive' : result.severity === 'medium' ? 'default' : 'secondary'}
                  className="capitalize"
                >
                  {result.severity}
                </Badge>
                {result.confidence_scores?.severity_confidence && (
                  <span className="text-xs text-muted-foreground">
                    ({(result.confidence_scores.severity_confidence * 100).toFixed(1)}% confidence)
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">Incident ID: {result.incident_id}</p>
              {result.confidence_scores && (
                <p className="text-xs text-blue-600">
                  Classified using machine learning model
                </p>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
