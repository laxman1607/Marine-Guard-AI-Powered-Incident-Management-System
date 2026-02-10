import { useMemo, useState } from 'react';
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, ZoomIn, ZoomOut, Layers } from 'lucide-react';

interface Incident {
  id: string;
  latitude: number;
  longitude: number;
  incident_class?: string;
  severity?: string;
  location?: string;
  status?: string;
}

interface Cluster {
  id: number;
  centerLat: number;
  centerLon: number;
  incidents: Incident[];
  severity: string;
}

interface IncidentClusterMapProps {
  incidents: Incident[];
}

// K-means clustering algorithm for grouping nearby incidents
function kMeansClustering(incidents: Incident[], k: number = 5): Cluster[] {
  if (incidents.length === 0) return [];
  if (incidents.length <= k) {
    // If we have fewer incidents than clusters, each incident is its own cluster
    return incidents.map((inc, idx) => ({
      id: idx,
      centerLat: inc.latitude,
      centerLon: inc.longitude,
      incidents: [inc],
      severity: inc.severity || 'low',
    }));
  }

  // Initialize centroids randomly
  const centroids = incidents
    .sort(() => Math.random() - 0.5)
    .slice(0, k)
    .map(inc => ({ lat: inc.latitude, lon: inc.longitude }));

  let clusters: Cluster[] = [];
  let iterations = 0;
  const maxIterations = 50;

  while (iterations < maxIterations) {
    // Assign incidents to nearest centroid
    const newClusters: Incident[][] = Array.from({ length: k }, () => []);
    
    incidents.forEach(incident => {
      let minDist = Infinity;
      let clusterIndex = 0;

      centroids.forEach((centroid, idx) => {
        const dist = Math.sqrt(
          Math.pow(incident.latitude - centroid.lat, 2) +
          Math.pow(incident.longitude - centroid.lon, 2)
        );
        if (dist < minDist) {
          minDist = dist;
          clusterIndex = idx;
        }
      });

      newClusters[clusterIndex].push(incident);
    });

    // Update centroids
    let changed = false;
    centroids.forEach((centroid, idx) => {
      if (newClusters[idx].length === 0) return;

      const newLat = newClusters[idx].reduce((sum, inc) => sum + inc.latitude, 0) / newClusters[idx].length;
      const newLon = newClusters[idx].reduce((sum, inc) => sum + inc.longitude, 0) / newClusters[idx].length;

      if (Math.abs(centroid.lat - newLat) > 0.0001 || Math.abs(centroid.lon - newLon) > 0.0001) {
        changed = true;
      }

      centroid.lat = newLat;
      centroid.lon = newLon;
    });

    // Convert to cluster objects
    clusters = centroids.map((centroid, idx) => {
      const clusterIncidents = newClusters[idx];
      // Determine cluster severity based on most severe incident
      const severityPriority = { critical: 4, high: 3, medium: 2, low: 1 };
      const maxSeverity = clusterIncidents.reduce((max, inc) => {
        const incSeverity = inc.severity || 'low';
        const incPriority = severityPriority[incSeverity as keyof typeof severityPriority] || 1;
        const maxPriority = severityPriority[max as keyof typeof severityPriority] || 1;
        return incPriority > maxPriority ? incSeverity : max;
      }, 'low');

      return {
        id: idx,
        centerLat: centroid.lat,
        centerLon: centroid.lon,
        incidents: clusterIncidents,
        severity: maxSeverity,
      };
    });

    if (!changed) break;
    iterations++;
  }

  return clusters.filter(cluster => cluster.incidents.length > 0);
}

export default function IncidentClusterMap({ incidents }: IncidentClusterMapProps) {
  const [selectedCluster, setSelectedCluster] = useState<Cluster | null>(null);
  const [clusterCount, setClusterCount] = useState(5);
  const [showHeatmap, setShowHeatmap] = useState(false);

  // Filter incidents with valid coordinates
  const validIncidents = useMemo(() => {
    return incidents.filter(inc => 
      inc.latitude && 
      inc.longitude && 
      !isNaN(inc.latitude) && 
      !isNaN(inc.longitude)
    );
  }, [incidents]);

  // Calculate clusters
  const clusters = useMemo(() => {
    return kMeansClustering(validIncidents, clusterCount);
  }, [validIncidents, clusterCount]);

  // Calculate map bounds
  const mapBounds = useMemo(() => {
    if (validIncidents.length === 0) {
      return { minLat: -90, maxLat: 90, minLon: -180, maxLon: 180 };
    }

    const lats = validIncidents.map(inc => inc.latitude);
    const lons = validIncidents.map(inc => inc.longitude);

    return {
      minLat: Math.min(...lats) - 1,
      maxLat: Math.max(...lats) + 1,
      minLon: Math.min(...lons) - 1,
      maxLon: Math.max(...lons) + 1,
    };
  }, [validIncidents]);

  const mapToPixel = (lat: number, lon: number, width: number, height: number) => {
    const x = ((lon - mapBounds.minLon) / (mapBounds.maxLon - mapBounds.minLon)) * width;
    const y = height - ((lat - mapBounds.minLat) / (mapBounds.maxLat - mapBounds.minLat)) * height;
    return { x, y };
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return '#ef4444';
      case 'high': return '#f97316';
      case 'medium': return '#eab308';
      case 'low': return '#22c55e';
      default: return '#9ca3af';
    }
  };

  const mapWidth = 800;
  const mapHeight = 500;

  if (validIncidents.length === 0) {
    return (
      <div className="flex items-center justify-center h-96 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
        <div className="text-center">
          <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-2" />
          <p className="text-gray-500">No incidents with location data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-4 p-4 bg-gray-50 rounded-lg">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium">Clusters:</label>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setClusterCount(Math.max(2, clusterCount - 1))}
            disabled={clusterCount <= 2}
          >
            <ZoomOut className="h-4 w-4" />
          </Button>
          <span className="text-sm font-semibold min-w-[2rem] text-center">{clusterCount}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setClusterCount(Math.min(10, clusterCount + 1))}
            disabled={clusterCount >= 10}
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
        </div>

        <Button
          variant={showHeatmap ? "default" : "outline"}
          size="sm"
          onClick={() => setShowHeatmap(!showHeatmap)}
        >
          <Layers className="h-4 w-4 mr-2" />
          {showHeatmap ? 'Hide' : 'Show'} Heatmap
        </Button>

        <div className="flex items-center gap-2 ml-auto">
          <span className="text-sm font-medium">Total Incidents:</span>
          <Badge variant="secondary">{validIncidents.length}</Badge>
          <span className="text-sm font-medium">Clusters:</span>
          <Badge variant="secondary">{clusters.length}</Badge>
        </div>
      </div>

      {/* Map Visualization */}
      <div className="relative bg-blue-50 rounded-lg overflow-hidden border-2 border-blue-200" style={{ height: mapHeight }}>
        <svg width="100%" height={mapHeight} viewBox={`0 0 ${mapWidth} ${mapHeight}`} className="w-full h-full">
          {/* Grid lines */}
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#cbd5e1" strokeWidth="0.5" opacity="0.3"/>
            </pattern>
          </defs>
          <rect width={mapWidth} height={mapHeight} fill="url(#grid)" />

          {/* Heatmap overlay */}
          {showHeatmap && clusters.map(cluster => {
            const pos = mapToPixel(cluster.centerLat, cluster.centerLon, mapWidth, mapHeight);
            const radius = Math.sqrt(cluster.incidents.length) * 30;
            return (
              <circle
                key={`heat-${cluster.id}`}
                cx={pos.x}
                cy={pos.y}
                r={radius}
                fill={getSeverityColor(cluster.severity)}
                opacity={0.2}
              />
            );
          })}

          {/* Cluster circles */}
          {clusters.map(cluster => {
            const pos = mapToPixel(cluster.centerLat, cluster.centerLon, mapWidth, mapHeight);
            const size = Math.max(20, Math.min(60, 15 + cluster.incidents.length * 3));
            const isSelected = selectedCluster?.id === cluster.id;

            return (
              <g
                key={cluster.id}
                onClick={() => setSelectedCluster(cluster)}
                style={{ cursor: 'pointer' }}
                className="transition-transform hover:scale-110"
              >
                {/* Outer ring for selected cluster */}
                {isSelected && (
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={size + 5}
                    fill="none"
                    stroke="#3b82f6"
                    strokeWidth="3"
                    opacity="0.8"
                  />
                )}
                
                {/* Main cluster circle */}
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={size}
                  fill={getSeverityColor(cluster.severity)}
                  opacity={isSelected ? 0.9 : 0.7}
                  stroke="white"
                  strokeWidth="2"
                />
                
                {/* Incident count */}
                <text
                  x={pos.x}
                  y={pos.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="fill-white font-bold"
                  style={{ fontSize: `${Math.max(12, size / 3)}px`, pointerEvents: 'none' }}
                >
                  {cluster.incidents.length}
                </text>
              </g>
            );
          })}

          {/* Individual incident markers (small dots) */}
          {!showHeatmap && validIncidents.map((incident, idx) => {
            const pos = mapToPixel(incident.latitude, incident.longitude, mapWidth, mapHeight);
            return (
              <circle
                key={`incident-${idx}`}
                cx={pos.x}
                cy={pos.y}
                r={3}
                fill={getSeverityColor(incident.severity || 'low')}
                opacity={0.6}
                stroke="white"
                strokeWidth="1"
              />
            );
          })}
        </svg>

        {/* Legend */}
        <div className="absolute bottom-4 right-4 bg-white p-3 rounded-lg shadow-lg border">
          <div className="text-xs font-semibold mb-2">Severity</div>
          <div className="space-y-1">
            {['critical', 'high', 'medium', 'low'].map(severity => (
              <div key={severity} className="flex items-center gap-2">
                <div
                  className="w-4 h-4 rounded"
                  style={{ backgroundColor: getSeverityColor(severity) }}
                />
                <span className="text-xs capitalize">{severity}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Cluster Details */}
      {selectedCluster && (
        <div className="p-4 bg-white rounded-lg border-2 border-blue-200">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-semibold flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Cluster #{selectedCluster.id + 1} Details
            </h4>
            <Button variant="ghost" size="sm" onClick={() => setSelectedCluster(null)}>
              Close
            </Button>
          </div>
          
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <div className="text-xs text-muted-foreground">Incidents in Cluster</div>
              <div className="text-2xl font-bold">{selectedCluster.incidents.length}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Severity Level</div>
              <Badge className="mt-1" style={{ backgroundColor: getSeverityColor(selectedCluster.severity) }}>
                {selectedCluster.severity.toUpperCase()}
              </Badge>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Center Latitude</div>
              <div className="text-sm font-mono">{selectedCluster.centerLat.toFixed(6)}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Center Longitude</div>
              <div className="text-sm font-mono">{selectedCluster.centerLon.toFixed(6)}</div>
            </div>
          </div>

          <div className="max-h-48 overflow-y-auto">
            <div className="text-sm font-semibold mb-2">Incidents in this cluster:</div>
            <div className="space-y-2">
              {selectedCluster.incidents.map((incident, idx) => (
                <div key={idx} className="text-xs p-2 bg-gray-50 rounded border">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{incident.incident_class || 'Unknown Type'}</span>
                    <Badge variant="outline" className="text-xs">
                      {incident.status || 'reported'}
                    </Badge>
                  </div>
                  {incident.location && (
                    <div className="text-muted-foreground mt-1">{incident.location}</div>
                  )}
                  <div className="text-muted-foreground mt-1">
                    {incident.latitude.toFixed(4)}, {incident.longitude.toFixed(4)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
