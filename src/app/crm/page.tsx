
"use client";

import React, { useState, useEffect, useMemo, useCallback, type ChangeEvent, type Dispatch, type SetStateAction } from 'react';
import * as XLSX from 'xlsx';
import PageTitle from '@/components/ui/page-title';
import LeadTable from '@/components/crm/lead-table';
import LeadPipelineView from '@/components/crm/LeadPipelineView';
import AddLeadDialog from '@/components/crm/add-lead-dialog';
import EditLeadDialog from '@/components/crm/edit-lead-dialog';
import CrmDashboard from '@/components/crm/crm-dashboard';
import type { Lead } from '@/lib/mock-data';
import { getStoredLeads, addStoredLead, deleteStoredLead, updateStoredLead, triggerAutomation } from '@/lib/mock-data';
import { Button } from '@/components/ui/button';
import { RefreshCw, Loader2, Search, DatabaseZap, Upload, FileDown, Copy, Rows, LayoutGrid, Users, Link as LinkIcon } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { syncSelectedLeadsAction, type BulkSyncResult } from '@/actions/crm-sync-actions';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { logActivity } from '@/lib/activity-log';
import type { AppUser } from '@/types/saas';
import Link from 'next/link';
import { useAuth } from '@/hooks/use-auth';
import { getCompanyUsers } from '@/lib/saas-data';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCompanyApiKeys } from '@/hooks/use-company-api-keys';

export default function CrmPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isBulkSyncing, setIsBulkSyncing] = useState(false);
  const [selectedLeadIds, setSelectedLeadIds] = useState<Set<string>>(new Set());
  const [isUploading, setIsUploading] = useState(false);
  const [isSelectedSyncing, setIsSelectedSyncing] = useState(false);
  const [publicFormUrl, setPublicFormUrl] = useState('');
  const { toast } = useToast();

  const [selectedLeadForAction, setSelectedLeadForAction] = useState<Lead | null>(null);
  const [isSendEmailDialogOpen, setIsSendEmailDialogOpen] = useState(false);
  const [emailDialogPurpose, setEmailDialogPurpose] = useState<'general' | 'welcome'>('general');

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  
  const { appUser, isAdmin, isManager, isUser } = useAuth();
  const { apiKeys } = useCompanyApiKeys();
  const [companyUsers, setCompanyUsers] = useState<AppUser[]>([]);
  const [filterByUserId, setFilterByUserId] = useState('all');
  const [viewMode, setViewMode] = useState<'table' | 'pipeline'>('table');

  const [currentPage, setCurrentPage] = useState(1);
  const [leadsPerPage, setLeadsPerPage] = useState(10);

  const loadLeads = useCallback(async () => {
    if (!appUser?.companyId) return;
    setIsLoading(true);
    try {
        const storedLeads = await getStoredLeads(appUser.companyId);
        setLeads(storedLeads);
    } catch (error) {
        console.error("Failed to load leads from Firestore:", error);
        toast({ title: "Error Loading Leads", description: "Could not fetch leads.", variant: "destructive" });
    } finally {
        setIsLoading(false);
    }
  }, [toast, appUser]);
  
  const getApiKeys = (): { brevoApiKey?: string; hubspotApiKey?: string } => {
    return {
        brevoApiKey: apiKeys?.brevo?.apiKey,
        hubspotApiKey: apiKeys?.hubspot?.apiKey,
    };
  };

  const processAndApplySyncResults = useCallback(async (result: BulkSyncResult) => {
    if (result.syncDetails.length === 0 || !appUser?.companyId) return { brevoSyncedCount: 0, brevoFailedCount: 0, hubspotSyncedCount: 0, hubspotFailedCount: 0 };
    
    let brevoSyncedCount = 0;
    let brevoFailedCount = 0;
    let hubspotSyncedCount = 0;
    let hubspotFailedCount = 0;
    let leadForWelcomeEmail: Lead | null = null;
    
    for (const detail of result.syncDetails) {
      const leadToUpdate = leads.find(l => l.id === detail.leadId);
      if (!leadToUpdate) continue;

      const statusKey = `${detail.platform}SyncStatus` as const;
      const errorKey = `${detail.platform}ErrorMessage` as const;
      const idKey = `${detail.platform}ContactId` as const;

      const updatedLead: Lead = {
          ...leadToUpdate,
          [statusKey]: detail.success ? 'synced' : 'failed',
          [errorKey]: detail.success ? undefined : detail.errorMessage,
          [idKey]: detail.success ? detail.contactId : leadToUpdate[idKey],
      };
      await updateStoredLead(updatedLead);
      
      if (detail.platform === 'brevo') {
        if (detail.success) {
            brevoSyncedCount++;
            if (detail.isNewContact && !leadForWelcomeEmail) leadForWelcomeEmail = updatedLead;
        } else brevoFailedCount++;
      } else if (detail.platform === 'hubspot') {
        if (detail.success) hubspotSyncedCount++; else hubspotFailedCount++;
      }
    }

    await loadLeads(); // Refresh UI with all changes

    if (leadForWelcomeEmail) {
        triggerAutomation('newLead', leadForWelcomeEmail).then(automationResult => {
             if (automationResult.success) {
                toast({
                    title: "Lead Nurturing Automation Started!",
                    description: automationResult.message
                });
            }
        });
    }

    return { brevoSyncedCount, brevoFailedCount, hubspotSyncedCount, hubspotFailedCount };
  }, [leads, loadLeads, toast, appUser]);

  const handleAddLead = useCallback(async (newLeadData: Omit<Lead, 'id' | 'createdAt' | 'lastContacted' | 'brevoSyncStatus' | 'hubspotSyncStatus' | 'brevoContactId' | 'hubspotContactId' | 'brevoErrorMessage' | 'hubspotErrorMessage'| 'companyId'>) => {
    if (!appUser?.companyId) return;
    const leadWithCompany = { ...newLeadData, assignedTo: newLeadData.assignedTo || appUser.email };
    
    const newLead = await addStoredLead(appUser.companyId, leadWithCompany);
    await loadLeads();
    setCurrentPage(1);
    await logActivity({ companyId: appUser.companyId, description: `New lead "${newLead.name}" added.`, type: 'lead' });

    toast({ title: "New Lead Added", description: `"${newLead.name}" added. Initiating auto-sync...`});
    try {
      const { brevoApiKey, hubspotApiKey } = getApiKeys();
      const result = await syncSelectedLeadsAction([newLead.id], brevoApiKey, hubspotApiKey);
      const counts = await processAndApplySyncResults(result);
      toast({
        title: "New Lead Auto-Sync Attempted",
        description: `Brevo: ${counts.brevoSyncedCount} synced, ${counts.brevoFailedCount} failed. HubSpot: ${counts.hubspotSyncedCount} synced, ${counts.hubspotFailedCount} failed.`,
        variant: (counts.brevoFailedCount > 0 || counts.hubspotFailedCount > 0) ? 'destructive' : 'default',
        duration: 7000
      });
      // Further automation trigger after sync is now handled within processAndApplySyncResults
    } catch (error: any) {
      toast({ title: 'New Lead Auto-Sync Error', description: error.message || 'An unexpected error occurred.', variant: 'destructive' });
      await loadLeads();
    }
  }, [processAndApplySyncResults, loadLeads, toast, appUser]);

  const handleDeleteLead = async (leadId: string) => {
    const leadToDelete = leads.find(l => l.id === leadId);
    if (!appUser?.companyId || !leadToDelete) return;
    await deleteStoredLead(leadId);
    await logActivity({ companyId: appUser.companyId, description: `Lead deleted: "${leadToDelete.name}"`, type: 'lead'});
    await loadLeads();
    setSelectedLeadIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(leadId);
        return newSet;
    });
    toast({ title: "Lead Deleted", description: "The lead has been removed." });
  };

  const handleUpdateLead = useCallback(async (updatedLead: Lead) => {
    const originalLead = leads.find(l => l.id === updatedLead.id);
    await updateStoredLead(updatedLead);
    toast({ title: "Lead Updated", description: `"${updatedLead.name}" updated. Initiating auto-sync...` });
    if(appUser?.companyId) {
         await logActivity({ companyId: appUser.companyId, description: `Lead updated: "${updatedLead.name}"`, type: 'lead' });
    }
    try {
     const { brevoApiKey, hubspotApiKey } = getApiKeys();
     const result = await syncSelectedLeadsAction([updatedLead.id], brevoApiKey, hubspotApiKey);
     const counts = await processAndApplySyncResults(result);
      toast({
        title: "Updated Lead Auto-Sync Attempted",
        description: `Brevo: ${counts.brevoSyncedCount} synced, ${counts.brevoFailedCount} failed. HubSpot: ${counts.hubspotSyncedCount} synced, ${counts.hubspotFailedCount} failed.`,
        variant: (counts.brevoFailedCount > 0 || counts.hubspotFailedCount > 0) ? 'destructive' : 'default',
        duration: 7000
      });
      if (originalLead && originalLead.status !== 'Won' && updatedLead.status === 'Won') {
          const automationResult = await triggerAutomation('newCustomer', updatedLead);
          if (automationResult.success) {
              toast({ title: "Onboarding Automation Started!", description: automationResult.message, duration: 8000 });
          }
      }
    } catch (error: any) {
      toast({ title: 'Updated Lead Auto-Sync Error', description: error.message || 'An unexpected error occurred.', variant: 'destructive' });
    } finally {
        await loadLeads();
    }
  }, [loadLeads, toast, processAndApplySyncResults, leads, appUser]);

  const handleEditLead = (lead: Lead) => {
      setSelectedLeadForAction(lead);
      setIsEditDialogOpen(true);
  };

  const handleBulkSync = async () => {
    if (!appUser?.companyId) return;
    setIsBulkSyncing(true);
    toast({ title: "Bulk Sync Started", description: "Syncing all unsynced/failed leads..." });

    const allLeads = await getStoredLeads(appUser.companyId);
    const leadsToSync = allLeads.filter(lead => 
        (lead.brevoSyncStatus !== 'synced' && lead.brevoSyncStatus !== 'syncing') ||
        (lead.hubspotSyncStatus !== 'synced' && lead.hubspotSyncStatus !== 'syncing')
    );

    if (leadsToSync.length === 0) {
        toast({ title: "No Leads to Sync", description: "All leads are already synced or currently syncing." });
        setIsBulkSyncing(false);
        return;
    }

    const { brevoApiKey, hubspotApiKey } = getApiKeys();
    try {
      const result = await syncSelectedLeadsAction(leadsToSync.map(l => l.id), brevoApiKey, hubspotApiKey);
      const counts = await processAndApplySyncResults(result);
      toast({
          title: "Bulk Sync Completed",
          description: `Synced ${leadsToSync.length} leads. Brevo: ${counts.brevoSyncedCount} synced, ${counts.brevoFailedCount} failed. HubSpot: ${counts.hubspotSyncedCount} synced, ${counts.hubspotFailedCount} failed.`,
          variant: (counts.brevoFailedCount > 0 || counts.hubspotFailedCount > 0) ? 'destructive' : 'default',
          duration: 10000,
      });
    } catch (error: any) {
        toast({ title: 'Bulk Sync Error', description: error.message || 'An unexpected error occurred during bulk sync.', variant: 'destructive' });
    } finally {
        setIsBulkSyncing(false);
        await loadLeads();
    }
  };

  const handleSelectedLeadsSync = async () => {
      if (selectedLeadIds.size === 0) {
          toast({ title: "No Leads Selected", description: "Please select leads to sync using the checkboxes.", variant: "destructive" });
          return;
      }
      setIsSelectedSyncing(true);
      toast({ title: "Selected Sync Started", description: `Syncing ${selectedLeadIds.size} selected leads...` });

      const { brevoApiKey, hubspotApiKey } = getApiKeys();
      try {
        const result = await syncSelectedLeadsAction(Array.from(selectedLeadIds), brevoApiKey, hubspotApiKey);
        const counts = await processAndApplySyncResults(result);
        toast({
            title: "Selected Sync Completed",
            description: `Brevo: ${counts.brevoSyncedCount} synced, ${counts.brevoFailedCount} failed. HubSpot: ${counts.hubspotSyncedCount} synced, ${counts.hubspotFailedCount} failed.`,
            variant: (counts.brevoFailedCount > 0 || counts.hubspotFailedCount > 0) ? 'destructive' : 'default',
            duration: 10000
        });
      } catch (error: any) {
           toast({ title: 'Selected Sync Error', description: error.message || 'An unexpected error occurred.', variant: 'destructive' });
      } finally {
           setSelectedLeadIds(new Set());
           setIsSelectedSyncing(false);
           await loadLeads();
      }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
        if (!appUser?.companyId) return;
        const file = event.target.files?.[0];
        if (file) {
            setIsUploading(true);
            const reader = new FileReader();
            reader.onload = async (e) => {
                const data = e.target?.result;
                if (data) {
                    try {
                        const workbook = XLSX.read(data, { type: 'binary' });
                        const sheetName = workbook.SheetNames[0];
                        const worksheet = workbook.Sheets[sheetName];
                        const jsonData = XLSX.utils.sheet_to_json<any>(worksheet);

                        const leadsFromUpload = jsonData.map(row => ({
                            name: row['Name'] || `Lead from Upload`,
                            email: row['Email'] || '',
                            phone: row['Phone']?.toString() || undefined,
                            status: ['New', 'Contacted', 'Qualified', 'Lost', 'Won'].includes(row['Status']) ? row['Status'] : 'New',
                            source: row['Source'] || 'Excel Upload',
                            assignedTo: row['Assigned To'] || appUser.email,
                            attributes: { COMPANY_NAME: row['Company Name'], ROLE: row['Role'] },
                            brevoSyncStatus: 'unsynced' as const,
                            hubspotSyncStatus: 'unsynced' as const,
                        })).filter(lead => lead.email);

                        if (leadsFromUpload.length > 0) {
                             const addPromises = leadsFromUpload.map(lead => addStoredLead(appUser.companyId!, lead));
                             const addedLeads = await Promise.all(addPromises);
                             await loadLeads();
                             setCurrentPage(1);
                             toast({ title: 'Bulk Upload Successful', description: `${addedLeads.length} leads added. Initiating auto-sync...` });
                             await logActivity({ companyId: appUser.companyId, description: `Bulk uploaded ${addedLeads.length} leads.`, type: 'crm' });

                             const { brevoApiKey, hubspotApiKey } = getApiKeys();
                             const result = await syncSelectedLeadsAction(addedLeads.map(l => l.id), brevoApiKey, hubspotApiKey);
                             const counts = await processAndApplySyncResults(result);
                             toast({
                                  title: "Uploaded Leads Auto-Sync Attempted",
                                  description: `Brevo: ${counts.brevoSyncedCount} synced, ${counts.brevoFailedCount} failed. HubSpot: ${counts.hubspotSyncedCount} synced, ${counts.hubspotFailedCount} failed.`,
                                  variant: (counts.brevoFailedCount > 0 || counts.hubspotFailedCount > 0) ? 'destructive' : 'default',
                                  duration: 7000
                             });
                        } else {
                             toast({ title: 'No Leads Added', description: 'No valid leads with email addresses found in file.', variant: 'destructive' });
                        }
                    } catch (error: any) {
                        toast({ title: 'Bulk Upload Failed', description: `Error processing file: ${error.message}`, variant: 'destructive' });
                    } finally {
                         setIsUploading(false);
                         if (event.target) event.target.value = '';
                    }
                }
            };
            reader.readAsBinaryString(file);
        }
    };
    
  const handleDownloadTemplate = () => {
    const templateData = [
        { 'Name': 'John Doe', 'Email': 'john.doe@example.com', 'Phone': '+15551234567', 'Status': 'New', 'Source': 'Website', 'Assigned To': 'Jane Smith', 'Company Name': 'Acme Corp', 'Role': 'Manager' },
        { 'Name': 'Jane Smith', 'Email': 'jane.smith@example.com', 'Phone': '+15559876543', 'Status': 'Contacted', 'Source': 'Referral', 'Assigned To': '', 'Company Name': 'Beta Inc', 'Role': 'Developer' }
    ];
    const worksheet = XLSX.utils.json_to_sheet(templateData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Leads Template");
    XLSX.writeFile(workbook, "OmniFlow_Lead_Template.xlsx");
    toast({title: "Template Downloaded", description: "Excel template file generated."})
  };

  useEffect(() => {
    loadLeads();
    if (appUser?.companyId) {
        getCompanyUsers(appUser.companyId).then(setCompanyUsers);
    }
    if (typeof window !== 'undefined') {
      setPublicFormUrl(`${window.location.origin}/capture-lead`);
    }
  }, [loadLeads, appUser]);

  const filteredLeads = useMemo(() => {
    let leadsToFilter = leads;
    if (isUser && appUser) {
        leadsToFilter = leads.filter(lead => lead.assignedTo === appUser.email);
    }
    if ((isAdmin || isManager) && filterByUserId !== 'all') {
        leadsToFilter = leadsToFilter.filter(lead => lead.assignedTo === filterByUserId);
    }
    if (searchTerm) {
        const lowerCaseSearchTerm = searchTerm.toLowerCase();
        leadsToFilter = leadsToFilter.filter(lead => Object.values(lead).some(val => String(val).toLowerCase().includes(lowerCaseSearchTerm)));
    }
    return leadsToFilter;
  }, [leads, searchTerm, appUser, isUser, isAdmin, isManager, filterByUserId]);

  const indexOfLastLead = currentPage * leadsPerPage;
  const indexOfFirstLead = indexOfLastLead - leadsPerPage;
  const currentLeadsToDisplay = filteredLeads.slice(indexOfFirstLead, indexOfLastLead);
  const totalPages = Math.ceil(filteredLeads.length / leadsPerPage);

  const paginate = (pageNumber: number) => {
    if (pageNumber > 0 && pageNumber <= totalPages) {
        setCurrentPage(pageNumber);
    }
  };
  const handleLeadsPerPageChange = (value: string) => {
    setLeadsPerPage(parseInt(value, 10));
    setCurrentPage(1);
  };

  const handleSelectionChange = (leadId: string, isSelected: boolean) => {
    setSelectedLeadIds(prev => {
        const newSet = new Set(prev);
        if (isSelected) newSet.add(leadId); else newSet.delete(leadId);
        return newSet;
    });
  };

  const handleSelectAllOnPage = (isSelected: boolean) => {
    const idsOnPage = currentLeadsToDisplay.map(lead => lead.id);
    setSelectedLeadIds(prev => {
        const newSet = new Set(prev);
        if (isSelected) idsOnPage.forEach(id => newSet.add(id));
        else idsOnPage.forEach(id => newSet.delete(id));
        return newSet;
    });
  };

  const handleCopyPublicUrl = () => {
    navigator.clipboard.writeText(publicFormUrl)
        .then(() => toast({ title: "URL Copied!", description: "The public lead form URL has been copied to your clipboard."}))
        .catch(() => toast({ title: "Copy Failed", variant: "destructive" }));
  };

  if (isLoading && leads.length === 0) {
    return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <PageTitle title="Leads Management" description="View, add, sync, and manage your customer leads." />
        <div className="flex flex-col sm:flex-row flex-wrap gap-2 self-start md:self-center">
           <Button variant="outline" onClick={loadLeads} title="Refresh leads" disabled={isLoading || isBulkSyncing || isSelectedSyncing}>
                <RefreshCw className="mr-2 h-4 w-4" />Refresh
            </Button>
            {!isUser && (
                <>
                    <Button variant="outline" onClick={() => document.getElementById('bulk-upload-input')?.click()} disabled={isUploading}><Upload className="mr-2 h-4 w-4" />Bulk Upload</Button>
                    <input type="file" id="bulk-upload-input" accept=".xlsx, .xls, .csv" onChange={handleFileChange} style={{ display: 'none' }}/>
                    <Button variant="outline" size="sm" onClick={handleDownloadTemplate} title="Download Excel template"><FileDown className="mr-2 h-4 w-4" />Template</Button>
                </>
            )}
             <AddLeadDialog onAddLead={handleAddLead} />
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2">
            <CrmDashboard leads={filteredLeads} isLoading={isLoading && leads.length === 0} title={(isAdmin || isManager) && filterByUserId !== 'all' ? `Dashboard for ${companyUsers.find(u => u.email === filterByUserId)?.name || filterByUserId}` : 'Leads Dashboard'} />
        </div>
         <Card className="flex flex-col">
            <CardHeader>
                <CardTitle className="flex items-center"><LinkIcon className="mr-2 h-5 w-5 text-primary" /> Public Lead Form</CardTitle>
                <CardDescription>Share this URL to capture leads directly into your CRM.</CardDescription>
            </CardHeader>
            <CardContent className="flex-grow">
                <p className="text-sm font-medium mb-2">Your public form URL:</p>
                <div className="flex items-center gap-2">
                    <Input value={publicFormUrl} readOnly className="text-xs bg-muted"/>
                    <Button variant="outline" size="icon" onClick={handleCopyPublicUrl}><Copy className="h-4 w-4"/></Button>
                </div>
            </CardContent>
            <CardFooter>
                 <Button asChild variant="secondary" className="w-full">
                    <Link href={publicFormUrl} target="_blank">Open Form in New Tab</Link>
                </Button>
            </CardFooter>
        </Card>
      </div>

      <Card>
        <Tabs value={viewMode} onValueChange={(value) => setViewMode(value as 'table' | 'pipeline')}>
            <CardHeader>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <CardTitle>Leads Pipeline</CardTitle>
                  <CardDescription>View all leads in a table or as a Kanban-style pipeline.</CardDescription>
                </div>
                 <TabsList className="w-auto self-start sm:self-center">
                    <TabsTrigger value="table"><Rows className="mr-2 h-4 w-4"/>Table</TabsTrigger>
                    <TabsTrigger value="pipeline"><LayoutGrid className="mr-2 h-4 w-4"/>Pipeline</TabsTrigger>
                </TabsList>
              </div>
            </CardHeader>
            <CardContent>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                    <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                        <div className="relative w-full sm:w-64">
                          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                          <Input type="search" placeholder="Search leads..." className="pl-8 w-full" value={searchTerm} onChange={(e) => {setSearchTerm(e.target.value); setCurrentPage(1);}} />
                        </div>
                        {(isAdmin || isManager) && (
                            <div className="flex items-center gap-2">
                                <Users className="h-4 w-4 text-muted-foreground" />
                                <Select value={filterByUserId} onValueChange={(value) => {setFilterByUserId(value); setCurrentPage(1);}}>
                                    <SelectTrigger className="w-full sm:w-[200px]"><SelectValue placeholder="Filter by user..." /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Users</SelectItem>
                                        {companyUsers.map(user => <SelectItem key={user.uid} value={user.email}>{user.name || user.email}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                    </div>
                    {!isUser && (
                        <div className="flex gap-2 self-start sm:self-center">
                            <Button variant="default" size="sm" onClick={handleBulkSync} disabled={isBulkSyncing || isSelectedSyncing}><DatabaseZap className="mr-2 h-4 w-4" />Sync All Unsynced</Button>
                            <Button variant="secondary" size="sm" onClick={handleSelectedLeadsSync} disabled={isBulkSyncing || isSelectedSyncing || selectedLeadIds.size === 0}><DatabaseZap className="mr-2 h-4 w-4" />Sync Selected ({selectedLeadIds.size})</Button>
                        </div>
                    )}
                </div>
                <TabsContent value="table" className="m-0 p-0 border-0 outline-none">
                    <LeadTable leads={currentLeadsToDisplay} onDeleteLead={handleDeleteLead} onUpdateLead={handleUpdateLead} selectedLeadIds={selectedLeadIds} onSelectionChange={handleSelectionChange} onSelectAll={handleSelectAllOnPage} onSyncComplete={loadLeads} onEditLead={handleEditLead} />
                    {totalPages > 1 && (
                        <div className="flex items-center justify-between pt-4 border-t mt-4">
                          <div className="flex items-center gap-2 text-sm text-muted-foreground"><span>Rows per page:</span><Select value={leadsPerPage.toString()} onValueChange={handleLeadsPerPageChange}><SelectTrigger className="w-20 h-8"><SelectValue /></SelectTrigger><SelectContent>{[10, 25, 50, 100].map(val => <SelectItem key={val} value={val.toString()}>{val}</SelectItem>)}</SelectContent></Select></div>
                          <div className="text-sm text-muted-foreground">Page {currentPage} of {totalPages}</div>
                          <div className="flex items-center gap-2"><Button variant="outline" size="sm" onClick={() => paginate(currentPage - 1)} disabled={currentPage === 1}><ChevronLeft className="h-4 w-4" /> Previous</Button><Button variant="outline" size="sm" onClick={() => paginate(currentPage + 1)} disabled={currentPage === totalPages}>Next <ChevronRight className="h-4 w-4" /></Button></div>
                        </div>
                    )}
                </TabsContent>
                <TabsContent value="pipeline" className="m-0 p-0 border-0 outline-none"><LeadPipelineView leads={filteredLeads} onUpdateLead={handleUpdateLead} onDeleteLead={handleDeleteLead} onEditLead={handleEditLead}/></TabsContent>
            </CardContent>
        </Tabs>
      </Card>
      <EditLeadDialog lead={selectedLeadForAction} isOpen={isEditDialogOpen} onOpenChange={setIsEditDialogOpen} onSave={handleUpdateLead}/>
    </div>
  );
}
