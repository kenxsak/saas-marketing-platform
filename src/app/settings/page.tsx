
"use client";

import PageTitle from '@/components/ui/page-title';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { useEffect, useState, useCallback } from 'react';
import ApiKeyManager from '@/components/settings/api-key-manager';
import WebhookInfo from '@/components/settings/webhook-info';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CreditCard, Link2Icon, UserCircle, Bell, List, Users, Flag, Timer, Settings as SettingsIcon } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import PlanManager from '@/components/settings/plan-manager';
import { useAuth } from '@/hooks/use-auth';
import SubscriptionDetails from '@/components/settings/subscription-details';
import UserManager from '@/components/settings/user-manager';
import AdminManager from '@/components/settings/admin-manager';
import { getStoredFeatures, saveStoredFeatures, getTrialSettings, saveTrialSettings, getStoredPlans, updateUserProfile, updateCompanyProfile } from '@/lib/saas-data';
import type { Feature, TrialSettings, Plan as PlanType } from '@/types/saas';
import { Loader2 } from 'lucide-react';

export default function SettingsPage() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const { appUser, company, isSuperAdmin, isAdmin, isManager, refreshAuthContext } = useAuth();
  
  const [activeTab, setActiveTab] = useState('profile');
  const [isLoading, setIsLoading] = useState(true);

  // State for Profile Information
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');

  // State for Company Information
  const [companyName, setCompanyName] = useState('');
  const [companyWebsite, setCompanyWebsite] = useState('');
  const [companyCountry, setCompanyCountry] = useState('');
  
  // State for SuperAdmin
  const [features, setFeatures] = useState<Feature[]>([]);
  const [trialSettings, setTrialSettings] = useState<TrialSettings | null>(null);
  const [allPlans, setAllPlans] = useState<PlanType[]>([]);
  
  const getVisibleTabs = useCallback(() => {
    if (isSuperAdmin) {
      return ['billing', 'users'];
    }
    if (isAdmin) {
      return ['profile', 'billing', 'users', 'integrations', 'webhooks', 'notifications'];
    }
    if(isManager) {
        return ['profile', 'billing', 'users', 'notifications'];
    }
    return ['profile', 'billing', 'notifications'];
  }, [isSuperAdmin, isAdmin, isManager]);
  
  const loadProfileAndCompanyData = useCallback(async () => {
    if (appUser && company) {
        setIsLoading(true);
        // Set user profile state
        setProfileName(appUser.name || '');
        setProfilePhone(appUser.phone || '');

        // Set company profile state
        setCompanyName(company.name || '');
        setCompanyWebsite(company.website || '');
        setCompanyCountry(company.country || 'United States');
        setIsLoading(false);
    }
  }, [appUser, company]);

  const loadSuperAdminData = useCallback(async () => {
    if (isSuperAdmin) {
        setFeatures(await getStoredFeatures());
        setTrialSettings(await getTrialSettings());
        setAllPlans(await getStoredPlans());
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    const visibleTabs = getVisibleTabs();
    const tabQueryParam = searchParams.get('tab');
    
    if (tabQueryParam && visibleTabs.includes(tabQueryParam)) {
      setActiveTab(tabQueryParam);
    } else {
      setActiveTab(visibleTabs[0]);
    }
    
    if (appUser) {
        loadProfileAndCompanyData();
    }
    
    if (isSuperAdmin) {
        loadSuperAdminData();
    }
  }, [searchParams, appUser, getVisibleTabs, loadProfileAndCompanyData, isSuperAdmin, loadSuperAdminData]);

  const handleProfileSave = async () => {
    if (!appUser || !company) return;
    setIsLoading(true);
    
    await updateUserProfile(appUser.uid, { name: profileName, phone: profilePhone });
    await updateCompanyProfile(company.id, { name: companyName, website: companyWebsite, country: companyCountry });
    
    // Refresh context to reflect changes globally
    await refreshAuthContext();

    setIsLoading(false);
    toast({
      title: 'Profile Saved',
      description: `Your profile and company details have been updated in the database.`,
    });
  };
  
  const handleFeatureToggle = (featureId: string) => {
    const updatedFeatures = features.map(f => f.id === featureId ? { ...f, active: !f.active } : f);
    setFeatures(updatedFeatures);
    saveStoredFeatures(updatedFeatures);
    toast({ title: 'Feature status updated.' });
  };

  const handleTrialSettingsChange = (field: keyof TrialSettings, value: string | number) => {
    if (!trialSettings) return;
    setTrialSettings({ ...trialSettings, [field]: value });
  };

  const handleSaveTrialSettings = () => {
    if (trialSettings) {
        saveTrialSettings(trialSettings);
        toast({ title: 'Trial settings saved.' });
    }
  };

  const visibleTabs = getVisibleTabs();

  if (isLoading && !isSuperAdmin) {
    return (
      <div className="space-y-8">
        <PageTitle title="Settings" description="Manage your application preferences and account details." />
        <Card>
            <CardHeader><CardTitle>Loading Settings...</CardTitle></CardHeader>
            <CardContent className="flex items-center justify-center h-40"><Loader2 className="h-8 w-8 animate-spin text-primary" /></CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageTitle title="Settings" description="Manage your application preferences and account details." />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="h-auto flex-wrap justify-start gap-2 mb-6">
            {visibleTabs.includes('profile') && <TabsTrigger value="profile"><UserCircle className="mr-2 h-4 w-4 inline-block" />Profile</TabsTrigger>}
            {visibleTabs.includes('billing') && (
                <TabsTrigger value="billing">
                    {isSuperAdmin ? <List className="mr-2 h-4 w-4 inline-block" /> : <CreditCard className="mr-2 h-4 w-4 inline-block" />}
                    {isSuperAdmin ? 'Plans & Features' : 'Billing'}
                </TabsTrigger>
            )}
            {visibleTabs.includes('users') && <TabsTrigger value="users"><Users className="mr-2 h-4 w-4 inline-block" />User Management</TabsTrigger>}
            {visibleTabs.includes('integrations') && <TabsTrigger value="integrations"><SettingsIcon className="mr-2 h-4 w-4 inline-block" />API Keys</TabsTrigger>}
            {visibleTabs.includes('webhooks') && <TabsTrigger value="webhooks"><Link2Icon className="mr-2 h-4 w-4 inline-block" />Webhooks</TabsTrigger>}
            {visibleTabs.includes('notifications') && <TabsTrigger value="notifications"><Bell className="mr-2 h-4 w-4 inline-block" />Notifications</TabsTrigger>}
        </TabsList>

        {visibleTabs.includes('profile') && 
            <TabsContent value="profile">
              <Card>
                <CardHeader>
                  <CardTitle>Profile Information</CardTitle>
                  <CardDescription>Update your personal and business details. This data is saved to your account in the database.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div><Label htmlFor="fullName">Full Name</Label><Input id="fullName" placeholder="Your Full Name" value={profileName} onChange={e => setProfileName(e.target.value)} /></div>
                        <div><Label htmlFor="businessNameSettings">Business Name</Label><Input id="businessNameSettings" placeholder="Your Business Name" value={companyName} onChange={e => setCompanyName(e.target.value)} /></div>
                        <div><Label htmlFor="websiteUrl">Website URL</Label><Input id="websiteUrl" type="url" placeholder="https://your.company" value={companyWebsite} onChange={e => setCompanyWebsite(e.target.value)} /></div>
                        <div>
                            <Label htmlFor="country">Country</Label>
                            <Select value={companyCountry} onValueChange={setCompanyCountry}>
                                <SelectTrigger id="country"><SelectValue placeholder="Select Country" /></SelectTrigger>
                                <SelectContent className="max-h-[300px]">
                                    <SelectItem value="Afghanistan">Afghanistan</SelectItem>
                                    <SelectItem value="Albania">Albania</SelectItem>
                                    <SelectItem value="Algeria">Algeria</SelectItem>
                                    <SelectItem value="Argentina">Argentina</SelectItem>
                                    <SelectItem value="Australia">Australia</SelectItem>
                                    <SelectItem value="Austria">Austria</SelectItem>
                                    <SelectItem value="Bahrain">Bahrain</SelectItem>
                                    <SelectItem value="Bangladesh">Bangladesh</SelectItem>
                                    <SelectItem value="Belgium">Belgium</SelectItem>
                                    <SelectItem value="Brazil">Brazil</SelectItem>
                                    <SelectItem value="Bulgaria">Bulgaria</SelectItem>
                                    <SelectItem value="Canada">Canada</SelectItem>
                                    <SelectItem value="Chile">Chile</SelectItem>
                                    <SelectItem value="China">China</SelectItem>
                                    <SelectItem value="Colombia">Colombia</SelectItem>
                                    <SelectItem value="Croatia">Croatia</SelectItem>
                                    <SelectItem value="Cyprus">Cyprus</SelectItem>
                                    <SelectItem value="Czech Republic">Czech Republic</SelectItem>
                                    <SelectItem value="Denmark">Denmark</SelectItem>
                                    <SelectItem value="Egypt">Egypt</SelectItem>
                                    <SelectItem value="Estonia">Estonia</SelectItem>
                                    <SelectItem value="Finland">Finland</SelectItem>
                                    <SelectItem value="France">France</SelectItem>
                                    <SelectItem value="Germany">Germany</SelectItem>
                                    <SelectItem value="Greece">Greece</SelectItem>
                                    <SelectItem value="Hong Kong">Hong Kong</SelectItem>
                                    <SelectItem value="Hungary">Hungary</SelectItem>
                                    <SelectItem value="Iceland">Iceland</SelectItem>
                                    <SelectItem value="India">India</SelectItem>
                                    <SelectItem value="Indonesia">Indonesia</SelectItem>
                                    <SelectItem value="Ireland">Ireland</SelectItem>
                                    <SelectItem value="Israel">Israel</SelectItem>
                                    <SelectItem value="Italy">Italy</SelectItem>
                                    <SelectItem value="Japan">Japan</SelectItem>
                                    <SelectItem value="Jordan">Jordan</SelectItem>
                                    <SelectItem value="Kenya">Kenya</SelectItem>
                                    <SelectItem value="Kuwait">Kuwait</SelectItem>
                                    <SelectItem value="Latvia">Latvia</SelectItem>
                                    <SelectItem value="Lithuania">Lithuania</SelectItem>
                                    <SelectItem value="Luxembourg">Luxembourg</SelectItem>
                                    <SelectItem value="Malaysia">Malaysia</SelectItem>
                                    <SelectItem value="Malta">Malta</SelectItem>
                                    <SelectItem value="Mexico">Mexico</SelectItem>
                                    <SelectItem value="Netherlands">Netherlands</SelectItem>
                                    <SelectItem value="New Zealand">New Zealand</SelectItem>
                                    <SelectItem value="Nigeria">Nigeria</SelectItem>
                                    <SelectItem value="Norway">Norway</SelectItem>
                                    <SelectItem value="Oman">Oman</SelectItem>
                                    <SelectItem value="Pakistan">Pakistan</SelectItem>
                                    <SelectItem value="Peru">Peru</SelectItem>
                                    <SelectItem value="Philippines">Philippines</SelectItem>
                                    <SelectItem value="Poland">Poland</SelectItem>
                                    <SelectItem value="Portugal">Portugal</SelectItem>
                                    <SelectItem value="Qatar">Qatar</SelectItem>
                                    <SelectItem value="Romania">Romania</SelectItem>
                                    <SelectItem value="Russia">Russia</SelectItem>
                                    <SelectItem value="Saudi Arabia">Saudi Arabia</SelectItem>
                                    <SelectItem value="Singapore">Singapore</SelectItem>
                                    <SelectItem value="Slovakia">Slovakia</SelectItem>
                                    <SelectItem value="Slovenia">Slovenia</SelectItem>
                                    <SelectItem value="South Africa">South Africa</SelectItem>
                                    <SelectItem value="South Korea">South Korea</SelectItem>
                                    <SelectItem value="Spain">Spain</SelectItem>
                                    <SelectItem value="Sri Lanka">Sri Lanka</SelectItem>
                                    <SelectItem value="Sweden">Sweden</SelectItem>
                                    <SelectItem value="Switzerland">Switzerland</SelectItem>
                                    <SelectItem value="Taiwan">Taiwan</SelectItem>
                                    <SelectItem value="Thailand">Thailand</SelectItem>
                                    <SelectItem value="Turkey">Turkey</SelectItem>
                                    <SelectItem value="United Arab Emirates">United Arab Emirates</SelectItem>
                                    <SelectItem value="United Kingdom">United Kingdom</SelectItem>
                                    <SelectItem value="United States">United States</SelectItem>
                                    <SelectItem value="Vietnam">Vietnam</SelectItem>
                                </SelectContent>
                            </Select>
                            <p className="text-xs text-muted-foreground mt-1">Prices automatically display in your country&apos;s currency</p>
                        </div>
                        <div><Label htmlFor="emailSettings">Email Address</Label><Input id="emailSettings" type="email" value={appUser?.email || ''} disabled /><p className="text-xs text-muted-foreground mt-1">Email address cannot be changed.</p></div>
                        <div><Label htmlFor="phoneSettings">Phone Number</Label><Input id="phoneSettings" type="tel" placeholder="+91 00000 00000" value={profilePhone} onChange={e => setProfilePhone(e.target.value)} /></div>
                        <div><Label htmlFor="roleSettings">Your Role</Label><Input id="roleSettings" type="text" value={appUser?.role || 'N/A'} disabled className="capitalize" /><p className="text-xs text-muted-foreground mt-1">Your role within the company.</p></div>
                        <div><Label htmlFor="companyIdSettings">Your Company ID</Label><Input id="companyIdSettings" type="text" value={appUser?.companyId || 'N/A'} disabled /><p className="text-xs text-muted-foreground mt-1">Unique identifier for your company.</p></div>
                    </div>
                </CardContent>
                 <CardFooter>
                    <Button onClick={handleProfileSave} disabled={isLoading}>
                      {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                      Save Profile
                    </Button>
                </CardFooter>
              </Card>
            </TabsContent>
        }
        
        {visibleTabs.includes('billing') &&
            <TabsContent value="billing">
                {isSuperAdmin ? 
                <PlanManager />
                : <SubscriptionDetails />}
            </TabsContent>
        }

        {visibleTabs.includes('users') &&
            <TabsContent value="users">
                {isSuperAdmin ? <AdminManager /> : ((isAdmin || isManager) && <UserManager />)}
            </TabsContent>
        }

        {visibleTabs.includes('integrations') &&
            <TabsContent value="integrations">
                <ApiKeyManager />
            </TabsContent>
        }

        {visibleTabs.includes('webhooks') && <TabsContent value="webhooks"><WebhookInfo /></TabsContent>}
        {visibleTabs.includes('notifications') && <TabsContent value="notifications"><Card><CardHeader><CardTitle>Notification Settings</CardTitle><CardDescription>Manage how you receive notifications from OmniFlow.</CardDescription></CardHeader><CardContent className="space-y-4"><p className="text-sm text-muted-foreground">Notification settings customization will be available here in a future update.</p></CardContent></Card></TabsContent>}
      </Tabs>
    </div>
  );
}
