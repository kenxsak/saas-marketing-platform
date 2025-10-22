"use client";

import { getCompany } from '@/lib/saas-data';
import { decryptApiKey } from '@/lib/encryption';
import type { StoredApiKeys } from '@/types/integrations';

export async function fetchCompanyApiKeysAction(companyId: string): Promise<{
  success: boolean;
  apiKeys?: StoredApiKeys;
  companyName?: string;
  error?: string;
}> {
  try {
    const company = await getCompany(companyId);
    
    if (!company) {
      return {
        success: false,
        error: 'Company not found',
      };
    }

    const storedKeys = company.apiKeys || {};
    const decryptedKeys: StoredApiKeys = {};
    
    for (const [serviceId, serviceKeys] of Object.entries(storedKeys)) {
      if (!serviceKeys || typeof serviceKeys !== 'object') continue;
      
      decryptedKeys[serviceId as keyof StoredApiKeys] = {};
      
      for (const [fieldId, value] of Object.entries(serviceKeys as Record<string, any>)) {
        if (value === null || value === undefined) {
          decryptedKeys[serviceId as keyof StoredApiKeys]![fieldId] = '';
          continue;
        }
        
        if (typeof value === 'string' || (typeof value === 'object' && value !== null)) {
          try {
            decryptedKeys[serviceId as keyof StoredApiKeys]![fieldId] = await decryptApiKey(value);
          } catch (err) {
            console.warn(`Failed to decrypt ${serviceId}.${fieldId}, using empty string`, err);
            decryptedKeys[serviceId as keyof StoredApiKeys]![fieldId] = '';
          }
        } else {
          decryptedKeys[serviceId as keyof StoredApiKeys]![fieldId] = String(value);
        }
      }
    }

    return {
      success: true,
      apiKeys: decryptedKeys,
      companyName: company.name || undefined,
    };
  } catch (err) {
    console.error('Failed to fetch company API keys:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to load API keys',
    };
  }
}
