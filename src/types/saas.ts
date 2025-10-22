
"use client";

import type { User as FirebaseUser } from 'firebase/auth';
import type { StoredApiKeys } from './integrations';
import type { QuotaTracking } from './quotas';

/**
 * Defines the user roles within the SaaS application.
 * - superadmin: Can manage plans and system-wide settings.
 * - admin: Can manage their company's users and billing.
 * - manager: Can oversee users within their company.
 * - user: A standard employee/member of a company.
 */
export type Role = 'superadmin' | 'admin' | 'manager' | 'user';

/**
 * Defines the type of user, e.g., for different sales roles.
 */
export type UserType = 'office' | 'field';

/**
 * Represents our enriched user object stored in our own data store
 */
export interface AppUser {
    uid: string; // From FirebaseUser
    email: string;
    role: Role;
    type: UserType; // Type of user (office/field)
    companyId: string; // ID of the company the user belongs to
    name?: string; // Optional display name
    phone?: string;
    createdAt: any; // Firestore Timestamp
}


/**
 * Represents a company or organization subscribing to the SaaS platform.
 */
export interface Company {
    id: string;
    name:string; // e.g., "Acme Corp"
    ownerId: string; // UID of the admin user who owns this company account
    planId: string;  // ID of the subscription plan, e.g., 'plan_pro'
    billingCycle: 'monthly' | 'yearly'; // The cycle the company is on
    planExpiresAt: string; // ISO String
    createdAt: any; // Firestore Timestamp
    status: 'active' | 'paused' | 'inactive';
    website?: string; // Company website URL
    country?: string; // Company's country (e.g., 'India', 'USA')
    apiKeys?: StoredApiKeys; // Securely stored API keys for the company
    quotaTracking?: QuotaTracking; // Email automation quota tracking and rate limiting
    
    // AI Usage Tracking (New)
    aiUsageThisMonth?: {
        operations: number;           // Total AI operations this month
        creditsUsed: number;         // Credits consumed
        estimatedCost: number;       // Estimated cost in USD
        lastReset: string;           // When quota was last reset
    };
    
    // Company's own Gemini API key (optional)
    geminiApiKeyId?: string;         // Reference to CompanyAIApiKey document
    useOwnGeminiApiKey?: boolean;    // If true, use company's own API key instead of platform key
}

/**
 * Represents an invitation for a new user to join a company.
 */
export interface UserInvitation {
    id: string;
    email: string;
    companyId: string;
    role: Role; 
    type: UserType; // Type of user to be invited
    invitedBy: string; // UID of the inviter
    createdAt: any; // Firestore Timestamp
}

/**
 * Represents a single feature that can be assigned to a plan.
 */
export interface Feature {
    id: string; // e.g., 'core-crm', 'ai-tools'
    name: string; // e.g., 'Core CRM Features'
    description?: string; // Optional description
    active: boolean; // Superadmin can activate/deactivate features globally
}

/**
 * Defines a subscription plan for the SaaS platform.
 * UPDATED: Automatic currency conversion system - prices stored in USD only
 * All prices are automatically converted to user's local currency based on their country
 */
export interface Plan {
    id: string; // e.g., 'plan_starter', 'plan_pro'
    name: string; // e.g., 'Starter', 'Pro'
    description: string;
    
    // Pricing (USD only - auto-converts to all currencies)
    priceMonthlyUSD: number;
    
    // Payment links (optional)
    paymentLinkMonthlyUSD?: string;
    
    // Yearly discount
    yearlyDiscountPercentage?: number; // Discount applied to the annual total (monthly * 12)
    paymentLinkYearlyUSD?: string;

    featureIds: string[]; // IDs linking to the master Feature list
    isFeatured?: boolean; // To highlight a specific plan on the pricing page
    maxUsers: number; // Maximum number of users allowed
    aiCreditsPerMonth: number; // Number of AI interactions/credits allowed per month
    
    // Operation-specific limits (NEW - for profitability control)
    // These prevent abuse and ensure profitability regardless of usage patterns
    maxImagesPerMonth?: number;     // Maximum images that can be generated per month
    maxTextPerMonth?: number;       // Maximum text generations per month (optional)
    maxTTSPerMonth?: number;        // Maximum text-to-speech operations per month (optional)
    maxVideosPerMonth?: number;     // Maximum video generations per month (when available)
    
    // Overage settings (NEW - allows selling extra credits)
    allowOverage?: boolean;         // If true, users can purchase extra credits beyond limit
    overagePricePerCredit?: number; // Price per extra credit in USD
}

/**
 * Defines the global settings for free trials.
 */
export interface TrialSettings {
    trialPlanId: string; // ID of the plan to use for trials
    trialDurationDays: number; // Duration of the trial in days
}

/**
 * Defines a user's attendance record.
 */
export interface AttendanceRecord {
    userId: string;
    status: 'in' | 'out';
    timestamp: any; // Firestore Timestamp
}
