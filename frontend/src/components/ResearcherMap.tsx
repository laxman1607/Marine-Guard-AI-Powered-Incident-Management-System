import { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, Layers, Filter, AlertTriangle, Waves, ZoomIn, ZoomOut, Locate } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

interface PollutionIncident {
  id: string;
  lat: number;
  lng: number;
  type: string;
  severity: "low" | "medium" | "high" | "critical";
  date: string;
  status: "active" | "monitoring" | "resolved";
  description: string;
  imageUrl?: string;
  validationStatus?: "validated" | "pending" | "rejected";
}

interface ClusterStats {
  count: number;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  mostCommonType: string;
}

const MAPBOX_ACCESS_TOKEN = "pk.eyJ1IjoiZGVtby11c2VyIiwiYSI6ImNrbTZ1OG1jYTAwMDkycm55YzhkdmJraXIifQ.X_mH_6Sjr8llFSKnSH-IJQ"; // Replace with your actual token in production

const ResearcherMap = () => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const [selectedIncident, setSelectedIncident] = useState<PollutionIncident | null>(null);
  const [filterType, setFilterType] = useState<string>("all");
  const [filterSeverity, setFilterSeverity] = useState<string>("all");
  const [filterValidation, setFilterValidation] = useState<string>("all");
  const [clusteringEnabled, setClusteringEnabled] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<string>("satellite");
  const [mapLoaded, setMapLoaded] = useState<boolean>(false);
  const [clusterStats, setClusterStats] = useState<ClusterStats | null>(null);
  
  // Enhanced mock pollution incident data with more data points
  const incidents: PollutionIncident[] = [
    {
      id: "1",
      lat: 25.7617,
      lng: -80.1918,
      type: "Plastic Debris",
      severity: "high",
      date: "2024-01-15",
      status: "active",
      description: "Large accumulation of plastic waste detected via satellite imagery",
      validationStatus: "validated",
      imageUrl: "https://images.unsplash.com/photo-1591256986651-b1a69a3c0bf6?q=80&w=3088&auto=format&fit=crop"
    },
    {
      id: "2", 
      lat: 40.7128,
      lng: -74.0060,
      type: "Oil Spill",
      severity: "critical",
      date: "2024-01-14",
      status: "monitoring",
      description: "Oil contamination spreading along coastal areas",
      validationStatus: "validated",
      imageUrl: "https://images.unsplash.com/photo-1616681255209-297d15414525?q=80&w=3087&auto=format&fit=crop"
    },
    {
      id: "3",
      lat: 34.0522,
      lng: -118.2437,
      type: "Chemical Waste",
      severity: "medium",
      date: "2024-01-12",
      status: "resolved",
      description: "Industrial runoff contained and cleaned",
      validationStatus: "validated"
    },
    {
      id: "4",
      lat: 37.7749,
      lng: -122.4194,
      type: "Microplastics",
      severity: "high",
      date: "2024-01-10",
      status: "active",
      description: "High concentration of microplastics detected",
      validationStatus: "pending"
    },
    {
      id: "5",
      lat: 51.5074,
      lng: -0.1278,
      type: "Industrial Discharge",
      severity: "medium",
      date: "2024-02-15",
      status: "monitoring",
      description: "Chemical compounds from industrial zone detected in Thames River",
      validationStatus: "validated"
    },
    {
      id: "6",
      lat: 48.8566,
      lng: 2.3522,
      type: "Plastic Debris",
      severity: "low",
      date: "2024-02-10",
      status: "active",
      description: "Small plastic accumulation detected in Seine River",
      validationStatus: "pending"
    },
    {
      id: "7",
      lat: 35.6762,
      lng: 139.6503,
      type: "Chemical Waste",
      severity: "critical",
      date: "2024-01-05",
      status: "active",
      description: "Toxic chemical spill from industrial accident",
      validationStatus: "validated"
    },
    {
      id: "8",
      lat: 22.3193,
      lng: 114.1694,
      type: "Microplastics",
      severity: "high",
      date: "2024-03-01",
      status: "monitoring",
      description: "High microplastics concentration in harbor waters",
      validationStatus: "validated"
    },
    {
      id: "9",
      lat: -33.8688,
      lng: 151.2093,
      type: "Oil Spill",
      severity: "medium",
      date: "2024-02-20",
      status: "resolved",
      description: "Small vessel oil leak contained and cleaned",
      validationStatus: "validated"
    },
    {
      id: "10",
      lat: 1.3521,
      lng: 103.8198,
      type: "Industrial Discharge",
      severity: "high",
      date: "2024-01-25",
      status: "monitoring",
      description: "Ongoing monitoring of industrial discharge in coastal waters",
      validationStatus: "pending"
    },
    {
      id: "11",
      lat: 25.276987,
      lng: -80.109456,
      type: "Plastic Debris",
      severity: "medium",
      date: "2024-03-05",
      status: "active",
      description: "Floating plastic waste field detected off Florida Keys",
      validationStatus: "pending"
    },
    {
      id: "12",
      lat: 40.6635,
      lng: -73.9387,
      type: "Microplastics",
      severity: "medium",
      date: "2024-02-28",
      status: "active",
      description: "Elevated microplastic levels near New York Harbor",
      validationStatus: "validated"
    }
  ];

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-danger text-danger-foreground';
      case 'high': return 'bg-warning text-warning-foreground'; 
      case 'medium': return 'bg-accent text-accent-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-danger text-danger-foreground';
      case 'monitoring': return 'bg-warning text-warning-foreground';
      case 'resolved': return 'bg-success text-success-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const getValidationColor = (status?: string) => {
    switch (status) {
      case 'validated': return 'bg-success text-success-foreground';
      case 'pending': return 'bg-warning text-warning-foreground';
      case 'rejected': return 'bg-danger text-danger-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const filteredIncidents = incidents.filter(incident => {
    const typeMatch = filterType === "all" || incident.type.toLowerCase().includes(filterType.toLowerCase());
    const severityMatch = filterSeverity === "all" || incident.severity === filterSeverity;
    const validationMatch = filterValidation === "all" || incident.validationStatus === filterValidation;
    return typeMatch && severityMatch && validationMatch;
  });

  useEffect(() => {
    if (!mapContainerRef.current) return;
    
    mapboxgl.accessToken = MAPBOX_ACCESS_TOKEN;
    
    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: viewMode === 'satellite' 
        ? 'mapbox://styles/mapbox/satellite-streets-v12' 
        : 'mapbox://styles/mapbox/light-v11',
      center: [0, 30], // Initial center (mid-Atlantic)
      zoom: 1.5,
    });

    map.on('load', () => {
      setMapLoaded(true);
      
      // Add navigation controls
      map.addControl(new mapboxgl.NavigationControl(), 'top-right');
      
      // Add incident data source
      map.addSource('incidents', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: filteredIncidents.map(incident => ({
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: [incident.lng, incident.lat]
            },
            properties: {
              id: incident.id,
              type: incident.type,
              severity: incident.severity,
              status: incident.status,
              date: incident.date,
              description: incident.description,
              validationStatus: incident.validationStatus,
              imageUrl: incident.imageUrl
            }
          }))
        },
        cluster: clusteringEnabled,
        clusterMaxZoom: 14,
        clusterRadius: 50
      });

      // Add clusters layer
      map.addLayer({
        id: 'clusters',
        type: 'circle',
        source: 'incidents',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': [
            'step',
            ['get', 'point_count'],
            '#51bbd6', // 0-4 points
            5,
            '#f1f075', // 5-9 points
            10,
            '#f28cb1' // 10+ points
          ],
          'circle-radius': [
            'step',
            ['get', 'point_count'],
            20, // 0-4 points
            5,
            30, // 5-9 points
            10,
            40 // 10+ points
          ]
        }
      });

      // Add cluster count labels
      map.addLayer({
        id: 'cluster-count',
        type: 'symbol',
        source: 'incidents',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': '{point_count_abbreviated}',
          'text-font': ['DIN Offc Pro Medium', 'Arial Unicode MS Bold'],
          'text-size': 12
        }
      });

      // Add individual incident points
      map.addLayer({
        id: 'unclustered-point',
        type: 'circle',
        source: 'incidents',
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-color': [
            'match',
            ['get', 'severity'],
            'critical', '#ff0000',
            'high', '#ffaa00',
            'medium', '#ffe100',
            'low', '#009900',
            '#009900' // default
          ],
          'circle-radius': 12,
          'circle-stroke-width': 1,
          'circle-stroke-color': '#fff'
        }
      });

      // Add handling for cluster clicks
      map.on('click', 'clusters', (e) => {
        const features = map.queryRenderedFeatures(e.point, { layers: ['clusters'] });
        const clusterId = features[0].properties.cluster_id;
        
        const source = map.getSource('incidents') as mapboxgl.GeoJSONSource;
        source.getClusterExpansionZoom(
          clusterId,
          (err, zoom) => {
            if (err) return;

            const coordinates = (features[0].geometry as any).coordinates;
            map.easeTo({
              center: coordinates,
              zoom: zoom
            });

            // Calculate cluster stats
            source.getClusterLeaves(clusterId, Infinity, 0, (err, clusterFeatures) => {
              if (err || !clusterFeatures.length) return;
              
              const typeCounts: Record<string, number> = {};
              let criticalCount = 0;
              let highCount = 0;
              let mediumCount = 0;
              let lowCount = 0;

              clusterFeatures.forEach(feature => {
                const type = feature.properties.type;
                const severity = feature.properties.severity;
                
                // Count by type
                if (!typeCounts[type]) typeCounts[type] = 0;
                typeCounts[type]++;
                
                // Count by severity
                if (severity === 'critical') criticalCount++;
                else if (severity === 'high') highCount++;
                else if (severity === 'medium') mediumCount++;
                else lowCount++;
              });

              // Find most common type
              let mostCommonType = '';
              let maxCount = 0;
              
              Object.entries(typeCounts).forEach(([type, count]) => {
                if (count > maxCount) {
                  maxCount = count;
                  mostCommonType = type;
                }
              });

              setClusterStats({
                count: clusterFeatures.length,
                criticalCount,
                highCount,
                mediumCount,
                lowCount,
                mostCommonType
              });
            });
          }
        );
      });

      // Add handling for individual point clicks
      map.on('click', 'unclustered-point', (e) => {
        if (!e.features || !e.features[0] || !e.features[0].properties) return;
        
        const coordinates = (e.features[0].geometry as any).coordinates.slice();
        const props = e.features[0].properties;
        
        // Find the matching incident from our data
        const incident = incidents.find(inc => inc.id === props.id);
        if (incident) {
          setSelectedIncident(incident);
        }

        // Ensure that if the map is zoomed out such that multiple
        // copies of the feature are visible, the popup appears
        // over the copy being pointed to.
        while (Math.abs(e.lngLat.lng - coordinates[0]) > 180) {
          coordinates[0] += e.lngLat.lng > coordinates[0] ? 360 : -360;
        }
      });

      map.on('mouseenter', 'clusters', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      
      map.on('mouseleave', 'clusters', () => {
        map.getCanvas().style.cursor = '';
      });

      map.on('mouseenter', 'unclustered-point', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      
      map.on('mouseleave', 'unclustered-point', () => {
        map.getCanvas().style.cursor = '';
      });
    });

    mapRef.current = map;

    return () => {
      map.remove();
    };
  }, []);

  // Update map source when filters or clustering changes
  useEffect(() => {
    if (!mapRef.current || !mapLoaded) return;

    const map = mapRef.current;
    
    // Update the GeoJSON data source with filtered incidents
    const source = map.getSource('incidents') as mapboxgl.GeoJSONSource;
    if (source) {
      source.setData({
        type: 'FeatureCollection',
        features: filteredIncidents.map(incident => ({
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [incident.lng, incident.lat]
          },
          properties: {
            id: incident.id,
            type: incident.type,
            severity: incident.severity,
            status: incident.status,
            date: incident.date,
            description: incident.description,
            validationStatus: incident.validationStatus,
            imageUrl: incident.imageUrl
          }
        }))
      });
    }
  }, [filterType, filterSeverity, filterValidation, filteredIncidents]);

  // Update clustering mode
  useEffect(() => {
    if (!mapRef.current || !mapLoaded) return;
    
    // To update clustering, we need to recreate the source
    const map = mapRef.current;
    
    // Remove existing layers
    if (map.getLayer('clusters')) map.removeLayer('clusters');
    if (map.getLayer('cluster-count')) map.removeLayer('cluster-count');
    if (map.getLayer('unclustered-point')) map.removeLayer('unclustered-point');
    
    // Remove existing source
    if (map.getSource('incidents')) map.removeSource('incidents');
    
    // Recreate source with new clustering setting
    map.addSource('incidents', {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: filteredIncidents.map(incident => ({
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [incident.lng, incident.lat]
          },
          properties: {
            id: incident.id,
            type: incident.type,
            severity: incident.severity,
            status: incident.status,
            date: incident.date,
            description: incident.description,
            validationStatus: incident.validationStatus,
            imageUrl: incident.imageUrl
          }
        }))
      },
      cluster: clusteringEnabled,
      clusterMaxZoom: 14,
      clusterRadius: 50
    });
    
    // Recreate layers
    if (clusteringEnabled) {
      // Add clusters layer
      map.addLayer({
        id: 'clusters',
        type: 'circle',
        source: 'incidents',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': [
            'step',
            ['get', 'point_count'],
            '#51bbd6', // 0-4 points
            5,
            '#f1f075', // 5-9 points
            10,
            '#f28cb1' // 10+ points
          ],
          'circle-radius': [
            'step',
            ['get', 'point_count'],
            20, // 0-4 points
            5,
            30, // 5-9 points
            10,
            40 // 10+ points
          ]
        }
      });

      // Add cluster count labels
      map.addLayer({
        id: 'cluster-count',
        type: 'symbol',
        source: 'incidents',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': '{point_count_abbreviated}',
          'text-font': ['DIN Offc Pro Medium', 'Arial Unicode MS Bold'],
          'text-size': 12
        }
      });
    }

    // Add individual incident points
    map.addLayer({
      id: 'unclustered-point',
      type: 'circle',
      source: 'incidents',
      filter: ['!', ['has', 'point_count']],
      paint: {
        'circle-color': [
          'match',
          ['get', 'severity'],
          'critical', '#ff0000',
          'high', '#ffaa00',
          'medium', '#ffe100',
          'low', '#009900',
          '#009900' // default
        ],
        'circle-radius': 12,
        'circle-stroke-width': 1,
        'circle-stroke-color': '#fff'
      }
    });
  }, [clusteringEnabled]);

  // Update map style when viewMode changes
  useEffect(() => {
    if (!mapRef.current || !mapLoaded) return;
    
    const map = mapRef.current;
    map.setStyle(
      viewMode === 'satellite' 
        ? 'mapbox://styles/mapbox/satellite-streets-v12' 
        : 'mapbox://styles/mapbox/light-v11'
    );
    
    // Need to recreate layers after style change
    map.once('styledata', () => {
      if (!map.getSource('incidents')) {
        // Recreate source with new clustering setting
        map.addSource('incidents', {
          type: 'geojson',
          data: {
            type: 'FeatureCollection',
            features: filteredIncidents.map(incident => ({
              type: 'Feature',
              geometry: {
                type: 'Point',
                coordinates: [incident.lng, incident.lat]
              },
              properties: {
                id: incident.id,
                type: incident.type,
                severity: incident.severity,
                status: incident.status,
                date: incident.date,
                description: incident.description,
                validationStatus: incident.validationStatus,
                imageUrl: incident.imageUrl
              }
            }))
          },
          cluster: clusteringEnabled,
          clusterMaxZoom: 14,
          clusterRadius: 50
        });
        
        if (clusteringEnabled) {
          // Add clusters layer
          map.addLayer({
            id: 'clusters',
            type: 'circle',
            source: 'incidents',
            filter: ['has', 'point_count'],
            paint: {
              'circle-color': [
                'step',
                ['get', 'point_count'],
                '#51bbd6', // 0-4 points
                5,
                '#f1f075', // 5-9 points
                10,
                '#f28cb1' // 10+ points
              ],
              'circle-radius': [
                'step',
                ['get', 'point_count'],
                20, // 0-4 points
                5,
                30, // 5-9 points
                10,
                40 // 10+ points
              ]
            }
          });

          // Add cluster count labels
          map.addLayer({
            id: 'cluster-count',
            type: 'symbol',
            source: 'incidents',
            filter: ['has', 'point_count'],
            layout: {
              'text-field': '{point_count_abbreviated}',
              'text-font': ['DIN Offc Pro Medium', 'Arial Unicode MS Bold'],
              'text-size': 12
            }
          });
        }

        // Add individual incident points
        map.addLayer({
          id: 'unclustered-point',
          type: 'circle',
          source: 'incidents',
          filter: ['!', ['has', 'point_count']],
          paint: {
            'circle-color': [
              'match',
              ['get', 'severity'],
              'critical', '#ff0000',
              'high', '#ffaa00',
              'medium', '#ffe100',
              'low', '#009900',
              '#009900' // default
            ],
            'circle-radius': 12,
            'circle-stroke-width': 1,
            'circle-stroke-color': '#fff'
          }
        });
      }
    });
  }, [viewMode]);

  // Reset cluster stats when selected incident changes
  useEffect(() => {
    if (selectedIncident) {
      setClusterStats(null);
    }
  }, [selectedIncident]);

  const handleZoomToIncident = (incident: PollutionIncident) => {
    if (!mapRef.current) return;
    
    mapRef.current.flyTo({
      center: [incident.lng, incident.lat],
      zoom: 10,
      essential: true
    });
    
    setSelectedIncident(incident);
  };

  const handleFitAllPoints = () => {
    if (!mapRef.current || filteredIncidents.length === 0) return;
    
    const map = mapRef.current;
    
    // Calculate bounds that fit all filtered incidents
    const bounds = new mapboxgl.LngLatBounds();
    
    filteredIncidents.forEach(incident => {
      bounds.extend([incident.lng, incident.lat]);
    });
    
    map.fitBounds(bounds, {
      padding: 100
    });
  };

  return (
    <div className="space-y-6">
      <Card className="shadow-ocean border-0">
        <CardHeader>
          <CardTitle className="flex items-center">
            <MapPin className="w-5 h-5 mr-2 text-primary" />
            Marine Pollution Incidents Map
          </CardTitle>
          <CardDescription>
            Interactive visualization and clustering of global marine pollution incidents
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Map Controls */}
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-muted-foreground" />
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="plastic">Plastic Debris</SelectItem>
                  <SelectItem value="oil">Oil Spill</SelectItem>
                  <SelectItem value="chemical">Chemical Waste</SelectItem>
                  <SelectItem value="microplastics">Microplastics</SelectItem>
                  <SelectItem value="industrial">Industrial Discharge</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <Select value={filterSeverity} onValueChange={setFilterSeverity}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Severities</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={filterValidation} onValueChange={setFilterValidation}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by validation" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="validated">Validated</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex gap-2">
              <Button 
                variant={viewMode === "satellite" ? "default" : "outline"} 
                size="sm"
                onClick={() => setViewMode("satellite")}
              >
                <Layers className="w-4 h-4 mr-2" />
                Satellite
              </Button>
              
              <Button 
                variant={viewMode === "map" ? "default" : "outline"} 
                size="sm"
                onClick={() => setViewMode("map")}
              >
                <MapPin className="w-4 h-4 mr-2" />
                Map
              </Button>
            </div>
            
            <Button 
              variant={clusteringEnabled ? "default" : "outline"} 
              size="sm"
              onClick={() => setClusteringEnabled(!clusteringEnabled)}
              className="ml-auto"
            >
              {clusteringEnabled ? "Disable Clustering" : "Enable Clustering"}
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={handleFitAllPoints}
            >
              <Locate className="w-4 h-4 mr-2" />
              Fit to Data
            </Button>
          </div>

          {/* Map Container */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <div 
                ref={mapContainerRef}
                className="h-[600px] rounded-lg border border-border relative overflow-hidden"
              >
                {/* Loading state */}
                {!mapLoaded && (
                  <div className="absolute inset-0 flex items-center justify-center z-10 bg-white/80 dark:bg-black/80">
                    <div className="text-center space-y-4">
                      <Waves className="w-16 h-16 mx-auto text-primary animate-pulse" />
                      <div>
                        <p className="text-lg font-medium">Loading Map...</p>
                        <p className="text-sm text-muted-foreground">Please wait while we load the data</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Incident Details Panel */}
            <div className="space-y-4">
              {clusterStats ? (
                /* Cluster Stats */
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center">
                      <Layers className="w-4 h-4 mr-2 text-primary" />
                      Cluster Analysis
                    </CardTitle>
                    <CardDescription>
                      {clusterStats.count} incidents in this area
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <div className="text-sm mb-2 font-medium">Incident types:</div>
                      <div className="text-sm">
                        Most common: <Badge variant="outline">{clusterStats.mostCommonType}</Badge>
                      </div>
                    </div>
                    
                    <div>
                      <div className="text-sm mb-2 font-medium">Severity distribution:</div>
                      <div className="flex flex-wrap gap-2">
                        {clusterStats.criticalCount > 0 && (
                          <Badge className="bg-danger text-danger-foreground">
                            {clusterStats.criticalCount} Critical
                          </Badge>
                        )}
                        {clusterStats.highCount > 0 && (
                          <Badge className="bg-warning text-warning-foreground">
                            {clusterStats.highCount} High
                          </Badge>
                        )}
                        {clusterStats.mediumCount > 0 && (
                          <Badge className="bg-accent text-accent-foreground">
                            {clusterStats.mediumCount} Medium
                          </Badge>
                        )}
                        {clusterStats.lowCount > 0 && (
                          <Badge className="bg-muted text-muted-foreground">
                            {clusterStats.lowCount} Low
                          </Badge>
                        )}
                      </div>
                    </div>
                    
                    <Button variant="outline" size="sm" className="w-full" onClick={() => setClusterStats(null)}>
                      Close Cluster View
                    </Button>
                  </CardContent>
                </Card>
              ) : selectedIncident ? (
                /* Selected Incident Details */
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-base">{selectedIncident.type}</CardTitle>
                      <Badge className={`${getSeverityColor(selectedIncident.severity)}`}>
                        {selectedIncident.severity}
                      </Badge>
                    </div>
                    <CardDescription>
                      Reported on {new Date(selectedIncident.date).toLocaleDateString()}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {selectedIncident.imageUrl && (
                      <div className="aspect-video rounded-md overflow-hidden">
                        <img 
                          src={selectedIncident.imageUrl} 
                          alt={selectedIncident.type}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    
                    <div>
                      <h4 className="text-sm font-medium mb-1">Description:</h4>
                      <p className="text-sm text-muted-foreground">{selectedIncident.description}</p>
                    </div>
                    
                    <div className="flex flex-col gap-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Status:</span>
                        <Badge className={`${getStatusColor(selectedIncident.status)}`}>
                          {selectedIncident.status}
                        </Badge>
                      </div>
                      
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Validation:</span>
                        <Badge className={`${getValidationColor(selectedIncident.validationStatus)}`}>
                          {selectedIncident.validationStatus || 'Unknown'}
                        </Badge>
                      </div>
                      
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Coordinates:</span>
                        <span className="text-sm text-muted-foreground">
                          {selectedIncident.lat.toFixed(4)}, {selectedIncident.lng.toFixed(4)}
                        </span>
                      </div>
                    </div>
                    
                    <div className="pt-2 flex gap-2">
                      <Button variant="outline" size="sm" className="w-full" onClick={() => setSelectedIncident(null)}>
                        Close Details
                      </Button>
                      <Button size="sm" className="w-full">
                        Export Data
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                /* List of Incidents */
                <>
                  <h3 className="font-medium flex items-center">
                    <AlertTriangle className="w-4 h-4 mr-2" />
                    Incidents ({filteredIncidents.length})
                  </h3>
                  
                  <div className="space-y-3 max-h-[520px] overflow-y-auto">
                    {filteredIncidents.map((incident) => (
                      <Card 
                        key={incident.id}
                        className="cursor-pointer transition-all hover:shadow-marine hover:border-primary"
                        onClick={() => handleZoomToIncident(incident)}
                      >
                        <CardContent className="p-4 space-y-2">
                          <div className="flex items-start justify-between">
                            <h4 className="font-medium text-sm">{incident.type}</h4>
                            <Badge className={`text-xs ${getSeverityColor(incident.severity)}`}>
                              {incident.severity}
                            </Badge>
                          </div>
                          
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {incident.description}
                          </p>
                          
                          <div className="flex items-center justify-between">
                            <Badge variant="outline" className="text-xs">
                              {incident.validationStatus || "unknown"}
                            </Badge>
                            <span className="text-xs text-muted-foreground">{incident.date}</span>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Map Legend */}
          <div className="flex flex-wrap gap-4 items-center pt-4 border-t">
            <span className="text-sm font-medium">Legend:</span>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-500"></div>
              <span className="text-xs">Critical</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-amber-500"></div>
              <span className="text-xs">High</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-yellow-300"></div>
              <span className="text-xs">Medium</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-600"></div>
              <span className="text-xs">Low</span>
            </div>
            
            {clusteringEnabled && (
              <>
                <div className="border-l pl-4 ml-2">
                  <span className="text-sm font-medium mr-2">Clusters:</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-[#51bbd6]"></div>
                  <span className="text-xs">1-4 incidents</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-[#f1f075]"></div>
                  <span className="text-xs">5-9 incidents</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-[#f28cb1]"></div>
                  <span className="text-xs">10+ incidents</span>
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export { ResearcherMap };