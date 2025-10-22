
"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Home, Users, Mail, Bot, Settings as SettingsIcon, MessageSquareText, Send, ListChecks, 
  ChevronDown, Share2, UserCircle2, MessageCircle, Edit3, Lightbulb, Hash, CornerDownRight, ClipboardList, CheckCircle as TaskIcon,
  Brain, SendToBack, ShieldQuestion, BarChartBig, ClipboardCheck, Rss, PenSquare, LayoutDashboard, SendToBack as SendToBackIcon, PlusCircle, Users2
} from 'lucide-react';
import { SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarMenuSub, SidebarMenuSubButton, SidebarMenuSubItem } from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';
import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useFeatureFlag } from '@/hooks/use-feature-flag';

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  tooltip: string;
  subItems?: NavItem[];
  disabled?: boolean;
  featureId?: string; // Map nav item to a feature
}

const allNavItems: NavItem[] = [
  { href: '/', label: 'Dashboard', icon: Home, tooltip: 'Overview Dashboard' },
  {
    href: '/crm',
    label: 'Leads (CRM)',
    icon: UserCircle2, 
    tooltip: 'Manage Your Leads & Tasks',
    featureId: 'feat_core_crm',
    subItems: [
        { href: '/crm', label: 'Local Leads', icon: Users, tooltip: 'View & Manage Local Leads' },
        { href: '/crm/integrations', label: 'CRM Integrations', icon: SendToBack, tooltip: 'View Connected CRMs' },
        { href: '/tasks', label: 'Task Management', icon: ClipboardCheck, tooltip: 'View and manage tasks' },
    ]
  },
  {
    href: '/social-media',
    label: 'Content Factory',
    icon: PenSquare,
    tooltip: 'AI Content & Website Factory',
    featureId: 'feat_ai_content_gen',
    subItems: [
        { href: '/social-media', label: 'AI Content Generator', icon: Edit3, tooltip: 'Generate social media content, blogs, and sales pages' },
        { href: '/social-media/content-hub', label: 'Content Hub', icon: ClipboardList, tooltip: 'View saved posts, blogs, and pages' },
    ]
  },
  { href: '/ai-ads-manager', label: 'AI Ads Manager', icon: BarChartBig, tooltip: 'AI Ad Creative Generation & Planning', featureId: 'feat_ai_ads_manager' },
  { 
    href: '/email-marketing', 
    label: 'Email Marketing', 
    icon: Mail, 
    tooltip: 'Manage Email Campaigns (Brevo)', 
    featureId: 'feat_email_marketing',
    subItems: [
        { href: '/email-marketing', label: 'Dashboard', icon: LayoutDashboard, tooltip: 'View Email Campaign Stats' },
        { href: '/email-marketing/create-campaign', label: 'Create Campaign', icon: PlusCircle, tooltip: 'Create a new local campaign' },
        { href: '/email-marketing/automations', label: 'Automations', icon: SendToBackIcon, tooltip: 'Manage Automated Email Workflows' },
        { href: '/email-marketing/subscribers', label: 'Subscribers', icon: Users2, tooltip: 'View Brevo Lists & Subscribers' },
    ]
  },
  {
    href: '/sms-marketing',
    label: 'SMS Marketing',
    icon: MessageSquareText,
    tooltip: 'Manage SMS Campaigns (Twilio)',
    featureId: 'feat_sms_whatsapp',
    subItems: [
        { href: '/sms-marketing', label: 'SMS Log', icon: ListChecks, tooltip: 'View Twilio SMS Log' },
        { href: '/sms-marketing/send', label: 'Send New SMS', icon: Send, tooltip: 'Compose & Send SMS' },
    ]
  },
  { href: '/whatsapp-marketing', label: 'WhatsApp Marketing', icon: MessageCircle, tooltip: 'Manage WhatsApp Lists & Manual Campaigns via wa.me', featureId: 'feat_sms_whatsapp' },
  { href: '/ai-assistant', label: 'AI Onboarding', icon: Bot, tooltip: 'AI Onboarding & Strategy', featureId: 'feat_ai_onboarding' },
  { href: '/team-management', label: 'Team Management', icon: Users, tooltip: 'Manage Team Attendance', featureId: 'feat_core_crm' },
  { href: '/settings', label: 'Settings', icon: SettingsIcon, tooltip: 'Configure API Keys & Preferences' },
];

const superAdminNavItems: NavItem[] = [
  { href: '/', label: 'Dashboard', icon: Home, tooltip: 'Super Admin Dashboard' },
  { href: '/settings', label: 'Settings', icon: SettingsIcon, tooltip: 'Manage Plans & Admins' },
];

export default function SidebarNav() {
  const pathname = usePathname();
  const [openSubMenus, setOpenSubMenus] = useState<Record<string, boolean>>({});
  const { isSuperAdmin } = useAuth();
  const { isFeatureEnabled } = useFeatureFlag();
  const [filteredNavItems, setFilteredNavItems] = useState<NavItem[]>([]);

  useEffect(() => {
    const filterItems = async () => {
      if (isSuperAdmin) {
        setFilteredNavItems(superAdminNavItems);
        return;
      }
      const enabledItems: NavItem[] = [];
      for (const item of allNavItems) {
        if (!item.featureId || await isFeatureEnabled(item.featureId)) {
          enabledItems.push(item);
        }
      }
      setFilteredNavItems(enabledItems);
    };
    filterItems();
  }, [isSuperAdmin, isFeatureEnabled]);

  const toggleSubMenu = (href: string) => {
    setOpenSubMenus(prev => ({ ...prev, [href]: !prev[href] }));
  };

   useEffect(() => {
        const initialOpenState: Record<string, boolean> = {};
        filteredNavItems.forEach(item => {
            if (item.subItems && item.subItems.some(sub => pathname === sub.href || (sub.href !== '/' && pathname.startsWith(sub.href)))) {
                initialOpenState[item.href] = true;
            } else {
                 initialOpenState[item.href] = openSubMenus[item.href] || false;
            }
        });
        setOpenSubMenus(initialOpenState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pathname, filteredNavItems]); 

  return (
    <SidebarMenu className="p-2">
      {filteredNavItems.map((item) => {
        const isParentActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href) && !item.subItems?.some(sub => pathname.startsWith(sub.href)));
        const isSubMenuOpen = openSubMenus[item.href] || false;

        if (item.subItems) {
          const isAnySubItemActive = item.subItems.some(sub => pathname === sub.href || (sub.href !== item.href && pathname.startsWith(sub.href) && sub.href.length > item.href.length));
          return (
            <SidebarMenuItem key={item.label}>
              <SidebarMenuButton
                 isActive={isAnySubItemActive || (isParentActive && item.href === pathname)} 
                 tooltip={{ children: item.tooltip, className: "capitalize" }}
                 onClick={() => toggleSubMenu(item.href)}
                 aria-expanded={isSubMenuOpen}
                 className={cn(
                   "justify-between",
                  (isAnySubItemActive || (isParentActive && item.href === pathname)) && "bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent/90"
                 )}
              >
                <div className="flex items-center gap-2">
                    <item.icon className="h-5 w-5" />
                    <span>{item.label}</span>
                </div>
                 <ChevronDown className={cn("h-4 w-4 transform transition-transform duration-200", isSubMenuOpen ? "rotate-180" : "")} />
              </SidebarMenuButton>
              {isSubMenuOpen && (
                 <SidebarMenuSub>
                    {item.subItems.map((subItem) => {
                        const isSubItemActive = pathname === subItem.href || (subItem.href !== item.href && pathname.startsWith(subItem.href) && subItem.href.length > item.href.length);
                        return (
                            <SidebarMenuSubItem key={subItem.href}>
                                <Link href={subItem.href} passHref legacyBehavior>
                                    <SidebarMenuSubButton
                                        asChild
                                        isActive={isSubItemActive}
                                        className={cn(
                                            isSubItemActive && "bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent/90"
                                        )}
                                    >
                                        <a>
                                            <subItem.icon className="h-4 w-4 mr-1" />
                                            <span>{subItem.label}</span>
                                        </a>
                                    </SidebarMenuSubButton>
                                </Link>
                            </SidebarMenuSubItem>
                        );
                    })}
                 </SidebarMenuSub>
              )}
            </SidebarMenuItem>
          );
        } else {
          return (
            <SidebarMenuItem key={item.label}>
              <Link href={item.disabled ? "#" : item.href} passHref legacyBehavior>
                <SidebarMenuButton
                  asChild
                  isActive={isParentActive && !item.disabled}
                  tooltip={{ children: item.tooltip, className: "capitalize" }}
                  className={cn(
                    "justify-start",
                    (isParentActive && !item.disabled) && "bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent/90",
                    item.disabled && "opacity-50 cursor-not-allowed hover:bg-transparent hover:text-sidebar-foreground"
                  )}
                  disabled={item.disabled}
                  onClick={item.disabled ? (e) => e.preventDefault() : undefined}
                >
                  <a>
                    <item.icon className="h-5 w-5" />
                    <span>{item.label}</span>
                  </a>
                </SidebarMenuButton>
              </Link>
            </SidebarMenuItem>
          );
        }
      })}
    </SidebarMenu>
  );
}
