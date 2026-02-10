import { useState, useEffect } from 'react';
import { useAuth } from './useAuth';
import { apiRequest } from '@/lib/api';

interface PollutionIncident {
  id: string;
  name: string;
  description: string;
  latitude: number;
  longitude: number;
  incident_class: string; // From backend
  severity: 'low' | 'medium' | 'high' | 'critical';
  reporter_id: string;
  image_path?: string | null;
  annotated_image_path?: string | null; // Object detection annotated image
  detection_results?: Array<{
    class: string;
    confidence: number;
    bbox: number[];
  }> | null; // Object detection results
  created_at: string;
  status?: 'reported' | 'verified' | 'investigating' | 'resolved' | 'rejected';
  // Validator feedback
  validator_comment?: string;
  validated_by?: string;
  validated_at?: string;
  // Frontend specific properties
  title?: string; // Will use name or fallback to a truncated description
  pollution_type?: 'plastic' | 'oil_spill' | 'debris' | 'chemical' | 'other';
  // These will be derived from the incident data in the UI
  reporter_name?: string;
  reporter_organization?: string;
}

// Mock data to use when API connection fails
const mockIncidents: PollutionIncident[] = [
  {
    id: 'mock-001',
    name: 'Plastic debris near coastal area',
    description: 'Large concentration of plastic waste washing up on the northern section of the beach. Mostly consumer packaging.',
    incident_class: 'Plastic Debris',
    severity: 'medium',
    latitude: 34.0522,
    longitude: -118.2437,
    reporter_id: 'current-user', // This will be replaced with the actual user ID
    image_path: null,
    status: 'reported',
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
    title: 'Plastic debris near coastal area',
    pollution_type: 'plastic'
  },
  {
    id: 'mock-002',
    name: 'Oil spill from small vessel',
    description: 'Small oil slick observed extending approximately 50m from a recreational vessel. Appears to be engine oil.',
    incident_class: 'Oil Spill',
    severity: 'high',
    latitude: 37.7749,
    longitude: -122.4194,
    reporter_id: 'current-user', // This will be replaced with the actual user ID
    image_path: null,
    status: 'verified',
    created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(), // 1 week ago
    title: 'Oil spill from small vessel',
    pollution_type: 'oil_spill'
  },
  {
    id: 'mock-003',
    name: 'Unknown chemical discharge',
    description: 'Discolored water with strong chemical odor coming from industrial outflow pipe. Marine life affected in vicinity.',
    incident_class: 'Chemical Waste',
    severity: 'critical',
    latitude: 40.7128,
    longitude: -74.0060,
    reporter_id: 'current-user', // This will be replaced with the actual user ID
    image_path: null,
    status: 'investigating',
    created_at: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(), // 2 weeks ago
    title: 'Unknown chemical discharge',
    pollution_type: 'chemical'
  }
];

export function usePollutionData() {
  const [incidents, setIncidents] = useState<PollutionIncident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [usesMockData, setUsesMockData] = useState(false);
  const { profile, token } = useAuth();

  const fetchIncidents = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Try to get data from the backend API
      try {
        const response = await apiRequest<{ incidents: PollutionIncident[] }>('/incidents/list', {
          token
        });
        
        if (!response || !response.incidents) throw new Error('Invalid response from API');
        
        // Process incidents to ensure they match our interface
        const processedIncidents = response.incidents.map(incident => ({
          ...incident,
          // Ensure title is set (use name or fallback to a truncated description)
          title: incident.name || incident.description.substring(0, 30) + '...',
          // Set pollution_type based on incident_class if not explicitly provided
          pollution_type: incident.pollution_type || mapIncidentClassToPollutionType(incident.incident_class)
        }));
        
        setIncidents(processedIncidents);
        setUsesMockData(false);
      } catch (err: any) {
        // If API fails, use mock data
        console.error('Error fetching incidents from API:', err);
        
        // Use mock data but update reporter_id to match current user
        if (profile) {
          const mocksWithCurrentUser = mockIncidents.map(incident => ({
            ...incident,
            reporter_id: profile.id
          }));
          setIncidents(mocksWithCurrentUser);
        } else {
          setIncidents(mockIncidents);
        }
        
        setUsesMockData(true);
        // Don't set error here since we're falling back to mock data
      }
    } catch (err: any) {
      setError(err.message);
      console.error('Error in usePollutionData:', err);
    } finally {
      setLoading(false);
    }
  };
  
  // Helper function to map incident_class to pollution_type
  const mapIncidentClassToPollutionType = (incidentClass: string): 'plastic' | 'oil_spill' | 'debris' | 'chemical' | 'other' => {
    const lowerClass = incidentClass.toLowerCase();
    if (lowerClass.includes('plastic')) return 'plastic';
    if (lowerClass.includes('oil')) return 'oil_spill';
    if (lowerClass.includes('debris')) return 'debris';
    if (lowerClass.includes('chemical')) return 'chemical';
    return 'other';
  };

  const createIncident = async (incident: Omit<PollutionIncident, 'id' | 'created_at' | 'incident_class' | 'severity'>) => {
    try {
      try {
        // Create a FormData object for the backend API which expects multipart/form-data
        const formData = new FormData();
        formData.append('description', incident.description);
        formData.append('latitude', incident.latitude.toString());
        formData.append('longitude', incident.longitude.toString());
        formData.append('name', incident.name || incident.title || '');
        
        // Add image if available
        if (incident.image_path && typeof incident.image_path === 'object') {
          formData.append('image', incident.image_path);
        }
        
        // Call the classify endpoint which will create the incident
        const response = await apiRequest<{ incident_id: string; incident_class: string; severity: string }>('/incidents/classify', {
          method: 'POST',
          body: formData,
          token,
          // Don't set Content-Type as the browser will set it with the boundary parameter
        });
        
        // Refresh the list to get the newly created incident
        await fetchIncidents();
        return response;
      } catch (err: any) {
        // If API fails, handle the new incident locally with mock data
        console.error('Error creating incident via API:', err);
        
        // Create a mock incident and add it to our state
        const mockNewIncident: PollutionIncident = {
          ...incident,
          id: `mock-${Date.now()}`,
          created_at: new Date().toISOString(),
          incident_class: 'Unknown',
          severity: 'medium',
          status: 'reported',
          reporter_id: profile?.id || 'current-user',
        };
        
        setIncidents(prevIncidents => [mockNewIncident, ...prevIncidents]);
        setUsesMockData(true);
        return { incident_id: mockNewIncident.id, incident_class: mockNewIncident.incident_class, severity: mockNewIncident.severity };
      }
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const updateIncident = async (id: string, updates: Partial<PollutionIncident>) => {
    try {
      // Currently, the backend doesn't support general updates
      // This is a placeholder for future implementation
      console.warn("General incident update not yet implemented in backend API");
      
      // For now, just update locally if using mock data
      if (usesMockData) {
        setIncidents(prevIncidents => 
          prevIncidents.map(incident => 
            incident.id === id ? { ...incident, ...updates } : incident
          )
        );
        return { ...incidents.find(incident => incident.id === id), ...updates };
      } else {
        throw new Error("General incident update not supported by backend API");
      }
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  // Special function for validators to update incident status
  const updateIncidentStatus = async (
    id: string, 
    status: 'validated' | 'rejected' | 'investigating',
    comment?: string
  ) => {
    try {
      if (usesMockData) {
        // Update locally if using mock data
        setIncidents(prevIncidents => 
          prevIncidents.map(incident => 
            incident.id === id ? { 
              ...incident, 
              status: mapBackendToFrontendStatus(status),
              validator_comment: comment 
            } : incident
          )
        );
        return true;
      }
      
      // Call the backend API to update the status
      await apiRequest(`/incidents/update-status/${id}`, {
        method: 'POST',
        body: JSON.stringify({ 
          status,
          comment: comment || undefined // Only include comment if it has a value
        }),
        token,
      });
      
      // Refresh the incidents list to get updated data
      await fetchIncidents();
      return true;
    } catch (err: any) {
      console.error('Error updating incident status:', err);
      setError(err.message);
      return false;
    }
  };
  
  // Map backend status values to frontend status values
  const mapBackendToFrontendStatus = (status: string): 'reported' | 'verified' | 'investigating' | 'resolved' | 'rejected' => {
    switch (status) {
      case 'validated':
        return 'verified';
      case 'rejected':
        return 'rejected'; // Keep rejected as rejected, not reported
      case 'investigating':
        return 'investigating';
      case 'resolved':
        return 'resolved';
      default:
        return 'reported';
    }
  };

  const deleteIncident = async (id: string) => {
    try {
      // Currently, the backend doesn't support deleting incidents
      // This is a placeholder for future implementation
      console.warn("Incident deletion not yet implemented in backend API");
      
      // For now, just update locally if using mock data
      if (usesMockData) {
        setIncidents(prevIncidents => 
          prevIncidents.filter(incident => incident.id !== id)
        );
      } else {
        throw new Error("Incident deletion not supported by backend API");
      }
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  useEffect(() => {
    // Only fetch incidents if we have a token (user is logged in)
    if (token) {
      fetchIncidents();
      
      // Set up polling interval to refresh data periodically (every 30 seconds)
      const intervalId = setInterval(() => {
        fetchIncidents();
      }, 30000);
      
      // Clean up interval on unmount
      return () => {
        clearInterval(intervalId);
      };
    }
  }, [profile?.id, token]); // Re-run when user profile or token changes

  return {
    incidents,
    loading,
    error,
    usesMockData,
    fetchIncidents,
    createIncident,
    updateIncident,
    updateIncidentStatus,
    deleteIncident
  };
}