import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { Waves, ArrowLeft, Brain, AlertTriangle, Info, CheckCircle, XCircle } from 'lucide-react';
import { apiRequest } from '@/lib/api';

interface ClassificationResult {
  threat: string;
  severity: string;
  confidence_scores?: {
    threat_confidence: number;
    severity_confidence: number;
  };
  model_type: 'machine_learning' | 'rule_based_fallback';
}

export default function ClassifyIncident() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [description, setDescription] = useState('');
  const [incidentName, setIncidentName] = useState('');
  const [classificationResult, setClassificationResult] = useState<ClassificationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [modelStatus, setModelStatus] = useState<{
    model_available: boolean;
    model_type: string;
    status: string;
  } | null>(null);

  const checkModelStatus = async () => {
    try {
      const data = await apiRequest<{
        model_available: boolean;
        model_type: string;
        status: string;
      }>('/incidents/model-info', { method: 'GET' });
      setModelStatus(data);
    } catch (error) {
      console.error('Failed to check model status:', error);
    }
  };

  const handleClassify = async () => {
    if (!description.trim()) {
      toast({
        title: "Description Required",
        description: "Please enter an incident description to classify.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append('description', description);
      formData.append('name', incidentName);

      const result = await apiRequest<ClassificationResult>('/incidents/test-classify', {
        method: 'POST',
        body: formData,
      });

      setClassificationResult(result);
      toast({
        title: "Classification Complete",
        description: "Incident has been successfully analyzed.",
      });
    } catch (error) {
      console.error('Classification error:', error);
      toast({
        title: "Classification Failed",
        description: "Unable to classify the incident. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'high': return 'bg-red-100 text-red-800 border-red-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getThreatColor = (threat: string) => {
    switch (threat.toLowerCase()) {
      case 'oil': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'chemical': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'other': return 'bg-blue-100 text-blue-800 border-blue-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getConfidenceIcon = (confidence: number) => {
    if (confidence >= 0.8) return <CheckCircle className="h-4 w-4 text-green-600" />;
    if (confidence >= 0.6) return <Info className="h-4 w-4 text-yellow-600" />;
    return <XCircle className="h-4 w-4 text-red-600" />;
  };

  // Check model status on component mount
  useState(() => {
    checkModelStatus();
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-ocean-light/20">
      {/* Header */}
      <header className="border-b bg-background/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => navigate('/')}
                className="mr-2"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <Waves className="h-8 w-8 text-ocean-primary" />
              <div>
                <h1 className="text-2xl font-bold text-foreground">Incident Classifier</h1>
                <p className="text-sm text-muted-foreground">AI-Powered Threat & Severity Analysis</p>
              </div>
            </div>
            
            {modelStatus && (
              <Badge 
                variant={modelStatus.model_available ? "default" : "secondary"}
                className="flex items-center gap-2"
              >
                <Brain className="h-4 w-4" />
                {modelStatus.model_available ? 'ML Model Active' : 'Fallback Mode'}
              </Badge>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-8">
          
          {/* Model Status Alert */}
          {modelStatus && (
            <Alert className={modelStatus.model_available ? "border-green-200 bg-green-50" : "border-yellow-200 bg-yellow-50"}>
              <Brain className="h-4 w-4" />
              <AlertDescription className="flex items-center justify-between">
                <span>
                  {modelStatus.model_available 
                    ? "Machine Learning models are active (87.8% threat accuracy, 81.0% severity accuracy)"
                    : "Using rule-based classification fallback"
                  }
                </span>
                <Button variant="ghost" size="sm" onClick={checkModelStatus}>
                  Refresh Status
                </Button>
              </AlertDescription>
            </Alert>
          )}

          <div className="grid lg:grid-cols-2 gap-8">
            
            {/* Input Section */}
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-ocean-primary" />
                  Incident Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Incident Name (Optional)</label>
                  <Input
                    placeholder="e.g., Industrial Chemical Spill"
                    value={incidentName}
                    onChange={(e) => setIncidentName(e.target.value)}
                    className="min-h-[40px]"
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium">Incident Description *</label>
                  <Textarea
                    placeholder="Describe the incident in detail... e.g., 'Chemical spill from industrial facility affecting nearby water sources'"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="min-h-[150px] resize-none"
                  />
                  <p className="text-xs text-muted-foreground">
                    Provide detailed information for better classification accuracy
                  </p>
                </div>

                <Button 
                  onClick={handleClassify}
                  disabled={isLoading || !description.trim()}
                  className="w-full h-12 text-base"
                  size="lg"
                >
                  {isLoading ? (
                    <>
                      <Brain className="h-4 w-4 mr-2 animate-spin" />
                      Analyzing Incident...
                    </>
                  ) : (
                    <>
                      <Brain className="h-4 w-4 mr-2" />
                      Classify Incident
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Results Section */}
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="h-5 w-5 text-ocean-primary" />
                  Classification Results
                </CardTitle>
              </CardHeader>
              <CardContent>
                {!classificationResult ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <Brain className="h-16 w-16 mx-auto mb-4 opacity-50" />
                    <p className="text-lg font-medium">Ready to Analyze</p>
                    <p className="text-sm">Enter incident details and click classify to see results</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    
                    {/* Threat Classification */}
                    <div className="space-y-3">
                      <h3 className="text-lg font-semibold flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5" />
                        Threat Type
                      </h3>
                      <div className="flex items-center gap-3">
                        <Badge className={`px-4 py-2 text-lg font-semibold ${getThreatColor(classificationResult.threat)}`}>
                          {classificationResult.threat}
                        </Badge>
                        {classificationResult.confidence_scores && (
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            {getConfidenceIcon(classificationResult.confidence_scores.threat_confidence)}
                            <span>{(classificationResult.confidence_scores.threat_confidence * 100).toFixed(1)}% confidence</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Severity Assessment */}
                    <div className="space-y-3">
                      <h3 className="text-lg font-semibold flex items-center gap-2">
                        <Info className="h-5 w-5" />
                        Severity Level
                      </h3>
                      <div className="flex items-center gap-3">
                        <Badge className={`px-4 py-2 text-lg font-semibold ${getSeverityColor(classificationResult.severity)}`}>
                          {classificationResult.severity.toUpperCase()}
                        </Badge>
                        {classificationResult.confidence_scores && (
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            {getConfidenceIcon(classificationResult.confidence_scores.severity_confidence)}
                            <span>{(classificationResult.confidence_scores.severity_confidence * 100).toFixed(1)}% confidence</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Model Info */}
                    <div className="pt-4 border-t">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Classification Method:</span>
                        <Badge variant={classificationResult.model_type === 'machine_learning' ? 'default' : 'secondary'}>
                          {classificationResult.model_type === 'machine_learning' ? 'ML Model' : 'Rule-based'}
                        </Badge>
                      </div>
                    </div>

                    {/* Confidence Summary */}
                    {classificationResult.confidence_scores && (
                      <Alert>
                        <Info className="h-4 w-4" />
                        <AlertDescription>
                          <strong>Confidence Summary:</strong> This classification is based on machine learning models 
                          trained on 4,210 marine incidents with {
                            Math.min(
                              classificationResult.confidence_scores.threat_confidence,
                              classificationResult.confidence_scores.severity_confidence
                            ) >= 0.8 ? 'high' : 
                            Math.min(
                              classificationResult.confidence_scores.threat_confidence,
                              classificationResult.confidence_scores.severity_confidence
                            ) >= 0.6 ? 'moderate' : 'low'
                          } confidence.
                        </AlertDescription>
                      </Alert>
                    )}

                  </div>
                )}
              </CardContent>
            </Card>

          </div>

          {/* Example Descriptions */}
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Example Descriptions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <h4 className="font-medium text-orange-800">Oil Incidents</h4>
                  <p className="text-sm text-muted-foreground">
                    "Large oil tanker vessel grounded on reef causing major environmental damage"
                  </p>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium text-purple-800">Chemical Incidents</h4>
                  <p className="text-sm text-muted-foreground">
                    "Chemical spill from industrial facility requiring immediate response"
                  </p>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium text-blue-800">Other Incidents</h4>
                  <p className="text-sm text-muted-foreground">
                    "Marine debris affecting wildlife navigation in shipping lanes"
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

        </div>
      </main>
    </div>
  );
}