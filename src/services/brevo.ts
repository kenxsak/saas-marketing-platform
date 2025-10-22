
'use server';

/**
 * @fileOverview Service functions for interacting with the Brevo (formerly Sendinblue) API.
 * This file handles the direct communication with the Brevo REST API.
 * It requires the BREVO_API_KEY to be passed from the actions, not read from environment variables directly.
 */

/**
 * Represents a contact in Brevo.
 */
export interface BrevoContact {
  email: string;
  attributes?: Record<string, any>; // e.g., { FIRSTNAME: 'John', LASTNAME: 'Doe' }
  listIds?: number[]; // List(s) to add the contact to
  emailBlacklisted?: boolean;
  smsBlacklisted?: boolean;
  updateEnabled?: boolean; // Set to true to update existing contact
  smtpBlacklistSender?: string[];
}

/**
 * Represents the result of adding or updating a contact in Brevo.
 */
export interface AddOrUpdateContactResult {
  id?: number; // Contact ID, present if contact is created or found
  success: boolean;
  message?: string; // General message or error
  isNewContact?: boolean; // True if a new contact was created
}

/**
 * Represents a sender for a Brevo email campaign.
 */
export interface BrevoCampaignSender {
  name: string;
  email: string;
  // id?: number; // Optional: If using a pre-configured sender ID from Brevo
}

/**
 * Represents the details for creating an email campaign in Brevo.
 */
export interface BrevoCampaignCreationPayload {
  name: string;
  subject: string;
  htmlContent: string;
  sender: BrevoCampaignSender;
  tag?: string;
  type: 'classic' | 'automation'; // Typically 'classic' for manual sends
  recipients: { listIds: number[]; };
  inlineImageActivation?: boolean;
  mirrorActive?: boolean;
  footer?: string;
  header?: string;
  // ... other campaign settings as per Brevo API
}

/**
 * Result of creating an email campaign in Brevo.
 */
export interface CreateCampaignResult {
  id?: number; // Brevo Campaign ID
  success: boolean;
  error?: string;
}

/**
 * Result of sending an email campaign in Brevo.
 */
export interface SendCampaignResult {
  success: boolean;
  error?: string;
}


/**
 * Represents the result of sending a transactional email via Brevo.
 */
export interface SendTransactionalEmailResult {
  messageId?: string;
  success: boolean;
  error?: string;
}

/**
 * Represents a campaign object as returned by the Brevo API.
 */
export interface BrevoAPICampaign {
  id: number;
  name: string;
  subject: string;
  type: 'classic' | 'automation' | string;
  status: 'draft' | 'sent' | 'queued' | 'suspended' | 'inProcess' | 'archive' | string;
  testSent: boolean;
  header: string;
  htmlContent?: string;
  createdAt: string;
  modifiedAt: string;
  listIds?: number[];
  templateId?: number;
  statistics?: {
    globalStats?: {
      sent: number;
      delivered: number;
      opened: number;
      clicked: number;
      unsubscribed: number;
      softBounces: number;
      hardBounces: number;
    };
  };
  sender?: {
    name: string;
    email: string;
    id?: number;
  };
}

export interface GetCampaignsResult {
    campaigns?: BrevoAPICampaign[];
    count?: number; // Total number of campaigns matching the query (not just in the current page)
    success: boolean;
    error?: string;
}

/**
 * Represents a contact list from Brevo.
 */
export interface BrevoContactList {
    id: number;
    name: string;
    totalSubscribers: number;
    folderId: number;
    createdAt: string;
}

/**
 * Result of fetching lists from Brevo.
 */
export interface GetListsResult {
    lists?: BrevoContactList[];
    count?: number;
    success: boolean;
    error?: string;
}

/**
 * Represents a contact as returned from a list in Brevo.
 */
export interface BrevoContactInList {
    id: number;
    email: string;
    emailBlacklisted: boolean;
    smsBlacklisted: boolean;
    createdAt: string;
    modifiedAt: string;
    listIds: number[];
    listUnsubscribed?: number[];
    attributes: {
        [key: string]: any; // Allow any string key
        FIRSTNAME?: string;
        LASTNAME?: string;
    };
}

/**
 * Result of fetching contacts from a list in Brevo.
 */
export interface GetContactsInListResult {
    contacts?: BrevoContactInList[];
    count?: number;
    success: boolean;
    error?: string;
}


const OMNIFLOW_BREVO_DEFAULT_LIST_ID = parseInt(process.env.OMNIFLOW_BREVO_DEFAULT_LIST_ID || "2");

export async function addOrUpdateBrevoContact(apiKey: string, contactDetails: BrevoContact): Promise<AddOrUpdateContactResult> {
  if (!apiKey) {
    return { success: false, message: 'Brevo API Key not provided.' };
  }

  const brevoApiUrl = 'https://api.brevo.com/v3/contacts';
  const payload: BrevoContact = {
    ...contactDetails,
    updateEnabled: true,
    listIds: contactDetails.listIds && contactDetails.listIds.length > 0 ? contactDetails.listIds : [OMNIFLOW_BREVO_DEFAULT_LIST_ID],
  };

  try {
    const response = await fetch(brevoApiUrl, {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (response.status === 201) {
      const data = await response.json();
      return { success: true, id: data.id, isNewContact: true, message: 'Contact created in Brevo.' };
    } else if (response.status === 204) {
      return { success: true, isNewContact: false, message: 'Contact updated in Brevo.' };
    } else if (response.ok) {
        const data = await response.json();
        return { success: true, isNewContact: false, message: 'Contact updated in Brevo (details might be in response).' };
    }
     else {
      const errorData = await response.json();
      console.error('Brevo API Error (addOrUpdateContact):', errorData);
      return { success: false, message: errorData.message || `Failed to sync contact with Brevo (Status: ${response.status})` };
    }
  } catch (error: any) {
    console.error('Error syncing contact with Brevo:', error);
    return { success: false, message: error.message || 'Network error or other issue syncing contact.' };
  }
}

export async function sendTransactionalEmail(
  apiKey: string,
  senderEmail: string,
  senderName: string,
  recipientEmail: string,
  recipientName: string,
  subject: string,
  htmlContent: string
): Promise<SendTransactionalEmailResult> {
  if (!apiKey) {
    return { success: false, error: 'Brevo API Key not provided.' };
  }

  const brevoApiUrl = 'https://api.brevo.com/v3/smtp/email';
  const payload = {
    sender: { email: senderEmail, name: senderName },
    to: [{ email: recipientEmail, name: recipientName }],
    subject: subject,
    htmlContent: htmlContent,
  };

  try {
    const response = await fetch(brevoApiUrl, {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Brevo API Error (sendTransactionalEmail):', errorData);
      return { success: false, error: errorData.message || 'Failed to send email via Brevo.' };
    }

    const data = await response.json();
    return { messageId: data.messageId || (data.messageIds && data.messageIds[0]) , success: true };
  } catch (error: any) {
    console.error('Error sending email via Brevo:', error);
    return { success: false, error: error.message || 'Network error or other issue sending email.' };
  }
}

export async function createBrevoEmailCampaign(apiKey: string, campaignDetails: BrevoCampaignCreationPayload): Promise<CreateCampaignResult> {
  if (!apiKey) {
    return { success: false, error: 'Brevo API Key not provided.' };
  }

  const brevoApiUrl = 'https://api.brevo.com/v3/emailCampaigns';

  try {
    const response = await fetch(brevoApiUrl, {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(campaignDetails),
    });

    const responseData = await response.json();
    if (!response.ok) {
      console.error('Brevo API Error (createEmailCampaign):', responseData);
      return { success: false, error: responseData.message || `Failed to create campaign in Brevo (Status: ${response.status})` };
    }

    return { success: true, id: responseData.id };
  } catch (error: any) {
    console.error('Error creating Brevo campaign:', error);
    return { success: false, error: error.message || 'Network error or other issue creating campaign.' };
  }
}

export async function sendBrevoEmailCampaignNow(apiKey: string, brevoCampaignId: number): Promise<SendCampaignResult> {
  if (!apiKey) {
    return { success: false, error: 'Brevo API Key not provided.' };
  }

  const brevoApiUrl = `https://api.brevo.com/v3/emailCampaigns/${brevoCampaignId}/sendNow`;

  try {
    const response = await fetch(brevoApiUrl, {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Accept': 'application/json',
      }
    });

    if (!response.ok) {
        if (response.status === 204) { // 204 No Content is a success for sendNow
             return { success: true };
        }
      const errorData = await response.json().catch(() => ({ message: `Request failed with status ${response.status}` }));
      console.error('Brevo API Error (sendEmailCampaignNow):', errorData);
      return { success: false, error: errorData.message || `Failed to send campaign (Status: ${response.status})` };
    }

    return { success: true };
  } catch (error: any) {
    console.error('Error sending Brevo campaign:', error);
    return { success: false, error: error.message || 'Network error or other issue sending campaign.' };
  }
}

export async function getBrevoEmailCampaigns(
    apiKey: string,
    limit: number = 10,
    offset: number = 0,
    sort: 'desc' | 'asc' = 'desc',
    status?: BrevoAPICampaign['status']
): Promise<GetCampaignsResult> {
    if (!apiKey) {
        return { success: false, error: 'Brevo API Key not provided.' };
    }

    let brevoApiUrl = `https://api.brevo.com/v3/emailCampaigns?limit=${limit}&offset=${offset}&sort=${sort}`;
    if (status) {
        brevoApiUrl += `&status=${status}`;
    }

    try {
        const response = await fetch(brevoApiUrl, {
            method: 'GET',
            headers: {
                'api-key': apiKey,
                'Accept': 'application/json',
            },
        });

        const responseData = await response.json();
        if (!response.ok) {
            console.error('Brevo API Error (getBrevoEmailCampaigns):', responseData);
            return { success: false, error: responseData.message || `Failed to fetch campaigns from Brevo (Status: ${response.status})` };
        }

        return { success: true, campaigns: responseData.campaigns, count: responseData.count };
    } catch (error: any) {
        console.error('Error fetching Brevo campaigns:', error);
        return { success: false, error: error.message || 'Network error or other issue fetching campaigns.' };
    }
}

export async function getBrevoLists(
    apiKey: string,
    limit: number = 50, // Fetch more lists by default
    offset: number = 0
): Promise<GetListsResult> {
    if (!apiKey) {
        return { success: false, error: 'Brevo API Key not provided.' };
    }
    const url = `https://api.brevo.com/v3/contacts/lists?limit=${limit}&offset=${offset}&sort=desc`;
    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: { 'api-key': apiKey, 'Accept': 'application/json' },
        });
        const data = await response.json();
        if (!response.ok) {
            console.error('Brevo API Error (getBrevoLists):', data);
            return { success: false, error: data.message || `Failed to fetch lists (Status: ${response.status})` };
        }
        return { success: true, lists: data.lists, count: data.count };
    } catch (error: any) {
        console.error('Error fetching Brevo lists:', error);
        return { success: false, error: error.message || 'Network error fetching lists.' };
    }
}

export async function getContactsFromBrevoList(
    apiKey: string,
    listId: number,
    limit: number = 50,
    offset: number = 0
): Promise<GetContactsInListResult> {
    if (!apiKey) {
        return { success: false, error: 'Brevo API Key not provided.' };
    }
    const url = `https://api.brevo.com/v3/contacts/lists/${listId}/contacts?limit=${limit}&offset=${offset}&sort=desc`;
    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: { 'api-key': apiKey, 'Accept': 'application/json' },
        });
        const data = await response.json();
        if (!response.ok) {
            console.error('Brevo API Error (getContactsFromBrevoList):', data);
            return { success: false, error: data.message || `Failed to fetch contacts from list (Status: ${response.status})` };
        }
        return { success: true, contacts: data.contacts, count: data.count };
    } catch (error: any) {
        console.error(`Error fetching contacts from Brevo list ${listId}:`, error);
        return { success: false, error: error.message || 'Network error fetching contacts.' };
    }
}
