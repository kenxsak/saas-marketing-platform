
"use client";

import { useState, useEffect, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { sendTwilioSms, type SendTwilioSmsInput } from '@/ai/flows/send-twilio-sms-flow';
import { generateSmsContent, type GenerateSmsContentInput } from '@/ai/flows/generate-sms-content-flow';
import { Loader2, Send, Wand2 } from 'lucide-react';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import Link from 'next/link';
import { useAuth } from '@/hooks/use-auth';

export default function SendSmsForm() {
  const [toPhoneNumber, setToPhoneNumber] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isDraftingWithAi, setIsDraftingWithAi] = useState(false);
  
  const [twilioFromPhoneNumber, setTwilioFromPhoneNumber] = useState('');
  const [twilioAccountSid, setTwilioAccountSid] = useState('');
  const [twilioAuthToken, setTwilioAuthToken] = useState('');

  const { toast } = useToast();
  const { appUser, company } = useAuth();

  const [aiRecipientName, setAiRecipientName] = useState('');
  const [aiMessageContext, setAiMessageContext] = useState('');
  const [aiDesiredOutcome, setAiDesiredOutcome] = useState('');
  const [businessName, setBusinessName] = useState('');

  useEffect(() => {
    if (company) {
        const twilioKeys = company.apiKeys?.twilio;
        if (twilioKeys) {
            setTwilioFromPhoneNumber(twilioKeys.phoneNumber || '');
            setTwilioAccountSid(twilioKeys.accountSid || '');
            setTwilioAuthToken(twilioKeys.authToken || '');
        }
        setBusinessName(company.name || 'Your Company');
    }
  }, [company]);

  const handleAiDraftSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!aiMessageContext || !aiDesiredOutcome) {
        toast({ title: "AI Inputs Missing", description: "Please provide Message Context and Desired Outcome for AI drafting.", variant: "destructive" });
        return;
    }
    setIsDraftingWithAi(true);
    try {
        const result = await generateSmsContent({
            recipientName: aiRecipientName,
            messageContext: aiMessageContext,
            desiredOutcome: aiDesiredOutcome,
            businessName: businessName,
        });
        setMessageBody(result.suggestedSmsBody);
        toast({ title: "AI SMS Drafted!", description: "Review and edit the message below."});
    } catch (error: any) {
        toast({ title: "AI Drafting Failed", description: error.message || "Could not generate SMS draft.", variant: "destructive"});
    } finally {
        setIsDraftingWithAi(false);
    }
  };

  const handleSendSmsSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!toPhoneNumber || !messageBody) {
      toast({ title: 'Error', description: 'Recipient phone number and message body are required.', variant: 'destructive' });
      return;
    }
     if (!twilioAccountSid || !twilioAuthToken || !twilioFromPhoneNumber) {
        toast({ title: 'Twilio Not Configured', description: 'Please set your Twilio Account SID, Auth Token, and From Phone Number in Settings.', variant: 'destructive' });
        return;
    }
    
    setIsLoading(true);

    const smsInput: SendTwilioSmsInput = {
      accountSid: twilioAccountSid,
      authToken: twilioAuthToken,
      toPhoneNumber: toPhoneNumber,
      messageBody: messageBody,
      fromPhoneNumber: twilioFromPhoneNumber,
    };

    try {
      const result = await sendTwilioSms(smsInput);
      if (result.success) {
        toast({ title: 'SMS Sent', description: `SMS to ${toPhoneNumber} queued. SID: ${result.sid || 'N/A'}` });
      } else {
        toast({ title: 'SMS Send Failed', description: result.error || 'An unknown error occurred.', variant: 'destructive' });
      }
    } catch (error: any) {
      toast({ title: 'Error', description: error.message || 'Failed to send SMS.', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
        <Card className="border-dashed">
            <CardHeader>
                <CardTitle className="text-lg flex items-center">
                    <Wand2 className="mr-2 h-5 w-5 text-primary"/>AI SMS Message Drafter
                </CardTitle>
            </CardHeader>
            <form onSubmit={handleAiDraftSubmit}>
                <CardContent className="space-y-3">
                    <div>
                        <Label htmlFor="ai-recipient-name">Recipient Name (Optional, for AI)</Label>
                        <Input id="ai-recipient-name" value={aiRecipientName} onChange={e => setAiRecipientName(e.target.value)} placeholder="e.g., Jane Doe"/>
                    </div>
                    <div>
                        <Label htmlFor="ai-message-context">Message Context/Purpose * (for AI)</Label>
                        <Input id="ai-message-context" value={aiMessageContext} onChange={e => setAiMessageContext(e.target.value)} placeholder="e.g., Appointment reminder, Special offer" required/>
                    </div>
                    <div>
                        <Label htmlFor="ai-desired-outcome">Desired Outcome * (for AI)</Label>
                        <Input id="ai-desired-outcome" value={aiDesiredOutcome} onChange={e => setAiDesiredOutcome(e.target.value)} placeholder="e.g., Confirm appointment, Visit link" required/>
                    </div>
                </CardContent>
                <CardFooter>
                    <Button type="submit" variant="outline" disabled={isDraftingWithAi || !aiMessageContext || !aiDesiredOutcome}>
                        {isDraftingWithAi && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Draft with AI
                    </Button>
                </CardFooter>
            </form>
        </Card>

        {(!twilioAccountSid || !twilioAuthToken || !twilioFromPhoneNumber) && (
            <Alert variant="destructive" className="mt-4">
                <AlertTitle>Twilio Not Configured</AlertTitle>
                <AlertDescription>
                    Please set your Twilio Account SID, Auth Token, and a "From" Phone Number in the <Link href="/settings?tab=integrations" className="underline font-semibold">Settings</Link> page to send SMS.
                </AlertDescription>
            </Alert>
        )}

        <form onSubmit={handleSendSmsSubmit} className="space-y-4 pt-6 border-t">
            <h3 className="text-md font-semibold text-foreground">Final SMS Details:</h3>
            <div>
                <Label htmlFor="sms-to">To Phone Number * (e.g., +12223334444)</Label>
                <Input 
                id="sms-to" 
                value={toPhoneNumber} 
                onChange={(e) => setToPhoneNumber(e.target.value)} 
                placeholder="Enter recipient's full phone number"
                required 
                type="tel"
                />
            </div>
            <div>
                <Label htmlFor="sms-from">From Twilio Number</Label>
                <Input 
                id="sms-from" 
                value={twilioFromPhoneNumber} 
                readOnly 
                disabled
                placeholder="Configure in Settings -> API Keys -> Twilio"
                />
            </div>
            <div>
                <Label htmlFor="sms-body">Message * (Max 160 chars for standard SMS)</Label>
                <Textarea
                id="sms-body"
                value={messageBody}
                onChange={(e) => setMessageBody(e.target.value)}
                rows={4}
                maxLength={160} 
                required
                className="min-h-[100px]"
                placeholder="Type your SMS message here or use AI draft..."
                />
                <p className="text-xs text-muted-foreground mt-1 text-right">{messageBody.length}/160 characters</p>
            </div>
            <div className="flex justify-end">
                <Button type="submit" disabled={isLoading || !toPhoneNumber || !messageBody || !twilioAccountSid || !twilioAuthToken || !twilioFromPhoneNumber}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                <Send className="mr-2 h-4 w-4" /> Send SMS
                </Button>
            </div>
        </form>
    </div>
  );
}
