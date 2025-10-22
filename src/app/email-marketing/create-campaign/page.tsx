
"use client";

import { useState, useEffect, type FormEvent, useCallback } from 'react';
import PageTitle from '@/components/ui/page-title';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from '@/components/ui/card';
import { Button }
from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  ArrowLeft,
  Send,
  Save,
  Loader2,
  Wand2,
  ClipboardList,
  Copy,
  Info,
  Eye,
  Code,
  AlertTriangle,
} from 'lucide-react';
import Link from 'next/link';
import { useForm, Controller, type SubmitHandler, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { EmailCampaign } from '@/lib/mock-data';
import {
  getStoredEmailCampaigns,
  addStoredEmailCampaign,
  updateStoredEmailCampaign,
} from '@/lib/mock-data';
import { useToast } from '@/hooks/use-toast';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  sendBrevoCampaign,
  type SendBrevoCampaignInput,
  type SendBrevoCampaignOutput,
} from '@/ai/flows/send-brevo-campaign-flow';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { generateTrackedEmailContentAction, generateTrackedSubjectAndCtasAction } from '@/app/actions/tracked-ai-actions';
import type { GenerateEmailContentInput, GenerateEmailContentOutput } from '@/ai/flows/generate-email-content-flow';
import type { GenerateSubjectAndCtaInput, GenerateSubjectAndCtaOutput } from '@/ai/flows/generate-subject-and-cta-flow';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Alert, AlertDescription, AlertTitle as AlertTitleComponent } from "@/components/ui/alert";
import type { StoredApiKeys } from '@/types/integrations';
import { useAuth } from '@/hooks/use-auth';


const campaignSchema = z.object({
  name: z.string().min(1, 'Campaign name is required'),
  subject: z.string().min(1, 'Subject line is required'),
  senderName: z.string().min(1, 'Sender name is required'),
  senderEmail: z.string().email('Invalid sender email'),
  content: z
    .string()
    .min(10, 'Email content must be at least 10 characters.')
    .refine(
      (content) => content.includes('{{ contact.FIRSTNAME }}'),
      { message: "Email content should include the {{ contact.FIRSTNAME }} personalization tag for Brevo." }
    ),
  recipients: z
    .string()
    .min(1, 'Recipient Brevo List IDs are required (comma-separated numbers)')
    .regex(/^(\d+)(,\s*\d+)*$/, 'Please enter comma-separated numeric List IDs (e.g., 2, 15).'),
  companyId: z.string().min(1, 'Company ID is missing.'),
});

type CampaignFormData = z.infer<typeof campaignSchema>;

type AiContentInputs = {
  campaignGoal: string;
  targetAudience: string;
  keyPoints: string;
  tone: 'Formal' | 'Informal' | 'Friendly' | 'Professional' | 'Enthusiastic' | 'Urgent';
  callToAction?: string;
  callToActionLink?: string;
};

type AiSubjectAndCtaInputs = GenerateSubjectAndCtaInput;

export default function CreateEmailCampaignPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const { appUser, company } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isGeneratingContent, setIsGeneratingContent] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [campaignIdToEdit, setCampaignIdToEdit] = useState<string | null>(null);
  const [brevoApiKey, setBrevoApiKey] = useState('');
  const [defaultBrevoListId, setDefaultBrevoListId] = useState('2');


  const [aiInputs, setAiInputs] = useState<AiContentInputs>({
    campaignGoal: '',
    targetAudience: '',
    keyPoints: '',
    tone: 'Friendly',
    callToAction: '',
    callToActionLink: '',
  });

  const [aiSubjectCtaInputs, setAiSubjectCtaInputs] = useState<AiSubjectAndCtaInputs>({
    campaignTopicOrGoal: '',
    desiredToneForSubject: 'Friendly',
    desiredToneForCta: 'Benefit-driven',
    numSuggestions: 3,
  });
  const [subjectLineSuggestions, setSubjectLineSuggestions] = useState<string[] | null>(null);
  const [ctaSuggestions, setCtaSuggestions] = useState<string[] | null>(null);
  const [isSubjectCtaLoading, setIsSubjectCtaLoading] = useState(false);


  const getSenderDetails = useCallback(() => {
    // **REVISED LOGIC**: Prioritize the company name and default sender email from settings.
    const defaultSenderEmail = company?.apiKeys?.brevo?.senderEmail || appUser?.email || "notifications@example.com";
    // Use company name as sender name, falling back to user name if company name is not set
    const defaultSenderName = company?.name || appUser?.name || "Your Company";
    return { defaultSenderName, defaultSenderEmail };
  }, [appUser, company]);

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    getValues,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CampaignFormData>({
    resolver: zodResolver(campaignSchema),
    defaultValues: {
      name: '',
      subject: '',
      senderName: '',
      senderEmail: '',
      content: `<h1>Hi {{ contact.FIRSTNAME }},</h1>\n\n<p>Start your email content here...</p>\n\n<p>[Your Company Name]</p>`,
      recipients: '',
      companyId: appUser?.companyId || '',
    },
  });

  const watchedContent = watch('content');

  useEffect(() => {
    if (appUser?.companyId) {
      setValue('companyId', appUser.companyId);
    }
    if (company?.apiKeys?.brevo) {
        setBrevoApiKey(company.apiKeys.brevo.apiKey || '');
        // Prioritize specific default list ID, fallback to '2'
        const listIdFromSettings = company.apiKeys.brevo.defaultListId;
        setDefaultBrevoListId(listIdFromSettings && listIdFromSettings.trim() !== '' ? listIdFromSettings : '2');
    }
  }, [appUser, company, setValue]);

  useEffect(() => {
    const { defaultSenderName, defaultSenderEmail } = getSenderDetails();
    
    const editId = searchParams.get('edit');
    const fromAdName = searchParams.get('name');
    const fromAdSubject = searchParams.get('subject');
    const fromAdContent = searchParams.get('content');

    const loadCampaignForEditing = async (id: string) => {
        const campaigns = await getStoredEmailCampaigns(appUser?.companyId);
        const campaignToEdit = campaigns.find((c) => c.id === id);
        if (campaignToEdit) {
            reset({
            name: campaignToEdit.name,
            subject: campaignToEdit.subject,
            senderName: campaignToEdit.senderName || defaultSenderName,
            senderEmail: campaignToEdit.senderEmail || defaultSenderEmail,
            content: campaignToEdit.content || `<h1>Hi {{ contact.FIRSTNAME }},</h1>\n\n<p>Content for ${campaignToEdit.name}...</p>`,
            recipients: campaignToEdit.brevoListIds?.join(',') || campaignToEdit.recipients || defaultBrevoListId,
            companyId: campaignToEdit.companyId,
            });
            setAiSubjectCtaInputs((prev) => ({
            ...prev,
            campaignTopicOrGoal: campaignToEdit.name || campaignToEdit.subject,
            }));
            setAiInputs((prev) => ({
            ...prev,
            campaignGoal: campaignToEdit.name || campaignToEdit.subject,
            targetAudience: 'Previous Audience', 
            keyPoints: 'Review & Update Key Points',
            callToAction: campaignToEdit.subject, 
            }));
        } else {
            toast({
            title: "Error",
            description: "Campaign not found for editing.",
            variant: "destructive",
            });
            router.push('/email-marketing');
        }
    };

    if (editId) {
      setIsEditing(true);
      setCampaignIdToEdit(editId);
      loadCampaignForEditing(editId);
    } else if (fromAdName && fromAdSubject && fromAdContent) {
        setIsEditing(false);
        setCampaignIdToEdit(null);
        reset({
            name: fromAdName,
            subject: fromAdSubject,
            content: fromAdContent,
            senderName: defaultSenderName,
            senderEmail: defaultSenderEmail,
            recipients: defaultBrevoListId,
            companyId: appUser?.companyId || '',
        });
        setAiSubjectCtaInputs(prev => ({ ...prev, campaignTopicOrGoal: fromAdName }));
        setAiInputs(prev => ({ ...prev, campaignGoal: fromAdName }));
        toast({
            title: "Campaign Pre-filled from Ad",
            description: "Review the content and recipients, then save or send.",
        });
    } else {
      setIsEditing(false);
      setCampaignIdToEdit(null);
      reset({
        name: '',
        subject: '',
        senderName: defaultSenderName,
        senderEmail: defaultSenderEmail,
        content: `<h1>Hi {{ contact.FIRSTNAME }},</h1>\n\n<p>Start your email content here...</p>\n\n<p>[Your Company Name]</p>`,
        recipients: defaultBrevoListId,
        companyId: appUser?.companyId || '',
      });
      setAiInputs({
        campaignGoal: '', targetAudience: '', keyPoints: '', tone: 'Friendly', callToAction: '', callToActionLink: ''
      });
       setAiSubjectCtaInputs({ campaignTopicOrGoal: '', desiredToneForSubject: 'Friendly', desiredToneForCta: 'Benefit-driven', numSuggestions: 3 });
    }
  }, [searchParams, router, toast, reset, getSenderDetails, appUser, defaultBrevoListId]);

  const handleAiInputChange = (
    field: keyof AiContentInputs,
    value: string | AiContentInputs['tone']
  ) => {
    setAiInputs((prev) => ({ ...prev, [field]: value }));
  };
  
  const handleAiSubjectCtaInputChange = (
    field: keyof AiSubjectAndCtaInputs,
    value: string | number | undefined
  ) => {
    setAiSubjectCtaInputs((prev) => ({ ...prev, [field]: value as any }));
    if (field === 'campaignTopicOrGoal') {
        const currentSubject = getValues('subject');
        const campaignName = getValues('name');
        if (!currentSubject || currentSubject === campaignName) {
            setValue('subject', (value as string) || campaignName || '', { shouldValidate: true });
        }
        setAiInputs(prevAi => ({ ...prevAi, campaignGoal: (value as string) || campaignName || '' }));
    }
  };

  const handleGenerateContent = async () => {
    if (!aiInputs.campaignGoal || !aiInputs.keyPoints || !aiInputs.targetAudience) {
      toast({
        title: 'Missing AI Inputs',
        description: 'Please provide Campaign Goal, Target Audience, and Key Messages/Points for AI generation.',
        variant: 'destructive',
      });
      return;
    }
    if (!appUser) return;
    setIsGeneratingContent(true);
    try {
      const result = await generateTrackedEmailContentAction(appUser.companyId, appUser.uid, aiInputs);
      if (result.success && result.data) {
        setValue('content', result.data.htmlContent, { shouldValidate: true });
        toast({
          title: 'AI Content Generated',
          description: 'Email content has been populated.',
        });
      } else {
        throw new Error(result.error || 'Failed to generate content');
      }
    } catch (error: any) {
      console.error('Error generating AI content:', error);
      toast({
        title: 'AI Generation Failed',
        description: error.message || 'Could not generate content.',
        variant: 'destructive',
      });
    } finally {
      setIsGeneratingContent(false);
    }
  };

  const handleGenerateSubjectAndCtas = async () => {
    if (!appUser) return;
    const currentCampaignName = getValues('name');
    const topicToUse = aiSubjectCtaInputs.campaignTopicOrGoal || currentCampaignName || "";
    if (!topicToUse) {
      toast({
        title: "Topic/Goal Required",
        description: "Please enter a campaign topic/goal (pre-fills from Campaign Name).",
        variant: "destructive",
      });
      return;
    }
    setIsSubjectCtaLoading(true);
    setSubjectLineSuggestions(null);
    setCtaSuggestions(null);
    try {
      const result = await generateTrackedSubjectAndCtasAction(appUser.companyId, appUser.uid, {
        ...aiSubjectCtaInputs,
        campaignTopicOrGoal: topicToUse,
      });
      if (result.success && result.data) {
        setSubjectLineSuggestions(result.data.subjectLineSuggestions);
        setCtaSuggestions(result.data.ctaSuggestions);
        toast({ title: 'Subject Lines & CTAs Generated!' });
      } else {
          throw new Error(result.error || 'Failed to generate suggestions.');
      }
    } catch (error: any) {
      toast({
        title: 'Error Generating Suggestions',
        description: error.message || 'Failed to generate subject lines and CTAs.',
        variant: 'destructive',
      });
    } finally {
      setIsSubjectCtaLoading(false);
    }
  };

  const useSubjectLine = (subject: string) => {
    setValue('subject', subject, { shouldValidate: true });
    setAiInputs((prev) => ({ ...prev, campaignGoal: subject })); // Update body generator goal
    setSubjectLineSuggestions(null); 
  };

  const usePrimaryCta = (cta: string) => {
    handleAiInputChange('callToAction', cta);
    toast({ title: 'Primary CTA Text Set', description: `"${cta}" will be used by the AI Email Body Generator. Remember to add the CTA link below.` });
    setCtaSuggestions(null); 
  };

  const onSubmit: SubmitHandler<CampaignFormData> = async (data) => {
    setIsLoading(true);
    const brevoListIds = data.recipients
      .split(',')
      .map((id) => parseInt(id.trim()))
      .filter((id) => !isNaN(id));

    if (brevoListIds.length === 0) {
      toast({
        title: "Validation Error",
        description: "Please provide at least one valid numeric Brevo List ID.",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    let campaignToSave: EmailCampaign;

    if (isEditing && campaignIdToEdit) {
      const campaigns = await getStoredEmailCampaigns(appUser?.companyId);
      const existingCampaign = campaigns.find((c) => c.id === campaignIdToEdit);
      if (existingCampaign) {
        campaignToSave = {
          ...existingCampaign,
          ...data,
          brevoListIds,
          status: 'Draft',
          lastModified: new Date().toISOString(),
        };
        await updateStoredEmailCampaign(campaignToSave);
        toast({
          title: 'Campaign Updated',
          description: `Campaign "${data.name}" updated.`,
        });
      } else {
        toast({ title: "Error", description: "Failed to find campaign to update.", variant: "destructive"});
        setIsLoading(false);
        return;
      }
    } else {
       const newCampaignData: Omit<EmailCampaign, 'id' | 'createdAt' | 'lastModified'> = {
         ...data,
         status: 'Draft',
         brevoListIds,
         recipientCount: 0,
         openRate: 0,
         clickRate: 0,
         unsubscribes: 0,
         bounces: 0,
         sentDate: null,
       };
      await addStoredEmailCampaign(newCampaignData);
      toast({
        title: 'Campaign Saved as Draft',
        description: `Campaign "${data.name}" saved.`,
      });
    }
    setIsLoading(false);
    router.push('/email-marketing');
  };

  const handleSendViaBrevo = async () => {
    if (!brevoApiKey) {
        toast({ title: 'Brevo API Key Missing', description: 'Please add your Brevo API key in Settings to send campaigns.', variant: 'destructive' });
        return;
    }

    const formData = getValues();
    const validation = campaignSchema.safeParse(formData);
    if (!validation.success) {
      toast({
        title: "Validation Error",
        description: "Please fill all required fields correctly before sending.",
        variant: "destructive",
      });
      validation.error.errors.forEach((err) => {
        toast({
          title: `Validation Error: ${err.path.join('.')}`,
          description: err.message,
          variant: "destructive",
        });
      });
      return;
    }

    setIsSending(true);
    const brevoListIds = formData.recipients
      .split(',')
      .map((id) => parseInt(id.trim()))
      .filter((id) => !isNaN(id));

    if (brevoListIds.length === 0) {
      toast({
        title: "Recipient Error",
        description: "No valid Brevo List IDs provided.",
        variant: "destructive",
      });
      setIsSending(false);
      return;
    }

    const campaignInput: SendBrevoCampaignInput = {
      apiKey: brevoApiKey,
      campaignName: formData.name,
      subject: formData.subject,
      htmlContent: formData.content,
      senderName: formData.senderName,
      senderEmail: formData.senderEmail,
      brevoListIds: brevoListIds,
      tag: "OmniFlow Campaign",
    };

    let currentCampaignIdForSend = campaignIdToEdit;
    let localCampaignForStatusUpdate: EmailCampaign | undefined;

    if (!isEditing || !campaignIdToEdit) {
      const newCampaignDraftData: Omit<EmailCampaign, 'id' | 'createdAt' | 'lastModified'> = {
        ...formData,
        status: 'Draft',
        brevoListIds,
        recipientCount: 0, openRate: 0, clickRate: 0, unsubscribes: 0, bounces: 0, sentDate: null,
      };
      const newCampaignDraft = await addStoredEmailCampaign(newCampaignDraftData);
      localCampaignForStatusUpdate = newCampaignDraft;
      currentCampaignIdForSend = newCampaignDraft.id;
      setCampaignIdToEdit(currentCampaignIdForSend);
      setIsEditing(true);
      toast({
        title: 'Draft Saved Locally',
        description: `Campaign "${formData.name}" saved. Attempting to send via Brevo...`,
      });
    } else {
      const campaigns = await getStoredEmailCampaigns(appUser?.companyId);
      localCampaignForStatusUpdate = campaigns.find((c) => c.id === currentCampaignIdForSend);
    }

    if (localCampaignForStatusUpdate && currentCampaignIdForSend) {
      const sendingState = { ...localCampaignForStatusUpdate, status: 'Sending via Brevo' as const };
      await updateStoredEmailCampaign(sendingState);
    } else {
        toast({ title: "Error", description: "Could not find local campaign to update status before sending.", variant: "destructive" });
        setIsSending(false);
        return;
    }

    try {
      const result: SendBrevoCampaignOutput = await sendBrevoCampaign(campaignInput);
      const finalCampaignState = (await getStoredEmailCampaigns(appUser?.companyId)).find(
        (c) => c.id === currentCampaignIdForSend
      );

      if (result.success && currentCampaignIdForSend && finalCampaignState) {
        toast({
          title: 'Campaign Sending via Brevo',
          description: result.message || `Campaign "${finalCampaignState.name}" (Brevo ID: ${result.brevoCampaignId}) is being processed.`,
          duration: 7000,
        });
        await updateStoredEmailCampaign({
          ...finalCampaignState,
          status: 'Sent via Brevo',
          ...(result.brevoCampaignId && { brevoCampaignId: result.brevoCampaignId.toString() }),
          sentDate: new Date().toISOString(),
        });
        router.push(`/email-marketing/campaigns/${currentCampaignIdForSend}`);
      } else {
        const errorDescription = result.message || 'Could not send campaign via Brevo. Please check Brevo for details.';
        const isIpError = errorDescription.toLowerCase().includes('ip address') || errorDescription.toLowerCase().includes('unauthorized');
        
        toast({
          title: 'Brevo Send Failed',
          description: isIpError 
            ? `${errorDescription}\n\nℹ️ Tip: Add your server's IP address to Brevo's authorized IPs in Settings → Security.`
            : errorDescription,
          variant: 'destructive',
          duration: 10000,
        });
        if (finalCampaignState && currentCampaignIdForSend) {
          await updateStoredEmailCampaign({
            ...finalCampaignState,
            status: 'Failed via Brevo',
            ...(result.brevoCampaignId && { brevoCampaignId: result.brevoCampaignId.toString() }),
          });
        }
      }
    } catch (error: any) {
      toast({
        title: 'Error Sending Campaign',
        description: error.message || 'Failed to send campaign.',
        variant: 'destructive',
      });
      const finalCampaignStateOnError = (await getStoredEmailCampaigns(appUser?.companyId)).find(
        (c) => c.id === currentCampaignIdForSend
      );
      if (finalCampaignStateOnError && currentCampaignIdForSend) {
        await updateStoredEmailCampaign({ ...finalCampaignStateOnError, status: 'Failed via Brevo' });
      }
    } finally {
      setIsSending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild type="button">
          <Link href="/email-marketing"><ArrowLeft className="h-4 w-4" /><span className="sr-only">Back</span></Link>
        </Button>
        <PageTitle
          title={isEditing ? "Edit Email Campaign" : "Create New Email Campaign"}
          description={
            isEditing
              ? `Modifying campaign: ${getValues('name') || campaignIdToEdit}`
              : "Design your next email blast."
          }
        />
      </div>

      {!brevoApiKey && (
            <Alert variant="destructive" className="mt-4">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitleComponent>Brevo API Key Not Configured</AlertTitleComponent>
                <AlertDescription>
                   You won't be able to send this campaign until you add your Brevo API Key in the <Link href="/settings?tab=integrations" className="underline font-semibold">Settings</Link> page. You can still save it as a draft.
                </AlertDescription>
            </Alert>
        )}

      <Card>
        <CardHeader>
          <CardTitle>Campaign Setup</CardTitle>
          <CardDescription>Basic campaign information.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="campaignName">Campaign Name *</Label>
            <Controller
              name="name"
              control={control}
              render={({ field }) => (
                <Input
                  id="campaignName"
                  placeholder="e.g., Holiday Special"
                  {...field}
                  onChange={(e) => {
                    field.onChange(e);
                    setAiSubjectCtaInputs((prev) => ({ ...prev, campaignTopicOrGoal: e.target.value || getValues('subject') }));
                    setAiInputs((prev) => ({ ...prev, campaignGoal: e.target.value }));
                  }}
                />
              )}
            />
            {errors.name && (
              <p className="text-sm text-destructive mt-1">
                {errors.name.message}
              </p>
            )}
          </div>
          
          <Accordion type="single" collapsible className="w-full border-b-0">
            <AccordionItem value="ai-subject-cta-combined" className="border-b-0">
              <AccordionTrigger className="text-base font-semibold py-3 hover:no-underline text-primary">
                <Wand2 className="mr-2 h-5 w-5" /> AI Subject Line & CTA Generator
              </AccordionTrigger>
              <AccordionContent className="pt-2 space-y-6">
                <Card className="shadow-none border">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-md flex items-center">
                      <ClipboardList className="mr-2 h-4 w-4" />
                      Generate Suggestions
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <Label htmlFor="aiCombinedTopicGoal">Campaign Topic/Primary Goal</Label>
                      <Input
                        id="aiCombinedTopicGoal"
                        value={aiSubjectCtaInputs.campaignTopicOrGoal || ''}
                        onChange={(e) => handleAiSubjectCtaInputChange('campaignTopicOrGoal', e.target.value)}
                        placeholder="Pre-fills from Campaign Name, or enter custom topic/goal"
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="aiDesiredToneSubjectCombined">Desired Tone for Subject</Label>
                        <Select
                          value={aiSubjectCtaInputs.desiredToneForSubject as string || 'Friendly'}
                          onValueChange={(value: string) => handleAiSubjectCtaInputChange('desiredToneForSubject', value as AiSubjectAndCtaInputs['desiredToneForSubject'])}
                        >
                          <SelectTrigger id="aiDesiredToneSubjectCombined"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Professional">Professional</SelectItem>
                            <SelectItem value="Friendly">Friendly</SelectItem>
                            <SelectItem value="Urgent">Urgent</SelectItem>
                            <SelectItem value="Playful">Playful</SelectItem>
                            <SelectItem value="Intriguing">Intriguing</SelectItem>
                            <SelectItem value="Benefit-driven">Benefit-driven</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="aiDesiredToneCtaCombined">Desired Tone for CTA</Label>
                        <Select
                          value={aiSubjectCtaInputs.desiredToneForCta as string || 'Benefit-driven'}
                          onValueChange={(value: string) => handleAiSubjectCtaInputChange('desiredToneForCta', value as AiSubjectAndCtaInputs['desiredToneForCta'])}
                        >
                          <SelectTrigger id="aiDesiredToneCtaCombined"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Urgent">Urgent</SelectItem>
                            <SelectItem value="Benefit-driven">Benefit-driven</SelectItem>
                            <SelectItem value="Clear & Direct">Clear & Direct</SelectItem>
                            <SelectItem value="Playful">Playful</SelectItem>
                            <SelectItem value="Intriguing">Intriguing</SelectItem>
                            <SelectItem value="Reassuring">Reassuring</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="aiNumSuggestionsCombined"># Suggestions (for each)</Label>
                      <Select
                        value={(aiSubjectCtaInputs.numSuggestions || 3).toString()}
                        onValueChange={(value) => handleAiSubjectCtaInputChange('numSuggestions', parseInt(value, 10) || 3)}
                      >
                        <SelectTrigger id="aiNumSuggestionsCombined"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {[1, 2, 3, 4, 5].map((num) => (<SelectItem key={num} value={num.toString()}>{num}</SelectItem>))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleGenerateSubjectAndCtas}
                      disabled={isSubjectCtaLoading}
                    >
                      {isSubjectCtaLoading && (<Loader2 className="mr-2 h-4 w-4 animate-spin" />)}
                      Suggest Subjects & CTAs
                    </Button>
                    
                    {subjectLineSuggestions && subjectLineSuggestions.length > 0 && (
                      <div className="mt-3 space-y-1">
                        <Label>Subject Line Suggestions:</Label>
                        <ul className="space-y-1 text-sm">
                          {subjectLineSuggestions.map((line, index) => (
                            <li key={`subj-${index}`} className="flex items-center justify-between p-1.5 border rounded-md bg-muted/30 hover:bg-muted/50">
                              <span>{line}</span>
                              <Button type="button" variant="ghost" size="sm" onClick={() => useSubjectLine(line)} title="Use this subject line">Use Subject</Button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {ctaSuggestions && ctaSuggestions.length > 0 && (
                      <div className="mt-3 space-y-1">
                        <Label>CTA Suggestions:</Label>
                        <ul className="space-y-1 text-sm">
                          {ctaSuggestions.map((cta, index) => (
                            <li key={`cta-${index}`} className="flex items-center justify-between p-1.5 border rounded-md bg-muted/30 hover:bg-muted/50">
                              <span>{cta}</span>
                              <Button type="button" variant="ghost" size="sm" onClick={() => usePrimaryCta(cta)} title="Use as Primary CTA for Email Body">Use CTA</Button>
                            </li>
                          ))}
                        </ul>
                         <Alert variant="default" className="mt-2 text-xs">
                           <Info className="h-3 w-3"/>
                           <AlertDescription>Click "Use CTA" to set as Primary CTA for the AI Email Body Generator. Remember to add the CTA link below.</AlertDescription>
                         </Alert>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </AccordionContent>
            </AccordionItem>
          </Accordion>

          <div>
            <Label htmlFor="subjectLine">Subject Line *</Label>
            <Controller
              name="subject"
              control={control}
              render={({ field }) => (
                <Input
                  id="subjectLine"
                  placeholder="e.g., 🎉 Don't Miss Our Festive Deals!"
                  {...field}
                  onChange={(e) => {
                    field.onChange(e);
                    setAiSubjectCtaInputs((prev) => ({ ...prev, campaignTopicOrGoal: e.target.value || getValues('name')}));
                    setAiInputs((prev) => ({ ...prev, campaignGoal: e.target.value || getValues('name') })); // Also update body goal
                  }}
                />
              )}
            />
            {errors.subject && (
              <p className="text-sm text-destructive mt-1">
                {errors.subject.message}
              </p>
            )}
          </div>
          <div>
            <Label htmlFor="senderName">Sender Name *</Label>
            <Controller
              name="senderName"
              control={control}
              render={({ field }) => (
                <Input id="senderName" placeholder="e.g., OmniFlow Team" {...field} />
              )}
            />
            {errors.senderName && (
              <p className="text-sm text-destructive mt-1">
                {errors.senderName.message}
              </p>
            )}
          </div>
          <div>
            <Label htmlFor="senderEmail">Sender Email *</Label>
            <Controller
              name="senderEmail"
              control={control}
              render={({ field }) => (
                <Input
                  id="senderEmail"
                  type="email"
                  placeholder="e.g., newsletter@yourcompany.com"
                  {...field}
                />
              )}
            />
            {errors.senderEmail && (
              <p className="text-sm text-destructive mt-1">
                {errors.senderEmail.message}
              </p>
            )}
             <Alert variant="default" className="mt-2 text-xs">
                <Info className="h-4 w-4 text-blue-500" />
                <AlertTitleComponent className="font-semibold text-blue-700">Important: Brevo Sender Validation</AlertTitleComponent>
                <AlertDescription className="text-blue-600 space-y-1">
                    <p>The "Sender Email" you use here **must be validated in your Brevo account** to successfully send emails.</p>
                    <p>To do this:</p>
                    <ol className="list-decimal list-inside pl-3 mt-1">
                        <li>Log in to your Brevo (formerly Sendinblue) account.</li>
                        <li>Navigate to **Settings** (often a gear icon or under your profile).</li>
                        <li>Look for a section like **"Senders & IP"** or **"Your Senders."**</li>
                        <li>Add the email address you want to use here and follow Brevo's verification process (usually involves clicking a link in a confirmation email sent to that address).</li>
                    </ol>
                    <p>Using an unvalidated sender will likely result in your emails not being sent or being rejected by Brevo.</p>
                </AlertDescription>
            </Alert>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>AI Email Body Generation</CardTitle>
              <CardDescription>
                Provide details for the AI to generate the main email content below.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="aiCampaignGoal">Campaign Goal * (Pre-fills from Campaign Name or Subject)</Label>
            <Input
              id="aiCampaignGoal"
              value={aiInputs.campaignGoal}
              onChange={(e) => handleAiInputChange('campaignGoal', e.target.value)}
              placeholder="e.g., Promote new feature, Announce holiday sale"
            />
          </div>
          <div>
            <Label htmlFor="aiTargetAudience">Target Audience *</Label>
            <Input
              id="aiTargetAudience"
              value={aiInputs.targetAudience}
              onChange={(e) => handleAiInputChange('targetAudience', e.target.value)}
              placeholder="e.g., Existing customers, Newsletter subscribers"
            />
          </div>
          <div>
            <Label htmlFor="aiKeyPoints">
              Key Messages/Points * (one per line or comma-separated)
            </Label>
            <Textarea
              id="aiKeyPoints"
              value={aiInputs.keyPoints}
              onChange={(e) => handleAiInputChange('keyPoints', e.target.value)}
              rows={4}
              placeholder="e.g., - 20% off all products\n- Limited time offer\n- Free shipping over $50"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="aiTone">Tone *</Label>
              <Select
                value={aiInputs.tone}
                onValueChange={(value: AiContentInputs['tone']) =>
                  handleAiInputChange('tone', value)
                }
              >
                <SelectTrigger id="aiTone">
                  <SelectValue placeholder="Select Tone" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Friendly">Friendly</SelectItem>
                  <SelectItem value="Formal">Formal</SelectItem>
                  <SelectItem value="Informal">Informal</SelectItem>
                  <SelectItem value="Professional">Professional</SelectItem>
                  <SelectItem value="Enthusiastic">Enthusiastic</SelectItem>
                  <SelectItem value="Urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="aiCallToAction">
                Primary Call To Action Text (Optional)
              </Label>
              <Input
                id="aiCallToAction"
                value={aiInputs.callToAction || ''}
                onChange={(e) => handleAiInputChange('callToAction', e.target.value)}
                placeholder="e.g., Shop Now (Pre-fills from AI generator)"
              />
            </div>
          </div>
           <div>
              <Label htmlFor="aiCallToActionLink">
                CTA Link (Optional, e.g., https://yourwebsite.com/offer)
              </Label>
              <Input
                id="aiCallToActionLink"
                type="url"
                value={aiInputs.callToActionLink || ''}
                onChange={(e) => handleAiInputChange('callToActionLink', e.target.value)}
                placeholder="https://www.yourwebsite.com/your-link"
              />
            </div>
          <Button
            type="button"
            onClick={handleGenerateContent}
            disabled={
              isGeneratingContent ||
              !aiInputs.campaignGoal ||
              !aiInputs.targetAudience ||
              !aiInputs.keyPoints
            }
          >
            {isGeneratingContent && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            <Wand2 className="mr-2 h-4 w-4" /> Generate Email Body
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
           <CardTitle>Email Content (HTML) *</CardTitle>
            <CardDescription>
                Craft your message in the editor on the left and see a live preview on the right.
            </CardDescription>
        </CardHeader>
        <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <Label htmlFor="content-editor">HTML Editor</Label>
                    <Controller
                        name="content"
                        control={control}
                        render={({ field }) => (
                        <Textarea
                            id="content-editor"
                            placeholder={`<h1>Hi {{ contact.FIRSTNAME }},</h1>...`}
                            rows={20}
                            className="min-h-[400px] font-mono text-xs"
                            {...field}
                        />
                        )}
                    />
                </div>
                <div>
                    <Label>Live Preview</Label>
                    <div
                        className="p-4 border rounded-md bg-background min-h-[400px] prose dark:prose-invert max-w-none h-full"
                        dangerouslySetInnerHTML={{ __html: watchedContent || '<p class="text-muted-foreground">Start typing to see a preview...</p>' }}
                    />
                </div>
            </div>
            {errors.content && (
                <p className="text-sm text-destructive mt-1">
                {errors.content.message}
                </p>
            )}
            <Alert variant="default" className="mt-2 text-xs">
                <Info className="h-4 w-4 text-blue-500"/>
                <AlertTitleComponent className="font-semibold text-blue-700">Important Notes:</AlertTitleComponent>
                <AlertDescription className="text-blue-600 space-y-1">
                    <p>The validation rule requires <code className="font-mono bg-blue-100 dark:bg-blue-900 px-1 py-0.5 rounded">{"{{ contact.FIRSTNAME }}"}</code> (with double curly braces) for Brevo personalization. The AI aims to include this. Ensure it's present, especially if manually editing.</p>
                    <p>If your email includes Calls to Action (like buttons or links from the AI generator), please ensure you update placeholder URLs (e.g., <code className="font-mono bg-blue-100 dark:bg-blue-900 px-1 py-0.5 rounded">href='#'</code> or <code className="font-mono bg-blue-100 dark:bg-blue-900 px-1 py-0.5 rounded">href='[YOUR_LINK_HERE]'</code>) with your actual website links from the "CTA Link" field above before sending!</p>
                </AlertDescription>
            </Alert>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recipients (Brevo List IDs) *</CardTitle>
          <CardDescription>
            Specify Brevo List IDs (comma-separated numbers).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="recipientList">Brevo List IDs *</Label>
            <Controller
              name="recipients"
              control={control}
              render={({ field }) => (
                <Input
                  id="recipientList"
                  placeholder="e.g., 2, 15, 23"
                  {...field}
                />
              )}
            />
            {errors.recipients && (
              <p className="text-sm text-destructive mt-1">
                {errors.recipients.message}
              </p>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              Find List IDs in your Brevo account (Contacts &gt; Lists). The
              default ID ("{defaultBrevoListId}") is pre-filled from your company's API key settings.
            </p>
          </div>
        </CardContent>
      </Card>

      <CardFooter className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push('/email-marketing')}
          disabled={isLoading || isSubmitting || isSending}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading || isSubmitting || isSending}>
          {(isLoading || isSubmitting) && (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          )}
          {isEditing ? (
            <>
              <Save className="mr-2 h-4 w-4" /> Update Draft
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" /> Save as Draft
            </>
          )}
        </Button>
        <Button
          type="button"
          variant="default"
          disabled={isLoading || isSubmitting || isSending || !brevoApiKey}
          onClick={handleSendViaBrevo}
        >
          {isSending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          <Send className="mr-2 h-4 w-4" /> Send via Brevo
        </Button>
      </CardFooter>
    </form>
  );
}
