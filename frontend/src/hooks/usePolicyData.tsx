import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';

export interface Policy {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  created_at: string;
  updated_at: string;
  created_by: string;
  implementation_date?: string;
  target_region?: string;
  impact_level?: string;
  regulatory_body?: string;
  compliance_rate: number;
  budget_allocated?: number;
  enforcement_mechanism?: string;
  related_policies: string[];
  tags: string[];
}

export interface PolicyStatistics {
  total_policies: number;
  by_status: { [key: string]: number };
  by_category: { [key: string]: number };
  by_impact_level: { [key: string]: number };
  average_compliance: number;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

async function apiRequest(endpoint: string, options: RequestInit & { token?: string } = {}) {
  const { token, ...fetchOptions } = options;
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }),
    ...fetchOptions.headers,
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...fetchOptions,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Request failed' }));
    throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
  }

  return response.json();
}

export function usePolicyData() {
  const { token } = useAuth();
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [statistics, setStatistics] = useState<PolicyStatistics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPolicies = useCallback(async (filters?: {
    category?: string;
    status?: string;
    impact_level?: string;
  }) => {
    if (!token) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const queryParams = new URLSearchParams();
      if (filters?.category) queryParams.append('category', filters.category);
      if (filters?.status) queryParams.append('status', filters.status);
      if (filters?.impact_level) queryParams.append('impact_level', filters.impact_level);
      
      const queryString = queryParams.toString();
      const endpoint = `/policies/${queryString ? `?${queryString}` : ''}`;
      
      const data = await apiRequest(endpoint, { token });
      setPolicies(data.policies || []);
    } catch (err: any) {
      console.error('Error fetching policies:', err);
      setError(err.message || 'Failed to fetch policies');
      setPolicies([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  const fetchStatistics = useCallback(async () => {
    if (!token) return;
    
    try {
      const data = await apiRequest('/policies/statistics', { token });
      setStatistics(data);
    } catch (err: any) {
      console.error('Error fetching statistics:', err);
    }
  }, [token]);

  const createPolicy = useCallback(async (policyData: Partial<Policy>) => {
    if (!token) throw new Error('Authentication required');
    
    try {
      const data = await apiRequest('/policies/', {
        method: 'POST',
        body: JSON.stringify(policyData),
        token,
      });
      
      await fetchPolicies();
      await fetchStatistics();
      return data.policy;
    } catch (err: any) {
      console.error('Error creating policy:', err);
      throw err;
    }
  }, [token, fetchPolicies, fetchStatistics]);

  const updatePolicy = useCallback(async (policyId: string, updates: Partial<Policy>) => {
    if (!token) throw new Error('Authentication required');
    
    try {
      const data = await apiRequest(`/policies/${policyId}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
        token,
      });
      
      await fetchPolicies();
      await fetchStatistics();
      return data.policy;
    } catch (err: any) {
      console.error('Error updating policy:', err);
      throw err;
    }
  }, [token, fetchPolicies, fetchStatistics]);

  const deletePolicy = useCallback(async (policyId: string) => {
    if (!token) throw new Error('Authentication required');
    
    try {
      await apiRequest(`/policies/${policyId}`, {
        method: 'DELETE',
        token,
      });
      
      await fetchPolicies();
      await fetchStatistics();
      return true;
    } catch (err: any) {
      console.error('Error deleting policy:', err);
      throw err;
    }
  }, [token, fetchPolicies, fetchStatistics]);

  useEffect(() => {
    if (token) {
      fetchPolicies();
      fetchStatistics();
    }
  }, [token, fetchPolicies, fetchStatistics]);

  return {
    policies,
    statistics,
    loading,
    error,
    fetchPolicies,
    fetchStatistics,
    createPolicy,
    updatePolicy,
    deletePolicy,
  };
}
