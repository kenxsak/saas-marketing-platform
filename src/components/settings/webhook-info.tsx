
"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ClipboardCopy, Info, Link2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useEffect, useState } from 'react';
import { Label } from '@/components/ui/label';

const MOCK_WEBHOOK_BASE_URL = "https://api.omniflow.example.com/webhooks";

interface WebhookEndpoint {
  id: string;
  name: string;
  description: string;
  url?: string; // URL will be generated on client
  eventExamples: string[];
}

const webhookEndpoints: WebhookEndpoint[] = [
  {
    id: 'crm-lead-created',
    name: 'CRM Lead Created',
    description: 'Triggered when a new lead is created in your external CRM. Use this to sync new leads into OmniFlow or trigger automated follow-ups.',
    eventExamples: ['New lead in Salesforce', 'New contact in HubSpot with "lead" status'],
  },
  {
    id: 'email-unsubscribe',
    name: 'Email Unsubscribe',
    description: 'Triggered when a contact unsubscribes from your email marketing platform. Use this to update contact preferences in OmniFlow.',
    eventExamples: ['Unsubscribe event from Brevo', 'Contact marked as "unsubscribed" in Mailchimp'],
  },
   {
    id: 'payment-successful',
    name: 'Payment Successful',
    description: 'Triggered when a payment is successfully processed by your payment gateway. Use this to update lead status to "Won" or trigger fulfillment.',
    eventExamples: ['Stripe charge.succeeded', 'PayPal payment.sale.completed'],
  }
];

export default function WebhookInfo() {
  const { toast } = useToast();
  const [generatedEndpoints, setGeneratedEndpoints] = useState<WebhookEndpoint[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Use window.location.origin to get the current base URL. Fallback for server rendering.
    const baseUrl = typeof window !== 'undefined' ? `${window.location.origin}/api/webhooks` : MOCK_WEBHOOK_BASE_URL;
    const tenantId = "demo-user-123"; // This would be dynamic in a real app
    setGeneratedEndpoints(
      webhookEndpoints.map(endpoint => ({
        ...endpoint,
        url: `${baseUrl}/${endpoint.id}?tenant=${tenantId}`
      }))
    );
  }, []);

  const handleCopyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      toast({ title: 'Copied to Clipboard!', description: 'Webhook URL copied.' });
    }).catch(err => {
      toast({ title: 'Copy Failed', description: 'Could not copy URL to clipboard.', variant: 'destructive' });
      console.error('Failed to copy text: ', err);
    });
  };

  if (!mounted) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Webhook Configuration</CardTitle>
           <CardDescription>Information about integrating with OmniFlow via webhooks.</CardDescription>
        </CardHeader>
        <CardContent>
          <p>Loading webhook information...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Webhook Configuration</CardTitle>
        <CardDescription>
          Integrate external services with OmniFlow using webhooks. These are example URLs.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <Alert>
          <Info className="h-4 w-4" />
          <AlertTitle>Understanding Webhooks</AlertTitle>
          <AlertDescription>
            Webhooks allow external applications to send real-time data to OmniFlow when specific events occur (e.g., a new lead in your CRM, an email unsubscribe).
            You would configure these URLs in your external services. OmniFlow would then listen for incoming data at these endpoints to trigger automations or update records.
            <strong>Actual webhook processing requires backend server implementation (e.g. Next.js API Routes or Firebase Cloud Functions).</strong>
          </AlertDescription>
        </Alert>

        {generatedEndpoints.map(endpoint => (
          <div key={endpoint.id} className="p-4 border rounded-lg">
            <h3 className="font-semibold text-foreground flex items-center">
              <Link2 className="mr-2 h-5 w-5 text-primary" />
              {endpoint.name}
            </h3>
            <p className="text-sm text-muted-foreground mt-1 mb-2">{endpoint.description}</p>
            <div className="mb-2">
                <Label htmlFor={`webhook-url-${endpoint.id}`} className="text-xs font-medium">Example Webhook URL:</Label>
                <div className="flex items-center gap-2 mt-1">
                    <input
                    id={`webhook-url-${endpoint.id}`}
                    type="text"
                    readOnly
                    value={endpoint.url || ''}
                    className="w-full p-2 border rounded-md bg-muted text-sm text-muted-foreground"
                    />
                    <Button variant="outline" size="icon" onClick={() => endpoint.url && handleCopyToClipboard(endpoint.url)} aria-label="Copy webhook URL">
                        <ClipboardCopy className="h-4 w-4" />
                    </Button>
                </div>
            </div>
            <div>
                <p className="text-xs font-medium text-muted-foreground">Example Trigger Events:</p>
                <ul className="list-disc list-inside pl-2 text-xs text-muted-foreground">
                    {endpoint.eventExamples.map((ex, idx) => <li key={idx}>{ex}</li>)}
                </ul>
            </div>
          </div>
        ))}
         <Alert variant="default" className="bg-blue-50 border-blue-300 dark:bg-blue-900/30 dark:border-blue-700">
            <Info className="h-4 w-4 !text-blue-600 dark:!text-blue-400" />
            <AlertTitle className="text-blue-700 dark:text-blue-300">Developer Note</AlertTitle>
            <AlertDescription className="text-blue-600 dark:text-blue-400">
                The webhook URLs displayed here are for demonstration and use the application URL defined in your .env file. In a production environment, these URLs would be unique, secured, and point to your actual backend service.
                OmniFlow&apos;s backend would need to be developed to listen for and process POST requests at these endpoints, typically verifying signatures and parsing JSON payloads.
            </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}
