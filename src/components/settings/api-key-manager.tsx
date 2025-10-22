
"use client";

import type { ChangeEvent } from 'react'; 
import { useEffect, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Info, Eye, EyeOff, Trash2, ExternalLink, CheckCircle, AlertTriangle, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { ApiServiceIntegration, StoredApiKeys } from '@/types/integrations';
import { Badge } from "@/components/ui/badge"; 
import { useAuth } from '@/hooks/use-auth';
import { getCompany, updateCompanyApiKeys } from '@/lib/saas-data';

const initialServices: ApiServiceIntegration[] = [
  {
    id: 'googleAi',
    name: 'Google AI (Gemini for Genkit)',
    description: 'Genkit AI flows require a Google AI API key. You can use the globally configured key or override it here for your company.',
    fields: [
      { id: 'apiKey', label: 'Company-Specific API Key (Overrides Global)', value: '', isProtected: true, placeholder: 'Enter your own Google AI API Key', helperText: "Leave blank to use the app's default key (if configured on the server). If you enter a key here, it will be used for all AI features for your company." },
    ],
    documentationLink: 'https://aistudio.google.com/app/apikey',
    isConfigured: false,
    authType: 'apiKey',
  },
  {
    id: 'brevo',
    name: 'Brevo',
    description: 'For sending email campaigns and transactional emails.',
    fields: [
      { id: 'apiKey', label: 'API Key (v3)', value: '', isProtected: true, placeholder: 'xkeysib-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx-xxxxxxxxxxxxxx', helperText: 'Used for all Brevo-related features. Required for sending emails and fetching campaigns.' },
      { id: 'senderEmail', label: 'Sender Email', value: '', isProtected: false, placeholder: 'e.g., support@yourcompany.com', helperText: 'REQUIRED for automated invitations: A verified sender email in your Brevo account. This must be a domain you own and have verified in Brevo.'},
      { id: 'senderName', label: 'Sender Name', value: '', isProtected: false, placeholder: 'e.g., Your Company Team', helperText: 'REQUIRED for automated invitations: The display name shown in invitation emails (e.g., "Acme Corp Team").'},
      { id: 'defaultListId', label: 'Default List ID for New Contacts (Optional)', value: '', isProtected: false, placeholder: 'e.g., 2', helperText: 'If not set, a system default will be used. Find this in your Brevo account (Contacts > Lists).'},
    ],
    documentationLink: 'https://developers.brevo.com/docs/getting-started',
    isConfigured: false,
    authType: 'apiKey',
  },
  {
    id: 'twilio',
    name: 'Twilio',
    description: 'For sending SMS notifications and managing SMS logs.',
    fields: [
      { id: 'accountSid', label: 'Account SID', value: '', placeholder: 'ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxx', helperText: 'Your main Twilio account identifier.' },
      { id: 'authToken', label: 'Auth Token', value: '', isProtected: true, placeholder: 'your_auth_token', helperText: 'Your secret Twilio token.' },
      { id: 'phoneNumber', label: 'Default Twilio Phone Number', value: '', placeholder: '+1234567890 (with country code)', helperText:"Your Twilio phone number used for sending SMS."},
    ],
    documentationLink: 'https://www.twilio.com/docs/usage/secure-credentials',
    isConfigured: false,
     authType: 'apiKey', // Account SID + Auth Token
  },
  {
    id: 'hubspot',
    name: 'HubSpot',
    description: 'For accessing CRM data like contacts and companies.',
    fields: [
      { id: 'apiKey', label: 'Private App Access Token', value: '', isProtected: true, placeholder: 'pat-na1-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx', helperText: "Create a Private App in your HubSpot settings. The key you store here is used for fetching the Contact List." },
      { id: 'portalId', label: 'HubSpot Portal ID', value: '', isProtected: false, placeholder: 'e.g., 242730395', helperText: "Your HubSpot portal ID. Find it in the top-right menu of your HubSpot account or in the URL." },
    ],
    documentationLink: 'https://developers.hubspot.com/docs/api/private-apps',
    isConfigured: false,
    authType: 'apiKey', // Using Private App Token simplifies demo
  },
  {
    id: 'zoho',
    name: 'Zoho CRM',
    description: 'For interacting with Zoho CRM data (Requires Server-Side Setup for OAuth).',
    fields: [
      { id: 'clientId', label: 'Client ID', value: '', placeholder: 'Zoho Client ID (Requires OAuth setup)', helperText: 'OAuth 2.0 needed for full integration.' },
      { id: 'clientSecret', label: 'Client Secret', value: '', isProtected: true, placeholder: 'Zoho Client Secret (Requires OAuth setup)' },
      { id: 'refreshToken', label: 'Refresh Token (Manual/Backend)', value: '', isProtected: true, placeholder: 'Requires backend OAuth flow' },
      { id: 'domain', label: 'API Domain', value: '', placeholder: 'e.g., www.zohoapis.com or www.zohoapis.eu', helperText: 'Find in Zoho API docs (e.g., .com, .eu, .in)'},
    ],
    documentationLink: 'https://www.zoho.com/crm/developer/docs/api/v2/oauth-overview.html',
    isConfigured: false,
    authType: 'oauth', // Primarily OAuth
  },
  {
    id: 'bitrix24',
    name: 'Bitrix24',
    description: 'For accessing Bitrix24 CRM data (Requires Webhook/App Setup).',
    fields: [
      { id: 'webhookUrl', label: 'Inbound Webhook URL', value: '', isProtected: true, placeholder: 'https://yourdomain.bitrix24.com/rest/1/yourwebhookcode/', helperText: 'Create an Inbound Webhook in Bitrix24 Developer Resources. The URL you store here is used for fetching the Contact List.' },
       { id: 'userId', label: 'User ID (for Webhook)', value: '', placeholder: 'e.g., 1 (optional for this demo)', helperText: 'User ID associated with the webhook (optional for basic contact list demo).' },
    ],
    documentationLink: 'https://training.bitrix24.com/rest_help/rest_sum/preface.php',
    isConfigured: false,
    authType: 'other', // Webhook based
  },
];


export default function ApiKeyManager() {
  const [services, setServices] = useState<ApiServiceIntegration[]>(initialServices);
  const [isClientLoading, setIsClientLoading] = useState(true);
  const [isSaving, setIsSaving] = useState<Record<string, boolean>>({});
  const [showProtected, setShowProtected] = useState<Record<string, Record<string, boolean>>>({});
  const { toast } = useToast();
  const { appUser } = useAuth();

  const loadKeysFromDb = useCallback(async () => {
    if (!appUser?.companyId) {
      if(appUser) setIsClientLoading(false);
      return;
    }
    
    setIsClientLoading(true);
    const companyData = await getCompany(appUser.companyId);
    const storedKeys = companyData?.apiKeys;

    const initialShowProtectedState: Record<string, Record<string, boolean>> = {};

    const updatedServices = initialServices.map(service => {
      initialShowProtectedState[service.id] = {};
      service.fields.forEach(field => {
        if (field.isProtected) {
          initialShowProtectedState[service.id][field.id] = false;
        }
      });

      let serviceIsConfigured = false;
      let fieldsWithValues = service.fields.map(field => ({ ...field, value: '' })); // Reset values first
      
      if (storedKeys) {
        const serviceKeys = storedKeys[service.id];
        if (serviceKeys) {
             const essentialFields = service.fields.filter(f => !f.label.includes('(Optional)') && f.id !== 'userId' && f.id !== 'defaultListId' && f.id !== 'portalId' && f.id !== 'senderEmail'); 
             serviceIsConfigured = essentialFields.every(field => !!serviceKeys[field.id] && serviceKeys[field.id].trim() !== '');

            fieldsWithValues = service.fields.map(field => ({
              ...field,
              value: serviceKeys[field.id] || '',
            }));
        }
      }
      return { ...service, fields: fieldsWithValues, isConfigured: serviceIsConfigured };
    });

    setServices(updatedServices);
    setShowProtected(initialShowProtectedState);
    setIsClientLoading(false);
  }, [appUser]);

  useEffect(() => {
    loadKeysFromDb();
  }, [loadKeysFromDb]);


  const handleInputChange = (serviceId: string, fieldId: string, value: string) => {
    setServices(prevServices =>
      prevServices.map(service =>
        service.id === serviceId
          ? {
              ...service,
              fields: service.fields.map(field =>
                field.id === fieldId ? { ...field, value } : field
              ),
            }
          : service
      )
    );
  };

  const handleSaveKeys = async (serviceId: string) => {
    const serviceToSave = services.find(s => s.id === serviceId);
    if (!serviceToSave || !appUser?.companyId) return;

    setIsSaving(prev => ({...prev, [serviceId]: true}));
    
    try {
      const companyData = await getCompany(appUser.companyId);
      const currentApiKeys = companyData?.apiKeys || {};
      
      const newServiceKeys: Record<string, string> = {};
      serviceToSave.fields.forEach(field => {
        newServiceKeys[field.id] = field.value.trim();
      });
      
      const updatedApiKeys = { ...currentApiKeys, [serviceId]: newServiceKeys };
      
      await updateCompanyApiKeys(appUser.companyId, updatedApiKeys);

      // Refresh local state to show correct configured status
      await loadKeysFromDb();

      toast({ title: `${serviceToSave.name} API Keys Saved`, description: `API keys for ${serviceToSave.name} have been securely updated.` });
    } catch (error) {
      console.error(`Failed to save API keys for ${serviceId}`, error);
      toast({ title: `Error Saving ${serviceToSave.name} Keys`, description: 'Could not save API keys to the database.', variant: 'destructive' });
    } finally {
        setIsSaving(prev => ({...prev, [serviceId]: false}));
    }
  };

  const handleClearKeys = async (serviceId: string) => {
     if (!appUser?.companyId) return;
     setIsSaving(prev => ({...prev, [serviceId]: true}));

     try {
        const companyData = await getCompany(appUser.companyId);
        const currentApiKeys = companyData?.apiKeys || {};
        delete currentApiKeys[serviceId];
        
        await updateCompanyApiKeys(appUser.companyId, currentApiKeys);

        // Refresh local state
        await loadKeysFromDb();

        const serviceName = services.find(s => s.id === serviceId)?.name || 'Service';
        toast({ title: `${serviceName} API Keys Cleared`, description: `API keys for ${serviceName} have been removed from the database.` });
    } catch (error) {
        console.error(`Failed to clear API keys for ${serviceId}`, error);
        toast({ title: `Error Clearing Keys`, description: `Could not clear API keys for ${services.find(s=>s.id === serviceId)?.name}.`, variant: 'destructive' });
    } finally {
        setIsSaving(prev => ({...prev, [serviceId]: false}));
    }
  };

  const toggleShowProtected = (serviceId: string, fieldId: string) => {
    setShowProtected(prev => ({
      ...prev,
      [serviceId]: {
        ...prev[serviceId],
        [fieldId]: !prev[serviceId]?.[fieldId],
      },
    }));
  };

  if (isClientLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>API Integrations</CardTitle>
          <CardDescription>Manage API keys for connected services.</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-32">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="ml-2">Loading API key settings...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>API Integrations & Connected Services</CardTitle>
        <CardDescription>
          Manage API keys and connection details for external services. Keys are stored securely in the database for your company.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <Alert variant="destructive" className="bg-yellow-50 border-yellow-300 dark:bg-yellow-900/30 dark:border-yellow-700">
          <AlertTriangle className="h-4 w-4 !text-yellow-600 dark:!text-yellow-400" />
          <AlertTitle className="text-yellow-700 dark:text-yellow-300">IMPORTANT: API Key Security</AlertTitle>
          <AlertDescription className="text-yellow-600 dark:text-yellow-400">
            Handle your API keys with care. They provide direct access to your accounts on external services. Never share them publicly.
          </AlertDescription>
        </Alert>

        {services.map(service => (
          <Card key={service.id} className="overflow-hidden shadow-md">
            <CardHeader className="flex flex-row items-start justify-between bg-muted/50 p-4 border-b">
                <div className="flex-1">
                    <CardTitle className="text-lg flex items-center gap-2">
                        {service.name}
                        {service.isConfigured ? <CheckCircle className="h-5 w-5 text-green-500" title="Configured" /> : <AlertTriangle className="h-5 w-5 text-orange-400" title="Not Configured"/>}
                    </CardTitle>
                    {service.description && <CardDescription className="text-xs mt-1 pr-4">{service.description}</CardDescription>}
                    {service.authType === 'oauth' && <Badge variant="outline" className="mt-1 text-xs">OAuth 2.0 Required</Badge>}
                     {service.authType === 'other' && <Badge variant="outline" className="mt-1 text-xs">Webhook/App Setup</Badge>}
                </div>
                {service.documentationLink && (
                <Button variant="outline" size="sm" asChild className="flex-shrink-0">
                    <a href={service.documentationLink} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-1 h-3 w-3" /> API Docs
                    </a>
                </Button>
                )}
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              {service.fields.map(field => (
                <div key={field.id} className="space-y-1">
                  <Label htmlFor={`${service.id}-${field.id}`}>{field.label}</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id={`${service.id}-${field.id}`}
                      type={field.isProtected && !showProtected[service.id]?.[field.id] ? 'password' : 'text'}
                      value={field.value}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => handleInputChange(service.id, field.id, e.target.value)}
                      placeholder={field.placeholder || `Enter ${field.label}`}
                      className="flex-grow"
                      disabled={isSaving[service.id]}
                    />
                    {field.isProtected && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => toggleShowProtected(service.id, field.id)}
                        aria-label={showProtected[service.id]?.[field.id] ? 'Hide key' : 'Show key'}
                        disabled={isSaving[service.id]}
                      >
                        {showProtected[service.id]?.[field.id] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    )}
                  </div>
                   {field.helperText && <p className="text-xs text-muted-foreground mt-1">{field.helperText}</p>}
                </div>
              ))}
              <div className="flex justify-end gap-2 pt-2">
                  <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleClearKeys(service.id)}
                      disabled={isSaving[service.id] || !service.isConfigured}
                      title={!service.isConfigured ? "No keys to clear" : `Clear saved ${service.name} keys`}
                  >
                    {isSaving[service.id] ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                    Clear
                  </Button>
                  <Button
                      size="sm"
                      onClick={() => handleSaveKeys(service.id)}
                      disabled={isSaving[service.id]}
                      title={`Save ${service.name} keys to database`}
                  >
                    {isSaving[service.id] ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Save {service.name} Keys
                  </Button>
                </div>
            </CardContent>
          </Card>
        ))}
         <Alert>
            <Info className="h-4 w-4" />
            <AlertTitle>Reminder on API Key Usage</AlertTitle>
            <AlertDescription>
                Keys entered here are stored in the database and scoped to your company. The global Google AI key in the app's `.env` file is used as a fallback if a company-specific key is not provided here.
            </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}
