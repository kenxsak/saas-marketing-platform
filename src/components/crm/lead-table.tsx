
"use client";

import React, { Dispatch, SetStateAction, useEffect, useState } from 'react';
import type { Lead } from '@/lib/mock-data';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Eye, Edit2, Trash2, Mail, MessageSquare, RefreshCw, CheckCircle, AlertTriangle, Loader2, LinkIcon, Send as SendIcon, MessageCircle as WhatsAppIcon, Wand2 } from 'lucide-react';
import { format } from 'date-fns';
import { Checkbox } from '@/components/ui/checkbox';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { buttonVariants } from '@/components/ui/button';
import SendEmailDialog from './send-email-dialog';
import SendSmsDialog from './send-sms-dialog';
import PlanWhatsappMessageDialog from './plan-whatsapp-message-dialog';
import { useToast } from '@/hooks/use-toast';
import { syncSingleLeadToBrevoAction, syncSingleLeadToHubspotAction } from '@/actions/crm-sync-actions';
import { updateStoredLead } from '@/lib/mock-data';
import { useAuth } from '@/hooks/use-auth';
import SuggestTaskDialog from './suggest-task-dialog';
import Link from 'next/link';
import { useCompanyApiKeys } from '@/hooks/use-company-api-keys';

interface LeadTableProps {
  leads: Lead[];
  onDeleteLead: (leadId: string) => void;
  onUpdateLead: (lead: Lead) => void;
  selectedLeadIds: Set<string>;
  onSelectionChange: (leadId: string, isSelected: boolean) => void;
  onSelectAll: (isSelected: boolean) => void;
  onSyncComplete: () => void;
  onEditLead: (lead: Lead) => void;
}

const statusColors: Record<Lead['status'], string> = {
  New: 'bg-blue-500 hover:bg-blue-600',
  Contacted: 'bg-yellow-500 hover:bg-yellow-600',
  Qualified: 'bg-green-500 hover:bg-green-600',
  Lost: 'bg-red-500 hover:bg-red-600',
  Won: 'bg-purple-500 hover:bg-purple-600',
};

const syncStatusColors: Record<NonNullable<Lead['brevoSyncStatus'] | Lead['hubspotSyncStatus']>, string> = {
    synced: 'text-green-600 dark:text-green-400',
    pending: 'text-yellow-600 dark:text-yellow-400',
    failed: 'text-red-600 dark:text-red-400',
    unsynced: 'text-gray-500 dark:text-gray-400',
    syncing: 'text-blue-500 dark:text-blue-400 animate-pulse',
};

const syncStatusIcons: Record<NonNullable<Lead['brevoSyncStatus'] | Lead['hubspotSyncStatus']>, React.ElementType> = {
    synced: CheckCircle,
    pending: Loader2,
    failed: AlertTriangle,
    unsynced: LinkIcon,
    syncing: Loader2,
};

export default function LeadTable({
  leads,
  onDeleteLead,
  onUpdateLead,
  selectedLeadIds,
  onSelectionChange,
  onSelectAll,
  onSyncComplete,
  onEditLead,
}: LeadTableProps) {
  const [selectedLeadForAction, setSelectedLeadForAction] = useState<Lead | null>(null);
  const [isSuggestTaskDialogOpen, setIsSuggestTaskDialogOpen] = useState(false);
  const [isSendEmailDialogOpen, setIsSendEmailDialogOpen] = useState(false);
  const [emailDialogPurpose, setEmailDialogPurpose] = useState<'general' | 'welcome'>('general');
  const [isSendSmsDialogOpen, setIsSendSmsDialogOpen] = useState(false);
  const [isPlanWhatsappDialogOpen, setIsPlanWhatsappDialogOpen] = useState(false);
  const [syncingState, setSyncingState] = useState<{ leadId: string; platform: 'brevo' | 'hubspot' } | null>(null);
  const { toast } = useToast();
  const { appUser, isUser } = useAuth();
  const { apiKeys, companyName } = useCompanyApiKeys();
  
  const profileBusinessName = companyName || "Your Company";


  const isAllSelectedOnPage = leads.length > 0 && leads.every(lead => selectedLeadIds.has(lead.id));

  
  const handleSuggestTasks = (lead: Lead) => {
    setSelectedLeadForAction(lead);
    setIsSuggestTaskDialogOpen(true);
  };

  const handleSendEmail = (lead: Lead) => {
    setSelectedLeadForAction(lead);
    setEmailDialogPurpose('general');
    setIsSendEmailDialogOpen(true);
  };

  const handleSendSms = (lead: Lead) => {
    setSelectedLeadForAction(lead);
    setIsSendSmsDialogOpen(true);
  };

  const handlePlanWhatsApp = (lead: Lead) => {
    setSelectedLeadForAction(lead);
    setIsPlanWhatsappDialogOpen(true);
  };

  const handleSendWhatsAppDirect = (lead: Lead, message?: string) => {
    if (!lead.phone) {
      toast({ title: "No Phone Number", description: `${lead.name} does not have a phone number.`, variant: "destructive" });
      return;
    }
    let cleanedPhone = lead.phone.replace(/\\D/g, '');
    if (!cleanedPhone) {
      toast({ title: "Invalid Phone Number", description: `Cannot open WhatsApp for ${lead.name} because the phone number is invalid.`, variant: "destructive" });
      return;
    }
    const defaultMessage = `Hi *${lead.name}*,\n\nRegarding your inquiry about ${lead.source || 'our services'}...\n\nBest regards,\n*${profileBusinessName}*`;
    const finalMessage = message || defaultMessage;
    const whatsappUrl = `https://wa.me/${cleanedPhone}?text=${encodeURIComponent(finalMessage)}`;
    const newWindow = window.open(whatsappUrl, '_blank');
    if (!newWindow) {
      window.location.href = whatsappUrl;
    }
    toast({ title: "Opening WhatsApp", description: `Preparing message for *${lead.name}*.` });
  };


  const handleTriggerSync = async (leadToSync: Lead, platform: 'brevo' | 'hubspot') => {
    if (!appUser?.companyId) return;
    setSyncingState({ leadId: leadToSync.id, platform });
    
    const apiKey = apiKeys?.[platform]?.apiKey;

    if (!apiKey) {
      toast({
        title: `${platform.charAt(0).toUpperCase() + platform.slice(1)} Key Missing`,
        description: `Please configure your ${platform} API key in Settings to sync.`,
        variant: 'destructive'
      });
      setSyncingState(null);
      return;
    }

    try {
      const result =
        platform === 'brevo'
          ? await syncSingleLeadToBrevoAction(leadToSync, apiKey)
          : await syncSingleLeadToHubspotAction(leadToSync, apiKey);

      const statusKey = `${platform}SyncStatus` as const;
      const errorKey = `${platform}ErrorMessage` as const;
      const idKey = `${platform}ContactId` as const;

      const updatedLead: Lead = {
        ...leadToSync,
        [statusKey]: result.success ? 'synced' : 'failed',
        [errorKey]: result.success ? undefined : result.errorMessage,
        [idKey]: result.success ? result.contactId : leadToSync[idKey],
      };
      await updateStoredLead(updatedLead);

      toast({
        title: `${platform.charAt(0).toUpperCase() + platform.slice(1)} Sync: ${result.success ? 'Success' : 'Failed'}`,
        description: result.success
          ? `${leadToSync.name} has been successfully synced.`
          : result.errorMessage || 'An unknown error occurred during sync.',
        variant: result.success ? 'default' : 'destructive',
      });
    } catch (error: any) {
      toast({
        title: `${platform.charAt(0).toUpperCase() + platform.slice(1)} Sync Error`,
        description: error.message || 'Unexpected error.',
        variant: 'destructive',
      });
       const statusKey = `${platform}SyncStatus` as const;
       const errorKey = `${platform}ErrorMessage` as const;
       const updatedLead: Lead = {
            ...leadToSync,
            [statusKey]: 'failed',
            [errorKey]: error.message || 'Unexpected error.',
       };
       await updateStoredLead(updatedLead);
    } finally {
      setSyncingState(null);
      onSyncComplete();
    }
  };

  const getValidDate = (timestamp: any): Date | null => {
    if (!timestamp) return null;
    if (timestamp.toDate) return timestamp.toDate(); // Firestore timestamp
    if (!isNaN(new Date(timestamp).getTime())) return new Date(timestamp); // ISO string or other valid date string
    return null;
  };

  return (
    <>
      <div className="rounded-lg border shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px] px-4">
                 <Checkbox
                    checked={isAllSelectedOnPage}
                    onCheckedChange={(checked) => onSelectAll(!!checked)}
                    aria-label="Select all leads on this page"
                    className="translate-y-[2px]"
                 />
              </TableHead>
              <TableHead>Name</TableHead>
              {!isUser && <TableHead className="hidden sm:table-cell">Assigned To</TableHead>}
              <TableHead className="hidden md:table-cell">Email</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden lg:table-cell">Sync Status</TableHead>
              <TableHead className="hidden lg:table-cell">Last Contacted</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {leads.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                  No leads to display on this page.
                </TableCell>
              </TableRow>
            ) : (
              leads.map((lead) => {
                const isSyncingThisLead = syncingState?.leadId === lead.id;
                const isBrevoSyncing = isSyncingThisLead && syncingState?.platform === 'brevo';
                const isHubspotSyncing = isSyncingThisLead && syncingState?.platform === 'hubspot';

                const brevoSyncStatus = isBrevoSyncing ? 'syncing' : (lead.brevoSyncStatus || 'unsynced');
                const hubspotSyncStatus = isHubspotSyncing ? 'syncing' : (lead.hubspotSyncStatus || 'unsynced');
                
                const BrevoIcon = syncStatusIcons[brevoSyncStatus];
                const HubspotIcon = syncStatusIcons[hubspotSyncStatus];
                const brevoColor = syncStatusColors[brevoSyncStatus];
                const hubspotColor = syncStatusColors[hubspotSyncStatus];
                const isSelected = selectedLeadIds.has(lead.id);
                const lastContactedDate = getValidDate(lead.lastContacted);

                return (
                  <TableRow key={lead.id} data-state={isSelected ? "selected" : undefined}>
                     <TableCell className="px-4">
                        <Checkbox
                            checked={isSelected}
                            onCheckedChange={(checked) => onSelectionChange(lead.id, !!checked)}
                            aria-label={`Select lead ${lead.name}`}
                            className="translate-y-[2px]"
                         />
                     </TableCell>
                    <TableCell className="font-medium">{lead.name}</TableCell>
                    {!isUser && <TableCell className="hidden sm:table-cell text-muted-foreground text-xs">{lead.assignedTo || 'Unassigned'}</TableCell>}
                    <TableCell className="hidden md:table-cell text-muted-foreground">{lead.email}</TableCell>
                    <TableCell>
                      <Badge className={`${statusColors[lead.status]} text-white`}>{lead.status}</Badge>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <div className="flex flex-col gap-1">
                        <div className={`flex items-center gap-1.5 text-xs ${brevoColor}`} title={lead.brevoErrorMessage || brevoSyncStatus}>
                          <BrevoIcon className={`h-4 w-4 ${brevoSyncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                          <span className="capitalize font-medium">Brevo:</span> {brevoSyncStatus}
                        </div>
                        <div className={`flex items-center gap-1.5 text-xs ${hubspotColor}`} title={lead.hubspotErrorMessage || hubspotSyncStatus}>
                          <HubspotIcon className={`h-4 w-4 ${hubspotSyncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                          <span className="capitalize font-medium">HubSpot:</span> {hubspotSyncStatus}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell text-muted-foreground">
                      {lastContactedDate ? format(lastContactedDate, 'PPp') : 'N/A'}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" disabled={isSyncingThisLead}>
                            {isSyncingThisLead ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreHorizontal className="h-4 w-4" />}
                            <span className="sr-only">Lead Actions</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem asChild>
                             <Link href={`/crm/leads/${lead.id}`}><Eye className="mr-2 h-4 w-4" /> View Details</Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => onEditLead(lead)}>
                            <Edit2 className="mr-2 h-4 w-4" /> Edit Lead
                          </DropdownMenuItem>
                           <DropdownMenuItem onSelect={() => handleSuggestTasks(lead)}>
                            <Wand2 className="mr-2 h-4 w-4" /> Suggest Next Tasks
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuLabel>Sync</DropdownMenuLabel>
                          <DropdownMenuItem onSelect={() => handleTriggerSync(lead, 'brevo')} disabled={isSyncingThisLead}>
                            {isBrevoSyncing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <SendIcon className="mr-2 h-4 w-4" />}
                            {lead.brevoSyncStatus === 'synced' ? 'Re-Sync to Brevo' : 'Sync to Brevo'}
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => handleTriggerSync(lead, 'hubspot')} disabled={isSyncingThisLead}>
                            {isHubspotSyncing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <SendIcon className="mr-2 h-4 w-4" />}
                            {lead.hubspotSyncStatus === 'synced' ? 'Re-Sync to HubSpot' : 'Sync to HubSpot'}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuLabel>Communicate</DropdownMenuLabel>
                          <DropdownMenuItem onSelect={() => handleSendEmail(lead)}>
                            <Mail className="mr-2 h-4 w-4" /> Send Email
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => handleSendSms(lead)} disabled={!lead.phone}>
                            <MessageSquare className="mr-2 h-4 w-4" /> Send SMS
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => handleSendWhatsAppDirect(lead)} disabled={!lead.phone}>
                            <WhatsAppIcon className="mr-2 h-4 w-4" /> Send WhatsApp
                          </DropdownMenuItem>
                           <DropdownMenuItem onSelect={() => handlePlanWhatsApp(lead)} disabled={!lead.phone}>
                            <Wand2 className="mr-2 h-4 w-4" /> Plan WhatsApp with AI
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <DropdownMenuItem
                                className="text-destructive focus:text-destructive focus:bg-destructive/10"
                                onSelect={(e) => e.preventDefault()}
                              >
                                <Trash2 className="mr-2 h-4 w-4" /> Delete Lead
                              </DropdownMenuItem>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This action cannot be undone. This will permanently delete the lead "{lead.name}" from your local storage.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => onDeleteLead(lead.id)} className={buttonVariants({ variant: "destructive" })}>
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {selectedLeadForAction && (
        <SuggestTaskDialog
          lead={selectedLeadForAction}
          isOpen={isSuggestTaskDialogOpen}
          onOpenChange={setIsSuggestTaskDialogOpen}
        />
      )}

      <SendEmailDialog
        lead={selectedLeadForAction}
        isOpen={isSendEmailDialogOpen}
        onOpenChange={setIsSendEmailDialogOpen}
        initialEmailPurpose={emailDialogPurpose}
      />

      <SendSmsDialog
        lead={selectedLeadForAction}
        isOpen={isSendSmsDialogOpen}
        onOpenChange={setIsSendSmsDialogOpen}
      />
      {selectedLeadForAction && (
        <PlanWhatsappMessageDialog
            lead={selectedLeadForAction}
            isOpen={isPlanWhatsappDialogOpen}
            onOpenChange={setIsPlanWhatsappDialogOpen}
            onSend={(message) => handleSendWhatsAppDirect(selectedLeadForAction, message)}
        />
      )}
    </>
  );
}
