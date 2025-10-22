
"use client";

import type { Plan, Company, AppUser, UserInvitation, Feature, TrialSettings, AttendanceRecord, Role, UserType } from '@/types/saas';
import { addDays, addYears } from 'date-fns';
import { db } from './firebase';
import { collection, doc, getDoc, getDocs, setDoc, addDoc, writeBatch, query, where, deleteDoc, updateDoc, serverTimestamp, limit, orderBy } from 'firebase/firestore';
import type { StoredApiKeys } from '@/types/integrations';

// --- Default Data (for seeding) ---
export const initialFeatures: Feature[] = [
    { id: 'feat_core_crm', name: 'Core CRM', description: 'Access to Leads, Task Management, and Team Management features.', active: true },
    { id: 'feat_ai_content_gen', name: 'Content Factory', description: 'Access to the unified Content Factory, including AI generators and the Content Hub for blogs and pages.', active: true },
    { id: 'feat_ai_ads_manager', name: 'AI Ads Manager', description: 'Access to AI tools for planning and generating ad creatives.', active: true },
    { id: 'feat_email_marketing', name: 'Email Marketing', description: 'Enables Email Marketing features, including Brevo integration.', active: true },
    { id: 'feat_sms_whatsapp', name: 'SMS & WhatsApp Marketing', description: 'Enables SMS (Twilio) and WhatsApp marketing features.', active: true },
    { id: 'feat_ai_onboarding', name: 'AI Onboarding Assistant', description: 'Access to the AI-powered business strategy assistant.', active: true },
    { id: 'feat_ai_voice', name: 'AI Voice & Text-to-Speech', description: 'Generate voice content and convert text to speech for marketing and content.', active: true },
];

/**
 * COMPETITIVE & PROFITABLE 4-TIER PRICING STRATEGY
 * Designed for maximum conversion and day-1 profitability
 * All prices in USD - automatically converted to user's local currency
 * 
 * Strategy Overview:
 * - FREE: Gateway to hook users, limited to prevent abuse
 * - STARTER ($29): Sweet spot for solopreneurs (bridges $0→$99 gap)
 * - PRO ($99): Main revenue driver with all features (FEATURED)
 * - ENTERPRISE ($249): Premium tier for large organizations
 * 
 * Competitive Positioning:
 * - vs GoHighLevel ($97-297): More affordable with better AI features
 * - vs HubSpot ($50-3200): Better value, more features at lower price
 * - vs ActiveCampaign ($29-259): Superior AI capabilities
 */
const initialSaasPlans: Plan[] = [
  {
    id: 'plan_free',
    name: 'Free',
    description: 'Perfect for individuals exploring AI-powered marketing.',
    priceMonthlyUSD: 0,
    yearlyDiscountPercentage: 0,
    featureIds: ['feat_core_crm', 'feat_ai_content_gen'],
    maxUsers: 1,
    aiCreditsPerMonth: 150,
    maxImagesPerMonth: 3,
    allowOverage: false,
  },
  {
    id: 'plan_starter',
    name: 'Starter',
    description: 'For solopreneurs and small businesses getting started.',
    priceMonthlyUSD: 29,
    yearlyDiscountPercentage: 15,
    featureIds: ['feat_core_crm', 'feat_email_marketing', 'feat_ai_content_gen'],
    maxUsers: 3,
    aiCreditsPerMonth: 2000,
    maxImagesPerMonth: 50,
    allowOverage: true,
    overagePricePerCredit: 0.006,
  },
  {
    id: 'plan_pro',
    name: 'Pro',
    description: 'For growing businesses that need powerful automation and AI.',
    priceMonthlyUSD: 99,
    isFeatured: true,
    yearlyDiscountPercentage: 20,
    featureIds: ['feat_core_crm', 'feat_email_marketing', 'feat_sms_whatsapp', 'feat_ai_onboarding', 'feat_ai_content_gen', 'feat_ai_ads_manager'],
    maxUsers: 10,
    aiCreditsPerMonth: 12000,
    maxImagesPerMonth: 300,
    allowOverage: true,
    overagePricePerCredit: 0.005,
  },
  {
    id: 'plan_enterprise',
    name: 'Enterprise',
    description: 'For large organizations needing advanced features and support.',
    priceMonthlyUSD: 249,
    yearlyDiscountPercentage: 25,
    featureIds: ['feat_core_crm', 'feat_email_marketing', 'feat_sms_whatsapp', 'feat_ai_onboarding', 'feat_ai_content_gen', 'feat_ai_ads_manager'],
    maxUsers: 50,
    aiCreditsPerMonth: 60000,
    maxImagesPerMonth: 1500,
    allowOverage: true,
    overagePricePerCredit: 0.004,
  }
];

const initialTrialSettings: TrialSettings = {
    trialPlanId: 'plan_pro',
    trialDurationDays: 14,
};

// --- Firestore Collection References ---
const plansCol = () => collection(db!, 'plans');
const featuresCol = () => collection(db!, 'features');
const companiesCol = () => collection(db!, 'companies');
const usersCol = () => collection(db!, 'users');
const invitationsCol = () => collection(db!, 'invitations');
const attendanceCol = () => collection(db!, 'attendance');
const trialSettingsDoc = () => doc(db!, 'settings', 'trial');

// --- Plan Management Functions ---
export async function getStoredPlans(): Promise<Plan[]> {
  if (!db) return [];
  const snapshot = await getDocs(plansCol());
  if (snapshot.empty) {
      // Seed plans if they don't exist (for superadmin setup)
      const batch = writeBatch(db);
      initialSaasPlans.forEach(plan => {
          const docRef = doc(db!, "plans", plan.id);
          batch.set(docRef, plan);
      });
      await batch.commit();
      return initialSaasPlans;
  }
  
  const existingPlans = snapshot.docs.map(doc => ({...doc.data(), id: doc.id} as Plan));
  
  // AUTO-MIGRATION: Check if plans need updating by comparing AI credits
  // If Free plan has wrong credits (500 instead of 150), auto-update all plans
  const freePlan = existingPlans.find(p => p.id === 'plan_free');
  const needsUpdate = freePlan && freePlan.aiCreditsPerMonth !== 150;
  
  if (needsUpdate) {
    console.log('🔄 Auto-migrating plans to new pricing structure...');
    const batch = writeBatch(db);
    initialSaasPlans.forEach(plan => {
        const docRef = doc(db!, "plans", plan.id);
        batch.set(docRef, plan); // Overwrite with new values
    });
    await batch.commit();
    console.log('✅ Plans migrated successfully!');
    return initialSaasPlans;
  }
  
  return existingPlans;
}

export async function updateStoredPlan(plan: Plan): Promise<void> {
    if (!db) return;
    const planRef = doc(db, "plans", plan.id);
    await setDoc(planRef, plan, { merge: true });
}

export async function addStoredPlan(plan: Plan): Promise<void> {
    if (!db) return;
    const docRef = doc(plansCol(), plan.id); // Use the provided ID to set the document
    await setDoc(docRef, plan);
}

export async function deleteStoredPlan(planId: string): Promise<void> {
    if (!db) return;
    await deleteDoc(doc(db, 'plans', planId));
}

/**
 * Sync all plans from code to database
 * This updates all existing plans with the latest values from initialSaasPlans
 */
export async function syncPlansFromCode(): Promise<{ success: boolean; message: string }> {
    if (!db) return { success: false, message: "Database not connected" };
    
    try {
        const batch = writeBatch(db);
        initialSaasPlans.forEach(plan => {
            const docRef = doc(db!, "plans", plan.id);
            batch.set(docRef, plan); // Overwrite with code values
        });
        await batch.commit();
        return { success: true, message: `Successfully synced ${initialSaasPlans.length} plans from code to database` };
    } catch (error) {
        console.error("Error syncing plans:", error);
        return { success: false, message: "Failed to sync plans. Check console for details." };
    }
}


// --- Feature and Trial Settings (SuperAdmin) ---
export async function getStoredFeatures(): Promise<Feature[]> {
    if (!db) return initialFeatures;
    const snapshot = await getDocs(featuresCol());
     if (snapshot.empty) {
        const batch = writeBatch(db);
        initialFeatures.forEach(feature => {
            const docRef = doc(db!, "features", feature.id);
            batch.set(docRef, feature);
        });
        await batch.commit();
        return initialFeatures;
    }
    // Return the hardcoded list to ensure UI consistency and prevent old data from appearing.
    // The DB is used for persistence for custom-added features, but this list is the source of truth for defaults.
    return initialFeatures;
}

export async function addStoredFeature(feature: Omit<Feature, 'id'>): Promise<{ success: boolean; message?: string }> {
    if (!db) return { success: false, message: "Database not connected."};
    // Create a new ID from the name
    const newId = `feat_${feature.name.toLowerCase().replace(/[^a-z0-9_]/g, '').replace(/\s+/g, '_')}`;
    const featureRef = doc(db, 'features', newId);
    
    const docSnap = await getDoc(featureRef);
    if(docSnap.exists()) {
        return { success: false, message: "A feature with this name already exists (ID conflict)." };
    }
    await setDoc(featureRef, { ...feature, id: newId });
    return { success: true };
}

export async function deleteStoredFeature(featureId: string): Promise<void> {
    if (!db) return;
    // Check if it's a default feature before deleting
    const isDefault = initialFeatures.some(f => f.id === featureId);
    if (isDefault) {
        console.warn(`Attempted to delete a default feature (${featureId}). This is not allowed.`);
        return; // Or throw an error
    }
    await deleteDoc(doc(db, 'features', featureId));
}


export async function saveStoredFeatures(features: Feature[]): Promise<void> {
    if (!db) return;
    const batch = writeBatch(db);
    features.forEach(feature => {
        const docRef = doc(db!, "features", feature.id);
        batch.set(docRef, feature);
    });
    await batch.commit();
}


export async function getTrialSettings(): Promise<TrialSettings> {
    if (!db) return initialTrialSettings;
    const docSnap = await getDoc(trialSettingsDoc());
     if (!docSnap.exists()) {
        await setDoc(trialSettingsDoc(), initialTrialSettings);
        return initialTrialSettings;
    }
    return docSnap.data() as TrialSettings;
}

export async function saveTrialSettings(settings: TrialSettings): Promise<void> {
    if (!db) return;
    await setDoc(trialSettingsDoc(), settings);
}

// --- Company & User Management ---

export async function getStoredCompanies(): Promise<Company[]> {
    if (!db) return [];
    const snapshot = await getDocs(companiesCol());
    if (snapshot.empty) {
        return [];
    }
    return snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Company));
}

export async function getCompany(companyId: string): Promise<Company | null> {
    if (!db) return null;
    const docSnap = await getDoc(doc(db, "companies", companyId));
    return docSnap.exists() ? { ...docSnap.data(), id: docSnap.id } as Company : null;
}

export async function getCompanyUsers(companyId: string): Promise<AppUser[]> {
    if (!db) return [];
    const q = query(usersCol(), where("companyId", "==", companyId));
    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) return [];
    return querySnapshot.docs.map(doc => doc.data() as AppUser);
}


export async function addAppUser(firebaseUser: { uid: string, email: string | null }): Promise<{ user: AppUser, isNewCompany: boolean }> {
    if (!db) throw new Error("Database not initialized");
    const lowerEmail = firebaseUser.email?.toLowerCase();
    if (!lowerEmail) throw new Error("User email is missing.");

    const userDocRef = doc(db, "users", firebaseUser.uid);
    const userDocSnap = await getDoc(userDocRef);
    if (userDocSnap.exists()) {
        return { user: userDocSnap.data() as AppUser, isNewCompany: false };
    }
    
    const superadminEmail = (process.env.NEXT_PUBLIC_SUPERADMIN_EMAIL || '').toLowerCase();
    
    if (superadminEmail !== '' && lowerEmail === superadminEmail) {
        console.log(`Super admin signup detected for: ${lowerEmail}. Assigning superadmin role.`);
        const superadminCompanyId = 'omniflow_superadmin_company';
        const newUser: AppUser = {
            uid: firebaseUser.uid,
            email: lowerEmail,
            role: 'superadmin',
            type: 'office',
            companyId: superadminCompanyId,
            createdAt: serverTimestamp(),
        };
        const companyDocRef = doc(db, "companies", superadminCompanyId);
        const companyDoc = await getDoc(companyDocRef);
        if (!companyDoc.exists()) {
            await setDoc(companyDocRef, {
                name: 'OmniFlow Platform',
                ownerId: firebaseUser.uid,
                planId: 'plan_enterprise',
                billingCycle: 'yearly',
                planExpiresAt: addYears(new Date(), 99).toISOString(),
                status: 'active',
                createdAt: serverTimestamp(),
                apiKeys: {},
            });
        }
        await setDoc(userDocRef, newUser);
        return { user: newUser, isNewCompany: false };
    } 

    let newUser: AppUser;
    let isNewCompany = false;
    const invitationQuery = query(invitationsCol(), where("email", "==", lowerEmail), limit(1));
    const invitationSnap = await getDocs(invitationQuery);
    
    if (!invitationSnap.empty) {
        const invitation = invitationSnap.docs[0].data() as UserInvitation;
        newUser = {
            uid: firebaseUser.uid,
            email: lowerEmail,
            role: invitation.role,
            type: invitation.type,
            companyId: invitation.companyId,
            createdAt: serverTimestamp(),
        };
        await deleteDoc(doc(db, "invitations", invitationSnap.docs[0].id));
    } else {
        isNewCompany = true;
        const trialSettings = await getTrialSettings();
        const newCompanyData: Omit<Company, 'id'> = {
            name: `${lowerEmail.split('@')[0]}'s Company`,
            ownerId: firebaseUser.uid,
            planId: trialSettings.trialPlanId,
            billingCycle: 'monthly',
            createdAt: serverTimestamp(),
            planExpiresAt: addDays(new Date(), trialSettings.trialDurationDays).toISOString(),
            status: 'active',
            apiKeys: {}, // Start with empty API keys
        };
        const companyDocRef = await addDoc(companiesCol(), newCompanyData);

        newUser = {
            uid: firebaseUser.uid,
            email: lowerEmail,
            role: 'admin',
            type: 'office',
            companyId: companyDocRef.id,
            createdAt: serverTimestamp(),
        };
    }
    
    await setDoc(userDocRef, newUser);
    return { user: newUser, isNewCompany };
}


export async function getAppUser(uid: string): Promise<AppUser | null> {
    if (!db) return null;
    const userDoc = await getDoc(doc(db, 'users', uid));
    return userDoc.exists() ? ({ ...userDoc.data(), uid: userDoc.id } as AppUser) : null;
}

export async function getStoredUsers(): Promise<AppUser[]> {
    if (!db) return [];
    const snapshot = await getDocs(usersCol());
    if (snapshot.empty) return [];
    return snapshot.docs.map(doc => doc.data() as AppUser);
}


// --- Invitation Management ---
export async function createInvitation(email: string, companyId: string, inviterId: string, type: UserType, role: Role): Promise<{ success: boolean; message?: string }> {
     if (!db) return { success: false, message: "Database not connected." };
     const lowerEmail = email.toLowerCase();
     
     const userQuery = query(usersCol(), where("email", "==", lowerEmail));
     const invQuery = query(invitationsCol(), where("email", "==", lowerEmail));
     const [userSnap, invSnap] = await Promise.all([getDocs(userQuery), getDocs(invQuery)]);

     if (!userSnap.empty || !invSnap.empty) {
         return { success: false, message: "A user with this email already exists or has a pending invitation." };
     }

     const newInvitation: Omit<UserInvitation, 'id'> = {
        email: lowerEmail,
        companyId,
        role,
        type,
        invitedBy: inviterId,
        createdAt: serverTimestamp(),
     };
     const docRef = await addDoc(invitationsCol(), newInvitation);
     return { success: true, message: `Invitation created with ID: ${docRef.id}`};
}


export async function getStoredInvitations(): Promise<UserInvitation[]> {
    if (!db) return [];
    const snapshot = await getDocs(invitationsCol());
    if (snapshot.empty) return [];
    return snapshot.docs.map(doc => ({...doc.data(), id: doc.id} as UserInvitation));
}

export async function deleteInvitation(invitationId: string): Promise<void> {
    if (!db) return;
    await deleteDoc(doc(db, 'invitations', invitationId));
}

export async function updateCompanyPlan(companyId: string, newPlanId: string): Promise<void> {
    if (!db) return;
    const companyRef = doc(db, "companies", companyId);
    await updateDoc(companyRef, { planId: newPlanId });
}

export async function updateCompanyPlanExpiry(companyId: string, newExpiryDate: Date): Promise<void> {
    if (!db) return;
    const companyRef = doc(db, "companies", companyId);
    await updateDoc(companyRef, { planExpiresAt: newExpiryDate.toISOString() });
}

export async function updateCompanyStatus(companyId: string, status: 'active' | 'paused'): Promise<void> {
    if (!db) return;
    const companyRef = doc(db, "companies", companyId);
    await updateDoc(companyRef, { status: status });
}

export async function updateCompanyBillingCycle(companyId: string, billingCycle: 'monthly' | 'yearly'): Promise<void> {
    if (!db) return;
    const companyRef = doc(db, "companies", companyId);
    await updateDoc(companyRef, { billingCycle: billingCycle });
}

export async function deleteCompanyAndUsers(companyId: string): Promise<void> {
    if (!db) return;
    const batch = writeBatch(db);

    const companyRef = doc(db, "companies", companyId);
    batch.delete(companyRef);

    const usersQuery = query(usersCol(), where("companyId", "==", companyId));
    const usersSnapshot = await getDocs(usersQuery);
    usersSnapshot.forEach(userDoc => {
        batch.delete(userDoc.ref);
    });

    await batch.commit();
}


// --- SuperAdmin Data Fetching ---
export async function getAllAdminsAndCompanies(): Promise<{ admin: AppUser; company: Company }[]> {
    if (!db) return [];
    const adminQuery = query(usersCol(), where("role", "==", "admin"));
    const adminSnapshot = await getDocs(adminQuery);
    if (adminSnapshot.empty) return [];
    const admins = adminSnapshot.docs.map(doc => doc.data() as AppUser);

    if (admins.length === 0) return [];

    const companyPromises = admins.map(admin => getDoc(doc(db!, "companies", admin.companyId)));
    const companySnapshots = await Promise.all(companyPromises);

    return admins.map((admin, index) => ({
        admin,
        company: {id: companySnapshots[index].id, ...companySnapshots[index].data()} as Company,
    })).filter(data => data.company);
}

// --- Profile and API Key Update Functions ---
export async function updateUserProfile(uid: string, data: { name?: string, phone?: string }): Promise<void> {
    if (!db) return;
    const userRef = doc(db, "users", uid);
    await updateDoc(userRef, {
        ...(data.name && { name: data.name }),
        ...(data.phone && { phone: data.phone }),
    });
}

export async function updateCompanyProfile(companyId: string, data: { name?: string, website?: string, country?: string }): Promise<void> {
    if (!db) return;
    const companyRef = doc(db, "companies", companyId);
    await updateDoc(companyRef, {
        ...(data.name && { name: data.name }),
        ...(data.website && { website: data.website }),
        ...(data.country && { country: data.country }),
    });
}

export async function updateCompanyApiKeys(companyId: string, apiKeys: StoredApiKeys): Promise<void> {
    if (!db) return;
    const companyRef = doc(db, "companies", companyId);
    await updateDoc(companyRef, { apiKeys });
}


// --- Attendance Functions ---
export async function logAttendance(userId: string, status: 'in' | 'out'): Promise<void> {
    if (!db) return;
     await addDoc(attendanceCol(), {
        userId,
        status,
        timestamp: serverTimestamp(),
    });
}

export async function getAttendanceForUser(userId: string): Promise<AttendanceRecord[]> {
    if (!db) return [];
    const q = query(attendanceCol(), where('userId', '==', userId), orderBy('timestamp', 'desc'));
    const snapshot = await getDocs(q);
    if (snapshot.empty) return [];
    return snapshot.docs.map(d => d.data() as AttendanceRecord);
}

export async function getLastAttendanceRecord(userId: string): Promise<AttendanceRecord | null> {
    if (!db) return null;
    // Removed orderBy to prevent index requirement.
    const q = query(attendanceCol(), where('userId', '==', userId), limit(10));
    const snapshot = await getDocs(q);
    if (snapshot.empty) return null;

    // Manual sort after fetching
    const records = snapshot.docs.map(d => d.data() as AttendanceRecord);
    records.sort((a, b) => (b.timestamp?.toDate?.()?.getTime() || 0) - (a.timestamp?.toDate?.()?.getTime() || 0));

    return records[0] || null;
}
