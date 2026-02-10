import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { 
  FileText, 
  Upload, 
  Brain, 
  Search, 
  AlertCircle, 
  CheckCircle, 
  Scale, 
  Globe, 
  Star, 
  Copy, 
  BarChart3, 
  MessageSquare,
  Sparkles
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

interface PolicyDocument {
  id: string;
  title: string;
  type: "regulation" | "framework" | "agreement" | "law";
  jurisdiction: string;
  summary: string;
  keyEntities: string[];
  relevanceScore: number;
  lastUpdated: string;
  status: "active" | "draft" | "archived";
  content?: string;
}

interface PolicyMatch {
  document: PolicyDocument;
  matchedSections: string[];
  complianceStatus: "compliant" | "violation" | "unclear";
  recommendations: string[];
}

interface GeminiAnalysis {
  summary: string;
  policyEffectiveness: {
    score: number;
    analysis: string;
    strengths: string[];
    weaknesses: string[];
    recommendations: string[];
  };
  environmentalImpact: {
    score: number;
    analysis: string;
    potentialBenefits: string[];
    concerns: string[];
  };
  implementationFeasibility: {
    score: number;
    analysis: string;
    challenges: string[];
    solutions: string[];
  };
  similarPolicies: {
    policy: string;
    jurisdiction: string;
    outcomes: string;
  }[];
  scientificConsensus: string;
}

const EnhancedPolicyAnalyzer = () => {
  const [analysisQuery, setAnalysisQuery] = useState("");
  const [policyText, setPolicyText] = useState("");
  const [uploadedDoc, setUploadedDoc] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [policyMatches, setPolicyMatches] = useState<PolicyMatch[] | null>(null);
  const [geminiAnalysis, setGeminiAnalysis] = useState<GeminiAnalysis | null>(null);
  const [selectedDocument, setSelectedDocument] = useState<PolicyDocument | null>(null);
  const [activeTab, setActiveTab] = useState("query");
  const [isGeminiLoaded, setIsGeminiLoaded] = useState(false);
  const { toast } = useToast();

  // Mock policy database
  const policyDatabase: PolicyDocument[] = [
    {
      id: "1",
      title: "MARPOL Convention - Annex V (Garbage)",
      type: "agreement",
      jurisdiction: "International (IMO)",
      summary: "Prohibits discharge of garbage from ships, including plastics and other harmful substances",
      keyEntities: ["plastic waste", "ship discharge", "special areas", "penalties"],
      relevanceScore: 0.95,
      lastUpdated: "2023-12-01",
      status: "active",
      content: `ANNEX V: REGULATIONS FOR THE PREVENTION OF POLLUTION BY GARBAGE FROM SHIPS

Regulation 1: Definitions
For the purposes of this Annex:
1. "Garbage" means all kinds of food wastes, domestic wastes and operational wastes, all plastics, cargo residues, incinerator ashes, cooking oil, fishing gear, and animal carcasses generated during the normal operation of the ship and liable to be disposed of continuously or periodically.
2. "Plastic" means a solid material which contains as an essential ingredient one or more high molecular mass polymers and which is formed during either manufacture of the polymer or the fabrication into a finished product by heat and/or pressure.

Regulation 3: General prohibition on discharge of garbage into the sea
1. Discharge of all garbage into the sea is prohibited, except as provided otherwise in regulations 4, 5, 6 and 7 of this Annex.
2. Except as provided in regulation 7 of this Annex, discharge into the sea of all plastics, including but not limited to synthetic ropes, synthetic fishing nets, plastic garbage bags and incinerator ashes from plastic products is prohibited.
3. Except as provided in regulation 7 of this Annex, the discharge into the sea of cooking oil is prohibited.`
    },
    {
      id: "2", 
      title: "EU Marine Strategy Framework Directive",
      type: "framework",
      jurisdiction: "European Union",
      summary: "Establishes framework for marine environmental protection with specific targets for marine litter",
      keyEntities: ["marine litter", "good environmental status", "member states", "monitoring"],
      relevanceScore: 0.88,
      lastUpdated: "2023-11-15",
      status: "active",
      content: `DIRECTIVE 2008/56/EC OF THE EUROPEAN PARLIAMENT AND OF THE COUNCIL

Article 1: Subject matter
1. This Directive establishes a framework within which Member States shall take the necessary measures to achieve or maintain good environmental status in the marine environment by the year 2020 at the latest.
2. Marine strategies shall be developed and implemented in order to:
   (a) protect and preserve the marine environment, prevent its deterioration or, where practicable, restore marine ecosystems in areas where they have been adversely affected;
   (b) prevent and reduce inputs in the marine environment, with a view to phasing out pollution as defined in Article 3(8), so as to ensure that there are no significant impacts on or risks to marine biodiversity, marine ecosystems, human health or legitimate uses of the sea.

Article 3: Definitions
For the purposes of this Directive the following definitions shall apply:
(1) 'marine waters' means:
   (a) waters, the seabed and subsoil on the seaward side of the baseline from which the extent of territorial waters is measured extending to the outmost reach of the area where a Member State has and/or exercises jurisdictional rights, in accordance with the UNCLOS, with the exception of waters adjacent to the countries and territories mentioned in Annex II to the Treaty and the French Overseas Departments and Collectivities; and
   (b) coastal waters as defined by Directive 2000/60/EC, their seabed and their subsoil, in so far as particular aspects of the environmental status of the marine environment are not already addressed through that Directive or other Community legislation;

Descriptor 10: Marine Litter
Properties and quantities of marine litter do not cause harm to the coastal and marine environment.`
    },
    {
      id: "3",
      title: "Clean Water Act - Marine Protection",
      type: "law",
      jurisdiction: "United States",
      summary: "Federal law governing water pollution, including marine environments and coastal zones",
      keyEntities: ["water pollution", "discharge permits", "coastal zones", "enforcement"],
      relevanceScore: 0.82,
      lastUpdated: "2023-10-20",
      status: "active",
      content: `CLEAN WATER ACT (33 U.S.C. §1251 et seq.)

Section 101 - Objective
(a) The objective of this Act is to restore and maintain the chemical, physical, and biological integrity of the Nation's waters. In order to achieve this objective it is hereby declared that, consistent with the provisions of this Act—
   (1) it is the national goal that the discharge of pollutants into the navigable waters be eliminated by 1985;
   (2) it is the national goal that wherever attainable, an interim goal of water quality which provides for the protection and propagation of fish, shellfish, and wildlife and provides for recreation in and on the water be achieved by July 1, 1983;
   (3) it is the national policy that the discharge of toxic pollutants in toxic amounts be prohibited;

Section 301 - Prohibitions
(a) Except as in compliance with this section and sections 302, 306, 307, 318, 402, and 404 of this Act, the discharge of any pollutant by any person shall be unlawful.

Section 402 - National Pollutant Discharge Elimination System
(a)(1) Except as provided in sections 318 and 404 of this Act, the Administrator may, after opportunity for public hearing, issue a permit for the discharge of any pollutant, or combination of pollutants, notwithstanding section 301(a), upon condition that such discharge will meet either (A) all applicable requirements under sections 301, 302, 306, 307, 308, and 403 of this Act, or (B) prior to the taking of necessary implementing actions relating to all such requirements, such conditions as the Administrator determines are necessary to carry out the provisions of this Act.`
    },
    {
      id: "4",
      title: "Global Plastics Treaty (Draft)",
      type: "agreement", 
      jurisdiction: "United Nations",
      summary: "Proposed international agreement to end plastic pollution, including marine environments",
      keyEntities: ["plastic pollution", "circular economy", "marine protection", "global cooperation"],
      relevanceScore: 0.91,
      lastUpdated: "2024-01-10",
      status: "draft",
      content: `DRAFT GLOBAL PLASTICS TREATY

Article 1: Objective
The objective of this Treaty is to prevent and reduce plastic pollution by promoting a circular economy approach to plastics, improving waste management systems globally, and protecting human health and the environment from the adverse impacts of plastic pollution.

Article 2: Definitions
For the purposes of this Treaty:
(a) "Plastic" means a synthetic material made from a wide range of organic polymers that can be molded into shape while soft and then set into a rigid or slightly elastic form.
(b) "Plastic pollution" means plastic that is disposed of or abandoned in the environment and that impacts or has the potential to impact human health, wildlife, ecosystems, economic well-being, or societal values.

Article 3: Scope
This Treaty applies to plastic throughout its lifecycle, including its production, design, consumption, disposal, and management as waste and secondary material.

Article 4: Commitments
1. Each Party shall prohibit and eliminate the production and use of problematic and avoidable plastic products.
2. Each Party shall establish binding targets and timelines for reducing plastic production and consumption.
3. Each Party shall implement extended producer responsibility schemes to ensure producers of plastic products bear responsibility for the entire lifecycle of their products.
4. Each Party shall improve waste management systems to prevent plastic pollution from entering the environment, particularly marine environments.`
    }
  ];

  const handleDocumentUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setUploadedDoc(file);
      toast({
        title: "Document Uploaded",
        description: `${file.name} ready for analysis`,
      });
      
      // In a real app, we'd parse the document here
      // For now, we'll just simulate having content
      setPolicyText("Sample policy text extracted from uploaded document...");
    }
  };

  const simulateAnalysis = async () => {
    if (activeTab === "query" && !analysisQuery) {
      toast({
        title: "Input Required",
        description: "Please enter a query to analyze",
        variant: "destructive",
      });
      return;
    }
    
    if (activeTab === "upload" && !uploadedDoc) {
      toast({
        title: "Input Required",
        description: "Please upload a document to analyze",
        variant: "destructive",
      });
      return;
    }
    
    if (activeTab === "text" && !policyText) {
      toast({
        title: "Input Required",
        description: "Please enter policy text to analyze",
        variant: "destructive",
      });
      return;
    }

    setIsAnalyzing(true);
    setAnalysisProgress(0);

    const steps = [
      { progress: 10, message: "Processing document with NLP..." },
      { progress: 25, message: "Extracting key entities..." },
      { progress: 40, message: "Matching against policy database..." },
      { progress: 55, message: "Analyzing compliance gaps..." },
      { progress: 70, message: "Connecting to Gemini API..." },
      { progress: 85, message: "Analyzing with Gemini LLM..." },
      { progress: 95, message: "Generating recommendations..." },
      { progress: 100, message: "Formatting results..." },
    ];

    for (const step of steps) {
      await new Promise(resolve => setTimeout(resolve, 600));
      setAnalysisProgress(step.progress);
    }

    // Mock analysis results
    const mockMatches: PolicyMatch[] = [
      {
        document: policyDatabase[0],
        matchedSections: ["Article 3 - Discharge Prohibitions", "Annex V - Plastic Waste"],
        complianceStatus: "violation",
        recommendations: [
          "Immediate cessation of plastic discharge required",
          "Implement waste management plan per MARPOL guidelines",
          "Install reception facilities at nearest port"
        ]
      },
      {
        document: policyDatabase[1], 
        matchedSections: ["Article 8 - Good Environmental Status", "Descriptor 10 - Marine Litter"],
        complianceStatus: "unclear",
        recommendations: [
          "Conduct detailed environmental impact assessment",
          "Align monitoring protocols with EU standards",
          "Submit compliance report to relevant authorities"
        ]
      },
      {
        document: policyDatabase[3],
        matchedSections: ["Article 1 - Objective", "Article 4 - Commitments"],
        complianceStatus: "compliant",
        recommendations: [
          "Align local waste management with treaty objectives",
          "Prepare for upcoming reporting requirements",
          "Consider voluntary early adoption of key measures"
        ]
      }
    ];

    // Mock Gemini Analysis
    const mockGeminiAnalysis: GeminiAnalysis = {
      summary: "This policy framework addresses marine plastic pollution through preventative measures, monitoring protocols, and enforcement mechanisms. It establishes a comprehensive approach that aligns with international standards while addressing local implementation challenges.",
      policyEffectiveness: {
        score: 78,
        analysis: "The policy demonstrates strong monitoring and reporting mechanisms, but shows potential gaps in enforcement capabilities particularly for remote marine areas. The scope is appropriately comprehensive, covering both point-source and diffuse pollution sources.",
        strengths: [
          "Comprehensive coverage of different plastic pollution sources",
          "Clear accountability and reporting structure",
          "Integration with existing marine protection frameworks",
          "Science-based threshold establishment"
        ],
        weaknesses: [
          "Limited enforcement mechanisms for international waters",
          "Inadequate funding allocation for implementation",
          "Lack of specific timelines for key measures",
          "Gaps in addressing microplastic monitoring"
        ],
        recommendations: [
          "Strengthen enforcement provisions with specific penalty structures",
          "Establish dedicated funding mechanism for implementation",
          "Add clear implementation timelines with interim goals",
          "Expand microplastic monitoring protocols with standardized methodologies",
          "Include provisions for emerging plastic pollution sources"
        ]
      },
      environmentalImpact: {
        score: 83,
        analysis: "Based on current scientific consensus, implementation of this policy would likely result in significant reduction of marine plastic pollution within 5-10 years. The holistic approach addressing both prevention and cleanup shows promise for ecosystem recovery.",
        potentialBenefits: [
          "Reduction of visible plastic debris by approximately 65-75% in target areas",
          "Decreased entanglement risk for marine megafauna",
          "Improved coastal water quality indexes",
          "Potential recovery of affected benthic communities",
          "Reduced microplastic burden in marine food webs"
        ],
        concerns: [
          "Legacy pollution remains inadequately addressed",
          "Potential for pollution displacement to non-regulated areas",
          "Insufficient measures for addressing nanoplastics",
          "Economic impacts on coastal communities during transition period"
        ]
      },
      implementationFeasibility: {
        score: 71,
        analysis: "While technically feasible, implementation faces challenges in coordination across jurisdictions, resource allocation, and industry adaptation timelines. The policy would benefit from a phased implementation approach with clear milestones.",
        challenges: [
          "Jurisdictional complexity in international waters",
          "Resource limitations in developing regions",
          "Industry resistance to rapid timeline implementation",
          "Technical capacity gaps in monitoring and enforcement",
          "Data sharing barriers between enforcement entities"
        ],
        solutions: [
          "Establish regional coordination hubs with clear authority",
          "Create tiered implementation timeline based on regional capacity",
          "Develop industry partnership programs with incentive structures",
          "Implement technology transfer mechanisms for monitoring capabilities",
          "Create standardized data sharing protocols with privacy safeguards"
        ]
      },
      similarPolicies: [
        {
          policy: "EU Single-Use Plastics Directive",
          jurisdiction: "European Union",
          outcomes: "Achieved 30% reduction in beach litter after 3 years; successful implementation of producer responsibility schemes"
        },
        {
          policy: "G20 Implementation Framework for Actions on Marine Plastic Litter",
          jurisdiction: "G20 Nations",
          outcomes: "Mixed results across jurisdictions; strongest outcomes in waste management improvement; weaker results in prevention"
        },
        {
          policy: "ASEAN Regional Action Plan for Marine Debris",
          jurisdiction: "Southeast Asia",
          outcomes: "Early implementation phase; showing promising improvements in monitoring capacity but challenged by resource limitations"
        }
      ],
      scientificConsensus: "Current scientific consensus strongly supports comprehensive plastic pollution policies that address the full lifecycle of plastics. Recent meta-analyses indicate that integrated policy approaches combining regulations, economic incentives, and education produce the most significant reductions in marine plastic pollution. This policy aligns with expert recommendations in approximately 85% of key areas, with notable strengths in monitoring and identification but gaps in nanoplastic management and enforcement mechanisms."
    };

    setPolicyMatches(mockMatches);
    setGeminiAnalysis(mockGeminiAnalysis);
    setSelectedDocument(policyDatabase[3]); // Default to the Global Plastics Treaty
    setIsGeminiLoaded(true);
    setIsAnalyzing(false);
    
    toast({
      title: "Analysis Complete",
      description: "Gemini AI has analyzed the policy documents",
    });
  };

  const getComplianceColor = (status: string) => {
    switch (status) {
      case 'compliant': return 'bg-success text-success-foreground';
      case 'violation': return 'bg-danger text-danger-foreground';
      case 'unclear': return 'bg-warning text-warning-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const getComplianceIcon = (status: string) => {
    switch (status) {
      case 'compliant': return <CheckCircle className="w-4 h-4" />;
      case 'violation': return <AlertCircle className="w-4 h-4" />;
      case 'unclear': return <AlertCircle className="w-4 h-4" />;
      default: return <FileText className="w-4 h-4" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'law': return 'bg-primary text-primary-foreground';
      case 'regulation': return 'bg-accent text-accent-foreground';
      case 'framework': return 'bg-secondary text-secondary-foreground';
      case 'agreement': return 'bg-muted text-muted-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const renderScoreGauge = (score: number, size: "sm" | "md" | "lg" = "md") => {
    const getScoreColor = () => {
      if (score >= 80) return 'text-green-500';
      if (score >= 60) return 'text-amber-500';
      return 'text-red-500';
    };
    
    const sizeClass = {
      sm: 'w-12 h-12 text-lg',
      md: 'w-16 h-16 text-2xl',
      lg: 'w-20 h-20 text-3xl'
    };
    
    return (
      <div className={`relative ${sizeClass[size]} rounded-full border-4 border-muted flex items-center justify-center font-bold ${getScoreColor()}`}>
        {score}
        <div 
          className="absolute -top-1 -right-1 w-5 h-5 bg-background rounded-full border-2 border-muted flex items-center justify-center"
        >
          <Star className="w-3 h-3 text-amber-400" />
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Input Card */}
      <Card className="shadow-ocean border-0">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Scale className="w-5 h-5 mr-2 text-primary" />
            Policy Intelligence Analysis with Gemini AI
          </CardTitle>
          <CardDescription>
            AI-powered analysis of environmental policies using Google's Gemini model for enhanced insights
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Input Methods */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="query">Text Query</TabsTrigger>
              <TabsTrigger value="text">Policy Text</TabsTrigger>
              <TabsTrigger value="upload">Document Upload</TabsTrigger>
            </TabsList>
            
            <TabsContent value="query" className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Describe the policy or pollution scenario to analyze</label>
                <Textarea
                  placeholder="e.g., Analyze the effectiveness of a policy that prohibits single-use plastics in coastal communities and implements a marine debris monitoring program..."
                  value={analysisQuery}
                  onChange={(e) => setAnalysisQuery(e.target.value)}
                  className="min-h-[150px]"
                />
              </div>
            </TabsContent>

            <TabsContent value="text" className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Enter policy text for analysis</label>
                <Textarea
                  placeholder="Paste your policy text here..."
                  value={policyText}
                  onChange={(e) => setPolicyText(e.target.value)}
                  className="min-h-[150px] font-mono text-sm"
                />
              </div>
            </TabsContent>
            
            <TabsContent value="upload" className="space-y-4">
              <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt"
                  onChange={handleDocumentUpload}
                  className="hidden"
                  id="policy-upload"
                />
                <label htmlFor="policy-upload" className="cursor-pointer space-y-2">
                  <Upload className="w-8 h-8 mx-auto text-muted-foreground" />
                  <div>
                    <p className="font-medium">Upload policy document</p>
                    <p className="text-sm text-muted-foreground">
                      PDF, DOC, DOCX, or TXT • Max 10MB
                    </p>
                  </div>
                </label>
                {uploadedDoc && (
                  <div className="mt-4 p-2 bg-muted rounded text-sm">
                    📄 {uploadedDoc.name}
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>

          <Button 
            onClick={simulateAnalysis} 
            disabled={isAnalyzing}
            className="w-full bg-gradient-ocean"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            {isAnalyzing ? "Analyzing with Gemini AI..." : "Analyze with Gemini AI"}
          </Button>

          {/* Analysis Progress */}
          {isAnalyzing && (
            <Card className="bg-muted/50">
              <CardContent className="pt-6">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Running Gemini analysis...</span>
                    <span>{analysisProgress}%</span>
                  </div>
                  <Progress value={analysisProgress} className="h-2" />
                </div>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>

      {/* Gemini Analysis Results */}
      {geminiAnalysis && isGeminiLoaded && !isAnalyzing && (
        <div className="space-y-6">
          {/* Policy Analysis Card */}
          <Card className="shadow-marine border-0 relative overflow-hidden">
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="flex items-center">
                    <Brain className="w-5 h-5 mr-2 text-primary" />
                    Policy Analysis by Gemini AI
                  </CardTitle>
                  <CardDescription>
                    Comprehensive evaluation of environmental policy effectiveness and implementation
                  </CardDescription>
                </div>
                <div className="bg-muted/80 backdrop-blur-sm rounded-lg px-3 py-1.5 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <span className="text-xs font-medium">Powered by Gemini AI</span>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Policy Selection */}
              {policyMatches && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">Select policy for analysis</label>
                  <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                    {policyMatches.map((match) => (
                      <Button
                        key={match.document.id}
                        variant={selectedDocument?.id === match.document.id ? "default" : "outline"}
                        className="whitespace-nowrap"
                        onClick={() => setSelectedDocument(match.document)}
                      >
                        {match.document.title}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {/* Policy Summary */}
              <div className="bg-accent/10 rounded-lg p-4 italic border-l-4 border-accent">
                <p className="text-muted-foreground">{geminiAnalysis.summary}</p>
              </div>

              {/* Score Overview */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex justify-between items-center">
                      <div className="space-y-1">
                        <h3 className="font-medium">Policy Effectiveness</h3>
                        <p className="text-sm text-muted-foreground">Overall quality assessment</p>
                      </div>
                      {renderScoreGauge(geminiAnalysis.policyEffectiveness.score)}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <div className="flex justify-between items-center">
                      <div className="space-y-1">
                        <h3 className="font-medium">Environmental Impact</h3>
                        <p className="text-sm text-muted-foreground">Projected ecological effect</p>
                      </div>
                      {renderScoreGauge(geminiAnalysis.environmentalImpact.score)}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <div className="flex justify-between items-center">
                      <div className="space-y-1">
                        <h3 className="font-medium">Implementation Feasibility</h3>
                        <p className="text-sm text-muted-foreground">Practical deployment assessment</p>
                      </div>
                      {renderScoreGauge(geminiAnalysis.implementationFeasibility.score)}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Detailed Analysis Accordion */}
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="effectiveness">
                  <AccordionTrigger className="text-base font-medium">
                    Policy Effectiveness Analysis
                  </AccordionTrigger>
                  <AccordionContent className="space-y-4">
                    <p className="text-muted-foreground">{geminiAnalysis.policyEffectiveness.analysis}</p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <h4 className="font-medium text-sm flex items-center">
                          <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                          Strengths
                        </h4>
                        <ul className="space-y-1">
                          {geminiAnalysis.policyEffectiveness.strengths.map((strength, index) => (
                            <li key={index} className="text-sm pl-5 relative">
                              <span className="absolute left-0 top-2 w-1.5 h-1.5 rounded-full bg-green-500" />
                              {strength}
                            </li>
                          ))}
                        </ul>
                      </div>
                      
                      <div className="space-y-2">
                        <h4 className="font-medium text-sm flex items-center">
                          <AlertCircle className="w-4 h-4 text-amber-500 mr-2" />
                          Weaknesses
                        </h4>
                        <ul className="space-y-1">
                          {geminiAnalysis.policyEffectiveness.weaknesses.map((weakness, index) => (
                            <li key={index} className="text-sm pl-5 relative">
                              <span className="absolute left-0 top-2 w-1.5 h-1.5 rounded-full bg-amber-500" />
                              {weakness}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                    
                    <div className="space-y-2 pt-2 border-t">
                      <h4 className="font-medium text-sm">Recommendations</h4>
                      <ul className="space-y-1">
                        {geminiAnalysis.policyEffectiveness.recommendations.map((rec, index) => (
                          <li key={index} className="text-sm pl-5 relative">
                            <span className="absolute left-0 top-2 w-1.5 h-1.5 rounded-full bg-primary" />
                            {rec}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="environmental">
                  <AccordionTrigger className="text-base font-medium">
                    Environmental Impact Assessment
                  </AccordionTrigger>
                  <AccordionContent className="space-y-4">
                    <p className="text-muted-foreground">{geminiAnalysis.environmentalImpact.analysis}</p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <h4 className="font-medium text-sm flex items-center">
                          <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                          Potential Benefits
                        </h4>
                        <ul className="space-y-1">
                          {geminiAnalysis.environmentalImpact.potentialBenefits.map((benefit, index) => (
                            <li key={index} className="text-sm pl-5 relative">
                              <span className="absolute left-0 top-2 w-1.5 h-1.5 rounded-full bg-green-500" />
                              {benefit}
                            </li>
                          ))}
                        </ul>
                      </div>
                      
                      <div className="space-y-2">
                        <h4 className="font-medium text-sm flex items-center">
                          <AlertCircle className="w-4 h-4 text-amber-500 mr-2" />
                          Concerns
                        </h4>
                        <ul className="space-y-1">
                          {geminiAnalysis.environmentalImpact.concerns.map((concern, index) => (
                            <li key={index} className="text-sm pl-5 relative">
                              <span className="absolute left-0 top-2 w-1.5 h-1.5 rounded-full bg-amber-500" />
                              {concern}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="implementation">
                  <AccordionTrigger className="text-base font-medium">
                    Implementation Feasibility
                  </AccordionTrigger>
                  <AccordionContent className="space-y-4">
                    <p className="text-muted-foreground">{geminiAnalysis.implementationFeasibility.analysis}</p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <h4 className="font-medium text-sm flex items-center">
                          <AlertCircle className="w-4 h-4 text-amber-500 mr-2" />
                          Implementation Challenges
                        </h4>
                        <ul className="space-y-1">
                          {geminiAnalysis.implementationFeasibility.challenges.map((challenge, index) => (
                            <li key={index} className="text-sm pl-5 relative">
                              <span className="absolute left-0 top-2 w-1.5 h-1.5 rounded-full bg-amber-500" />
                              {challenge}
                            </li>
                          ))}
                        </ul>
                      </div>
                      
                      <div className="space-y-2">
                        <h4 className="font-medium text-sm flex items-center">
                          <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                          Proposed Solutions
                        </h4>
                        <ul className="space-y-1">
                          {geminiAnalysis.implementationFeasibility.solutions.map((solution, index) => (
                            <li key={index} className="text-sm pl-5 relative">
                              <span className="absolute left-0 top-2 w-1.5 h-1.5 rounded-full bg-green-500" />
                              {solution}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
                
                <AccordionItem value="comparative">
                  <AccordionTrigger className="text-base font-medium">
                    Comparative Policy Analysis
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-4">
                      <p className="text-sm text-muted-foreground">Analysis of similar policies and their outcomes in other jurisdictions</p>
                      
                      {geminiAnalysis.similarPolicies.map((policy, index) => (
                        <div key={index} className="bg-muted/30 rounded-lg p-4 space-y-2">
                          <div className="flex items-center justify-between">
                            <h4 className="font-medium">{policy.policy}</h4>
                            <Badge variant="outline">{policy.jurisdiction}</Badge>
                          </div>
                          <p className="text-sm">{policy.outcomes}</p>
                        </div>
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>
                
                <AccordionItem value="scientific">
                  <AccordionTrigger className="text-base font-medium">
                    Scientific Consensus
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-2">
                      <p className="text-muted-foreground">{geminiAnalysis.scientificConsensus}</p>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
              
              {/* Policy Text */}
              {selectedDocument && (
                <Card className="bg-muted/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">Policy Text</CardTitle>
                    <CardDescription>
                      {selectedDocument.title} - {selectedDocument.jurisdiction}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="max-h-[300px] overflow-y-auto p-4 bg-muted/50 rounded-md font-mono text-sm">
                      <pre className="whitespace-pre-wrap">{selectedDocument.content}</pre>
                    </div>
                  </CardContent>
                </Card>
              )}
            </CardContent>
            <CardFooter className="flex justify-between border-t pt-4">
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Brain className="w-3.5 h-3.5" />
                Analysis generated with Gemini AI
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm">
                  <Copy className="w-4 h-4 mr-1" />
                  Export
                </Button>
                <Button variant="default" size="sm" className="gap-1">
                  <MessageSquare className="w-4 h-4" />
                  Discuss with Gemini
                </Button>
              </div>
            </CardFooter>
          </Card>

          {/* Policy Compliance */}
          {policyMatches && (
            <Card className="shadow-marine border-0">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Search className="w-5 h-5 mr-2 text-accent" />
                  Policy Compliance Analysis
                </CardTitle>
                <CardDescription>
                  Found {policyMatches.length} relevant policies with compliance assessment
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {policyMatches.map((match, index) => (
                  <Card key={index} className="shadow-sm">
                    <CardContent className="pt-6 space-y-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-medium">{match.document.title}</h3>
                            <Badge className={getTypeColor(match.document.type)}>
                              {match.document.type}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">
                            {match.document.summary}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Globe className="w-3 h-3" />
                            {match.document.jurisdiction}
                            <span>•</span>
                            <span>Updated {match.document.lastUpdated}</span>
                            <span>•</span>
                            <span>{Math.round(match.document.relevanceScore * 100)}% relevance</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {getComplianceIcon(match.complianceStatus)}
                          <Badge className={getComplianceColor(match.complianceStatus)}>
                            {match.complianceStatus.toUpperCase()}
                          </Badge>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <h4 className="text-sm font-medium mb-1">Matched Sections:</h4>
                          <div className="flex flex-wrap gap-1">
                            {match.matchedSections.map((section, idx) => (
                              <Badge key={idx} variant="outline" className="text-xs">
                                {section}
                              </Badge>
                            ))}
                          </div>
                        </div>

                        <div>
                          <h4 className="text-sm font-medium mb-1">Recommendations:</h4>
                          <ul className="text-sm text-muted-foreground space-y-1">
                            {match.recommendations.map((rec, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span className="text-xs mt-1">•</span>
                                <span>{rec}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="flex gap-2 pt-2 border-t">
                        <Button size="sm" variant="outline">
                          View Full Document
                        </Button>
                        <Button 
                          size="sm" 
                          variant="default" 
                          onClick={() => setSelectedDocument(match.document)}
                        >
                          Analyze with Gemini
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};

export { EnhancedPolicyAnalyzer };