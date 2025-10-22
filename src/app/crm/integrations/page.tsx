
"use client";

import PageTitle from '@/components/ui/page-title';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link as LinkIcon, AlertTriangle } from 'lucide-react'; // Use Link Lucide icon
import HubspotContactList from '@/components/crm/HubspotContactList'; // Import the HubSpot component
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import Bitrix24ContactList from '@/components/crm/Bitrix24ContactList';
import ZohoContactList from '@/components/crm/ZohoContactList';

export default function CrmIntegrationsPage() {

  return (
    <div className="space-y-8">
      <PageTitle
        title="CRM Integrations"
        description="View and interact with data from your connected CRM platforms."
      />

       <Alert variant="default" className="border-blue-300 bg-blue-50 dark:border-blue-700 dark:bg-blue-900/30">
          <LinkIcon className="h-4 w-4 !text-blue-600 dark:!text-blue-400" />
          <AlertTitle className="text-blue-700 dark:text-blue-300">Integration Status & Data Fetching</AlertTitle>
          <AlertDescription className="text-blue-600 dark:text-blue-400">
            Connect your external CRMs via the <a href="/settings?tab=integrations" className="font-medium underline">Settings &gt; API Keys</a> page.
            Functionality here depends on valid API keys/credentials being configured in Settings (stored locally in your browser for this demo).
            Data for HubSpot and Bitrix24 is fetched live via server Actions using the locally stored keys.
            Full integration, especially for OAuth-based services like Zoho, requires backend development beyond this prototype.
          </AlertDescription>
        </Alert>

      <Tabs defaultValue="hubspot" className="w-full">
        <TabsList className="flex flex-wrap h-auto justify-start mb-6">
          <TabsTrigger value="hubspot">HubSpot</TabsTrigger>
          <TabsTrigger value="zoho">Zoho CRM</TabsTrigger>
          <TabsTrigger value="bitrix24">Bitrix24</TabsTrigger>
        </TabsList>

        <TabsContent value="hubspot">
          <HubspotContactList />
        </TabsContent>

        <TabsContent value="zoho">
           <ZohoContactList />
        </TabsContent>

        <TabsContent value="bitrix24">
             <Bitrix24ContactList />
        </TabsContent>
      </Tabs>
    </div>
  );
}
