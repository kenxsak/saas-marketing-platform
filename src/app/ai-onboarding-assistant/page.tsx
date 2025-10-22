
"use client";

import React, { useState, type FormEvent, useCallback } from 'react';
import PageTitle from '@/components/ui/page-title';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Wand2, Lightbulb, CheckCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { generateTrackedOnboardingAssistantAction } from '@/app/actions/tracked-ai-actions';
import type { AiOnboardingAssistantInput, AiOnboardingAssistantOutput } from '@/ai/flows/ai-onboarding-assistant';
import { Checkbox } from '@/components/ui/checkbox';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/use-auth';

// Helper function to parse markdown-like text into JSX
const parseAndRenderContent = (text: string) => {
    if (!text) return null;
    
    // Split by newlines to process line by line
    const lines = text.split('\n');
    
    const elements = lines.map((line, index) => {
        // Trim the line to remove leading/trailing whitespace
        const trimmedLine = line.trim();

        // Handle empty lines by rendering a break or nothing
        if (trimmedLine === '') {
            return <br key={index} />;
        }

        // Create a mutable line for processing
        let processedLine = line;

        // Bold text: **text**
        processedLine = processedLine.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        // Italic text: *text* (but not for bullet points at the start of a line)
        processedLine = processedLine.replace(/(?<!^\s*)\*(?!\s|\*)(.*?)\*/g, '<em>$1</em>');
        // Links: [text](url)
        processedLine = processedLine.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" class="text-primary hover:underline" target="_blank" rel="noopener noreferrer">$1</a>');
        
        // Headings
        if (trimmedLine.startsWith('## ')) {
            return <h3 key={index} className="text-lg font-semibold mt-4 mb-2" dangerouslySetInnerHTML={{ __html: processedLine.substring(3) }} />;
        }
        if (trimmedLine.startsWith('# ')) {
            return <h2 key={index} className="text-xl font-bold mt-5 mb-3" dangerouslySetInnerHTML={{ __html: processedLine.substring(2) }} />;
        }
        
        // Bullet points
        if (trimmedLine.startsWith('* ')) {
            return <li key={index} className="ml-5 list-disc" dangerouslySetInnerHTML={{ __html: processedLine.trim().substring(2) }} />;
        }
        
        // Regular paragraph
        return <p key={index} className="my-1" dangerouslySetInnerHTML={{ __html: processedLine }} />;
    });

    return <>{elements}</>;
};


export default function AiAssistantPage() {
  const { toast } = useToast();
  const { appUser } = useAuth();

  const [assistantInputs, setAssistantInputs] = useState<AiOnboardingAssistantInput>({
    businessType: '',
    businessGoals: '',
    platforms: [],
  });
  const [generatedPlan, setGeneratedPlan] = useState<AiOnboardingAssistantOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const handlePlatformChange = (platform: string, checked: boolean) => {
    setAssistantInputs(prev => {
      const newPlatforms = new Set(prev.platforms);
      if (checked) {
        newPlatforms.add(platform);
      } else {
        newPlatforms.delete(platform);
      }
      return { ...prev, platforms: Array.from(newPlatforms) };
    });
  };

  const handleAssistantSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!appUser) {
      toast({ title: 'Error', description: 'You must be logged in.', variant: 'destructive' });
      return;
    }
    setIsLoading(true);
    setGeneratedPlan(null);
    try {
      const result = await generateTrackedOnboardingAssistantAction(appUser.companyId, appUser.uid, assistantInputs);
      if (!result.success || !result.data || result.data.suggestedBusinessWorkflow.includes("AI Generation Error")) {
          toast({ title: 'AI Error', description: result.error || 'The AI could not generate a business workflow. Please try again or refine your inputs.', variant: 'destructive' });
          if (result.data) setGeneratedPlan(result.data); // Still set the plan to show the error message in the accordion
      } else {
        setGeneratedPlan(result.data);
        toast({ title: 'Your Personalized Strategy is Ready!', description: 'Review the step-by-step plan below.' });
      }
    } catch (error: any) {
      console.error('Error generating onboarding plan:', error);
      toast({ title: 'Error', description: error.message || 'Failed to generate your strategy.', variant: 'destructive' });
    }
    setIsLoading(false);
  };
  
  return (
    <>
      <div className="space-y-6">
        <PageTitle title="AI Onboarding & Business Strategy Assistant" description="Get a personalized, step-by-step plan to set up and use OmniFlow effectively for your business goals." />
        
        <Alert variant="default" className="border-blue-300 bg-blue-50 dark:border-blue-700 dark:bg-blue-900/30">
          <Lightbulb className="h-4 w-4 !text-blue-600 dark:!text-blue-400" />
          <AlertTitle className="text-blue-700 dark:text-blue-300">How It Works</AlertTitle>
          <AlertDescription className="text-blue-600 dark:text-blue-400">
            Tell the AI about your business, your goals, and the tools you use. It will generate a custom 30-60-90 day plan, complete with setup instructions for each platform and guidance on which OmniFlow features to use and when.
          </AlertDescription>
        </Alert>

        <Card>
          <form onSubmit={handleAssistantSubmit}>
            <CardHeader>
              <CardTitle>Tell us about your business</CardTitle>
              <CardDescription>The more details you provide, the better your personalized plan will be.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="businessType">What type of business do you run? *</Label>
                <Input
                  id="businessType"
                  value={assistantInputs.businessType}
                  onChange={(e) => setAssistantInputs(prev => ({ ...prev, businessType: e.target.value }))}
                  placeholder="e.g., B2B SaaS for project management, Local bakery, E-commerce store for handmade jewelry"
                  required
                />
              </div>
              <div>
                <Label htmlFor="businessGoals">What are your primary business goals? *</Label>
                 <Textarea
                  id="businessGoals"
                  value={assistantInputs.businessGoals}
                  onChange={(e) => setAssistantInputs(prev => ({ ...prev, businessGoals: e.target.value }))}
                  placeholder="e.g., Increase sales by 20% in the next quarter, Automate our entire sales and marketing process, Generate more qualified leads, Improve customer retention"
                  rows={3}
                  required
                />
              </div>
               <div>
                <Label>Which platforms do you use or plan to use?</Label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-2">
                    {['HubSpot', 'Brevo', 'Twilio', 'WhatsApp', 'Zapier/n8n/Make'].map(platform => (
                         <div key={platform} className="flex items-center space-x-2">
                            <Checkbox 
                                id={`platform-${platform}`} 
                                onCheckedChange={(checked) => handlePlatformChange(platform, !!checked)}
                                checked={assistantInputs.platforms.includes(platform)}
                            />
                            <Label htmlFor={`platform-${platform}`} className="font-normal">{platform}</Label>
                        </div>
                    ))}
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
                Generate My Personalized Plan
              </Button>
            </CardFooter>
          </form>

          {isLoading && (
              <CardContent className="mt-6 border-t pt-6">
                  <div className="flex flex-col items-center justify-center h-48 bg-muted/50 rounded-lg">
                    <Loader2 className="h-10 w-10 animate-spin text-primary mb-3" />
                    <p className="font-semibold text-lg">Generating Your Custom Strategy...</p>
                    <p className="text-sm text-muted-foreground">The AI is analyzing your inputs to create a tailored plan. This may take a moment.</p>
                  </div>
              </CardContent>
          )}

          {generatedPlan && (
            <CardContent className="mt-6 border-t pt-6">
              <div className="space-y-4">
                 <h2 className="text-2xl font-bold text-primary flex items-center"><CheckCheck className="mr-3 h-7 w-7"/> Your Custom OmniFlow Strategy</h2>
                 <Accordion type="multiple" defaultValue={['workflow', 'tips']} className="w-full">
                    <AccordionItem value="workflow">
                       <AccordionTrigger className="text-xl font-semibold">Your 30-60-90 Day Business Workflow</AccordionTrigger>
                        <AccordionContent className="prose dark:prose-invert max-w-none text-base">
                           <div className="p-2">{parseAndRenderContent(generatedPlan.suggestedBusinessWorkflow)}</div>
                        </AccordionContent>
                    </AccordionItem>

                    <AccordionItem value="crm-setup">
                       <AccordionTrigger className="text-xl font-semibold">HubSpot Setup Instructions</AccordionTrigger>
                       <AccordionContent className="prose dark:prose-invert max-w-none text-base">
                          <div className="p-2">{parseAndRenderContent(generatedPlan.crmPipelineSetupInstructions)}</div>
                       </AccordionContent>
                    </AccordionItem>
                    
                    <AccordionItem value="email-setup">
                       <AccordionTrigger className="text-xl font-semibold">Brevo (Email) Setup Instructions</AccordionTrigger>
                       <AccordionContent className="prose dark:prose-invert max-w-none text-base">
                          <div className="p-2">{parseAndRenderContent(generatedPlan.emailCampaignSetupInstructions)}</div>
                       </AccordionContent>
                    </AccordionItem>
                    
                     <AccordionItem value="sms-setup">
                       <AccordionTrigger className="text-xl font-semibold">Twilio & WhatsApp Setup</AccordionTrigger>
                       <AccordionContent className="prose dark:prose-invert max-w-none text-base">
                            <div className="p-2">{parseAndRenderContent(generatedPlan.smsWhatsappMarketingSetupInstructions)}</div>
                            <div className="p-2">{parseAndRenderContent(generatedPlan.advancedWhatsappTips || '')}</div>
                       </AccordionContent>
                    </AccordionItem>
                    
                    {generatedPlan.automationToolGuidance && (
                        <AccordionItem value="automation-tools">
                           <AccordionTrigger className="text-xl font-semibold">Automation Tool Guidance (Zapier, etc.)</AccordionTrigger>
                           <AccordionContent className="prose dark:prose-invert max-w-none text-base">
                              <div className="p-2">{parseAndRenderContent(generatedPlan.automationToolGuidance)}</div>
                           </AccordionContent>
                        </AccordionItem>
                    )}

                     <AccordionItem value="tips">
                       <AccordionTrigger className="text-xl font-semibold">Quick Reference: Platform Tips</AccordionTrigger>
                       <AccordionContent className="prose dark:prose-invert max-w-none text-base">
                           <div className="p-2">{parseAndRenderContent(generatedPlan.platformSpecificTips)}</div>
                       </AccordionContent>
                    </AccordionItem>
                 </Accordion>
              </div>
            </CardContent>
          )}
        </Card>
      </div>
    </>
  );
}
