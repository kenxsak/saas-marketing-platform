"use client";

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Send, BotIcon } from 'lucide-react';
import { submitPublicLeadAction, type SubmitPublicLeadResponse, type SubmitPublicLeadInput } from '@/actions/public-lead-actions';
import { addStoredLead } from '@/lib/mock-data'; // Client-side storage access
import { logActivity } from '@/lib/activity-log';


export default function PublicLeadCapturePage() {
  const [formData, setFormData] = useState<SubmitPublicLeadInput>({
    name: '',
    email: '',
    phone: '',
    message: '',
    website_url: '', // Honeypot field
  });
  const [isLoading, setIsLoading] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<SubmitPublicLeadResponse | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    // Clear error for the field being edited
    if (formErrors[name]) {
      setFormErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setSubmissionResult(null);
    setFormErrors({});

    const result = await submitPublicLeadAction(formData);

    if (result.success && result.leadData) {
      setSubmissionResult(result);
      // If the action was successful, add the returned lead data to local storage
      addStoredLead(result.leadData);
      logActivity({ description: `New lead "${result.leadData.name}" captured from public form.`, type: 'lead' });
    } else if (result.errors) {
      const errorsMap = result.errors.reduce((acc, error) => {
        acc[error.field] = error.message;
        return acc;
      }, {} as Record<string, string>);
      setFormErrors(errorsMap);
      setSubmissionResult({ success: false, message: result.message, errors: result.errors });
    } else {
      // Handle generic server errors without field specifics
       setSubmissionResult({ success: false, message: result.message || "An unexpected error occurred." });
    }

    setIsLoading(false);
  };
  
  if (submissionResult?.success) {
    return (
      <div className="w-full max-w-md text-center">
         <BotIcon className="mx-auto h-16 w-16 text-primary mb-4" />
        <h2 className="text-2xl font-semibold">Thank You!</h2>
        <p className="text-muted-foreground mt-2">{submissionResult.message}</p>
      </div>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Contact Us</CardTitle>
        <CardDescription>We'd love to hear from you. Please fill out the form below.</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="name">Full Name *</Label>
            <Input id="name" name="name" value={formData.name} onChange={handleChange} required />
            {formErrors.name && <p className="text-sm text-destructive mt-1">{formErrors.name}</p>}
          </div>
          <div className="space-y-1">
            <Label htmlFor="email">Email *</Label>
            <Input id="email" name="email" type="email" value={formData.email} onChange={handleChange} required />
            {formErrors.email && <p className="text-sm text-destructive mt-1">{formErrors.email}</p>}
          </div>
          <div className="space-y-1">
            <Label htmlFor="phone">Phone Number *</Label>
            <Input id="phone" name="phone" type="tel" value={formData.phone} onChange={handleChange} required />
            <p className="text-xs text-muted-foreground mt-1">Include country code for WhatsApp, e.g., +919876543210.</p>
            {formErrors.phone && <p className="text-sm text-destructive mt-1">{formErrors.phone}</p>}
          </div>
          <div className="space-y-1">
            <Label htmlFor="message">Message</Label>
            <Textarea id="message" name="message" value={formData.message || ''} onChange={handleChange} rows={4} />
          </div>
           {/* Honeypot field - visually hidden */}
          <div className="absolute w-0 h-0 overflow-hidden">
            <label htmlFor="website_url">Do not fill this out</label>
            <input 
              type="text" 
              id="website_url" 
              name="website_url"
              tabIndex={-1} 
              autoComplete="off"
              value={formData.website_url || ''}
              onChange={handleChange}
            />
          </div>
        </CardContent>
        <CardFooter className="flex flex-col items-stretch gap-4">
           {submissionResult && !submissionResult.success && (
              <p className="text-sm text-destructive text-center">{submissionResult.message}</p>
           )}
          <Button type="submit" disabled={isLoading}>
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
            Submit Inquiry
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
