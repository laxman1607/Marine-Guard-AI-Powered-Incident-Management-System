import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FileText, Upload, Brain, Search, AlertCircle, CheckCircle, Scale, Globe, Loader2, Sparkles, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { usePolicyData, Policy } from "@/hooks/usePolicyData";
import { useAuth } from "@/hooks/useAuth";

interface GeminiAnalysisResult {
  relevantPolicies: {
    policyId: string;
    policyTitle: string;
    relevanceScore: number;
    applicableSections: string[];
    complianceStatus: "compliant" | "violation" | "unclear" | "not_applicable";
    reasoning: string;
  }[];
  overallAssessment: string;
  recommendations: string[];
  riskLevel: "low" | "medium" | "high" | "critical";
  additionalContext: string;
}

const PolicyAnalyzer = () => {
  const [analysisQuery, setAnalysisQuery] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [geminiResult, setGeminiResult] = useState<GeminiAnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const { policies, loading: policiesLoading } = usePolicyData();
  const { user } = useAuth();

  const analyzeWithGemini = async () => {
    if (!analysisQuery.trim()) {
      toast({
        title: "Input Required",
        description: "Please enter a marine pollution scenario or question to analyze",
        variant: "destructive",
      });
      return;
    }

    setIsAnalyzing(true);
    setAnalysisProgress(0);
    setError(null);
    setGeminiResult(null);

    try {
      // Step 1: Fetch policies from backend
      setAnalysisProgress(20);
      
      // If no policies in database, proceed with Gemini only
      const policyContext = policies.length > 0 
        ? policies.map(p => ({
            id: p.id,
            title: p.title,
            description: p.description,
            category: p.category,
            status: p.status,
            impact_level: p.impact_level,
            enforcement_mechanism: p.enforcement_mechanism,
          }))
        : [];

      setAnalysisProgress(40);

      // Step 2: Call Gemini API for analysis
      const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
      
      if (!GEMINI_API_KEY || GEMINI_API_KEY === 'YOUR_API_KEY_HERE') {
        throw new Error('Please configure your Gemini API key in the .env file');
      }
      
      const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${GEMINI_API_KEY}`;

      const prompt = `You are an expert marine environmental policy analyst. Analyze the following marine pollution scenario and provide a comprehensive policy analysis.

${policyContext.length > 0 ? `
AVAILABLE POLICIES IN DATABASE:
${policyContext.map((p, i) => `
${i + 1}. ${p.title}
   Category: ${p.category}
   Status: ${p.status}
   Impact Level: ${p.impact_level}
   Description: ${p.description}
   Enforcement: ${p.enforcement_mechanism}
`).join('\n')}
` : 'Note: No policies currently in database. Provide analysis based on general marine environmental policy frameworks.'}

SCENARIO TO ANALYZE:
${analysisQuery}

Please provide a structured analysis in the following JSON format:
{
  "relevantPolicies": [
    {
      "policyId": "id_from_database_or_general_policy_name",
      "policyTitle": "Policy Name",
      "relevanceScore": 0-100,
      "applicableSections": ["section 1", "section 2"],
      "complianceStatus": "compliant|violation|unclear|not_applicable",
      "reasoning": "Why this policy applies and what it means for this scenario"
    }
  ],
  "overallAssessment": "Comprehensive assessment of the situation",
  "recommendations": [
    "Actionable recommendation 1",
    "Actionable recommendation 2",
    "Actionable recommendation 3"
  ],
  "riskLevel": "low|medium|high|critical",
  "additionalContext": "Any additional relevant information or context"
}

Provide ONLY the JSON response, no additional text.`;

      setAnalysisProgress(60);

      const response = await fetch(GEMINI_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: prompt
            }]
          }],
          generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 2048,
          },
        }),
      });

      setAnalysisProgress(80);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('Gemini API error response:', errorData);
        throw new Error(`Gemini API error: ${response.status} - ${errorData.error?.message || response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.candidates || data.candidates.length === 0) {
        throw new Error('No response generated from Gemini API');
      }

      const generatedText = data.candidates[0].content.parts[0].text;
      
      // Extract JSON from the response (handle cases where there might be markdown code blocks)
      let jsonText = generatedText.trim();
      if (jsonText.startsWith('```json')) {
        jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      } else if (jsonText.startsWith('```')) {
        jsonText = jsonText.replace(/```\n?/g, '');
      }
      
      const analysisResult: GeminiAnalysisResult = JSON.parse(jsonText);
      
      setAnalysisProgress(100);
      setGeminiResult(analysisResult);

      toast({
        title: "Analysis Complete",
        description: `Gemini AI has analyzed ${analysisResult.relevantPolicies.length} relevant policies`,
      });

    } catch (err: any) {
      console.error('Gemini analysis error:', err);
      setError(err.message || 'Failed to analyze with Gemini API');
      toast({
        title: "Analysis Failed",
        description: err.message || "An error occurred during analysis",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'critical': return 'bg-red-600 text-white';
      case 'high': return 'bg-orange-500 text-white';
      case 'medium': return 'bg-yellow-500 text-white';
      case 'low': return 'bg-green-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  return (
    <div className="space-y-6">
      <Card className="shadow-ocean border-2 border-ocean-primary/20">
        <CardHeader className="bg-gradient-to-r from-ocean-primary/5 to-transparent">
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-6 h-6 text-ocean-primary" />
            Gemini AI Policy Analyzer
            <Badge variant="outline" className="ml-2">
              <Sparkles className="w-3 h-3 mr-1" />
              Powered by Google Gemini
            </Badge>
          </CardTitle>
          <CardDescription>
            AI-powered analysis of marine pollution scenarios against environmental policies
            {policies.length > 0 && (
              <span className="block mt-1 text-xs text-green-600">
                ✓ {policies.length} policies loaded from database
              </span>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 pt-6">
          {/* Input Area */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Describe your marine pollution scenario or question</label>
              {policiesLoading && (
                <Badge variant="outline" className="text-xs">
                  <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                  Loading policies...
                </Badge>
              )}
            </div>
            <Textarea
              placeholder="Example: A cargo ship discharged 500 liters of plastic waste 20km from a marine protected area. What are the policy violations and recommended actions?"
              value={analysisQuery}
              onChange={(e) => setAnalysisQuery(e.target.value)}
              className="min-h-[120px] resize-none"
              disabled={isAnalyzing}
            />
            <div className="flex gap-2 text-xs text-muted-foreground">
              <span>💡 Try:</span>
              <button
                onClick={() => setAnalysisQuery("Oil spill detected near coral reef ecosystem - what policies apply?")}
                className="text-ocean-primary hover:underline"
                disabled={isAnalyzing}
              >
                Oil spill near coral reef
              </button>
              <span>•</span>
              <button
                onClick={() => setAnalysisQuery("Fishing vessel caught using illegal nets in protected zone")}
                className="text-ocean-primary hover:underline"
                disabled={isAnalyzing}
              >
                Illegal fishing
              </button>
            </div>
          </div>

          <Button 
            onClick={analyzeWithGemini} 
            disabled={isAnalyzing || !analysisQuery.trim()}
            className="w-full bg-gradient-to-r from-ocean-primary to-ocean-dark hover:opacity-90"
            size="lg"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Analyzing with Gemini AI...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Analyze with Gemini AI
              </>
            )}
          </Button>

          {/* Analysis Progress */}
          {isAnalyzing && (
            <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
              <CardContent className="pt-6">
                <div className="space-y-3">
                  <div className="flex justify-between text-sm font-medium">
                    <span className="flex items-center gap-2">
                      <Brain className="w-4 h-4 animate-pulse text-ocean-primary" />
                      {analysisProgress < 40 ? "Fetching policies from database..." :
                       analysisProgress < 60 ? "Preparing Gemini AI prompt..." :
                       analysisProgress < 80 ? "Gemini AI is analyzing..." :
                       "Finalizing analysis results..."}
                    </span>
                    <span className="text-ocean-primary">{analysisProgress}%</span>
                  </div>
                  <Progress value={analysisProgress} className="h-2" />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Error Display */}
          {error && !isAnalyzing && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <div className="font-semibold">Analysis Error</div>
                <div className="text-sm mt-1">{error}</div>
                <div className="text-xs mt-2">
                  Make sure the VITE_GEMINI_API_KEY is configured in your environment variables.
                </div>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Gemini Analysis Results */}
      {geminiResult && !isAnalyzing && (
        <div className="space-y-6 animate-in fade-in duration-500">
          {/* Risk Assessment Banner */}
          <Card className="border-2">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-1">Risk Level Assessment</h3>
                  <Badge className={`${getRiskColor(geminiResult.riskLevel)} text-lg px-4 py-1`}>
                    {geminiResult.riskLevel.toUpperCase()}
                  </Badge>
                </div>
                <AlertTriangle className={`w-12 h-12 ${
                  geminiResult.riskLevel === 'critical' ? 'text-red-600' :
                  geminiResult.riskLevel === 'high' ? 'text-orange-500' :
                  geminiResult.riskLevel === 'medium' ? 'text-yellow-500' :
                  'text-green-500'
                }`} />
              </div>
            </CardContent>
          </Card>

          {/* Overall Assessment */}
          <Card className="border-2 border-ocean-primary/30 bg-gradient-to-br from-ocean-light/10 to-transparent">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-ocean-primary" />
                Overall Assessment
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed">{geminiResult.overallAssessment}</p>
            </CardContent>
          </Card>

          {/* Relevant Policies */}
          {geminiResult.relevantPolicies.length > 0 && (
            <Card className="shadow-lg">
              <CardHeader className="bg-muted/50">
                <CardTitle className="flex items-center gap-2">
                  <Scale className="w-5 h-5 text-ocean-primary" />
                  Relevant Policies Analysis
                  <Badge variant="secondary">{geminiResult.relevantPolicies.length} Policies</Badge>
                </CardTitle>
                <CardDescription>
                  Policy matches and compliance status identified by Gemini AI
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                {geminiResult.relevantPolicies.map((policy, index) => (
                  <Card key={index} className="border-l-4" style={{
                    borderLeftColor: 
                      policy.complianceStatus === 'violation' ? '#ef4444' :
                      policy.complianceStatus === 'compliant' ? '#22c55e' :
                      policy.complianceStatus === 'unclear' ? '#eab308' : '#9ca3af'
                  }}>
                    <CardContent className="pt-6 space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold mb-1">{policy.policyTitle}</h3>
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant={
                              policy.complianceStatus === 'violation' ? 'destructive' :
                              policy.complianceStatus === 'compliant' ? 'default' :
                              'secondary'
                            }>
                              {policy.complianceStatus === 'violation' && <AlertCircle className="w-3 h-3 mr-1" />}
                              {policy.complianceStatus === 'compliant' && <CheckCircle className="w-3 h-3 mr-1" />}
                              {policy.complianceStatus.replace('_', ' ').toUpperCase()}
                            </Badge>
                            <Badge variant="outline">
                              {policy.relevanceScore}% Relevant
                            </Badge>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {policy.applicableSections.length > 0 && (
                          <div>
                            <h4 className="text-xs font-semibold text-muted-foreground mb-1">Applicable Sections:</h4>
                            <div className="flex flex-wrap gap-1">
                              {policy.applicableSections.map((section, idx) => (
                                <Badge key={idx} variant="outline" className="text-xs">
                                  {section}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        <div>
                          <h4 className="text-xs font-semibold text-muted-foreground mb-1">Analysis:</h4>
                          <p className="text-sm text-muted-foreground leading-relaxed">
                            {policy.reasoning}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Recommendations */}
          {geminiResult.recommendations.length > 0 && (
            <Card className="border-2 border-green-200 bg-green-50/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-green-800">
                  <CheckCircle className="w-5 h-5" />
                  Recommended Actions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {geminiResult.recommendations.map((rec, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-6 h-6 rounded-full bg-green-600 text-white text-xs flex items-center justify-center font-semibold mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="text-sm text-green-900 leading-relaxed">{rec}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Additional Context */}
          {geminiResult.additionalContext && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Globe className="w-4 h-4" />
                  Additional Context
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {geminiResult.additionalContext}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setGeminiResult(null);
                setAnalysisQuery("");
              }}
              className="flex-1"
            >
              <Search className="w-4 h-4 mr-2" />
              New Analysis
            </Button>
            <Button
              variant="default"
              className="flex-1 bg-ocean-primary"
              onClick={() => {
                const report = `GEMINI AI POLICY ANALYSIS REPORT
Generated: ${new Date().toLocaleString()}

SCENARIO:
${analysisQuery}

RISK LEVEL: ${geminiResult.riskLevel.toUpperCase()}

OVERALL ASSESSMENT:
${geminiResult.overallAssessment}

RELEVANT POLICIES:
${geminiResult.relevantPolicies.map((p, i) => `
${i + 1}. ${p.policyTitle}
   Status: ${p.complianceStatus.toUpperCase()}
   Relevance: ${p.relevanceScore}%
   Analysis: ${p.reasoning}
`).join('\n')}

RECOMMENDATIONS:
${geminiResult.recommendations.map((r, i) => `${i + 1}. ${r}`).join('\n')}

${geminiResult.additionalContext ? `ADDITIONAL CONTEXT:\n${geminiResult.additionalContext}` : ''}
`;
                const blob = new Blob([report], { type: 'text/plain' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `policy-analysis-${Date.now()}.txt`;
                a.click();
                URL.revokeObjectURL(url);
                
                toast({
                  title: "Report Downloaded",
                  description: "Analysis report has been saved",
                });
              }}
            >
              <FileText className="w-4 h-4 mr-2" />
              Export Report
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export { PolicyAnalyzer };