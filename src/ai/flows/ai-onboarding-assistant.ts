
'use server';
/**
 * @fileOverview An AI agent for generating a personalized business strategy plan.
 *
 * - aiOnboardingAssistant - A function that handles the strategy generation process.
 * - AiOnboardingAssistantInput - The input type for the function.
 * - AiOnboardingAssistantOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const AiOnboardingAssistantInputSchema = z.object({
  businessType: z.string().describe("The user's type of business (e.g., 'B2B SaaS for project management', 'Local Bakery', 'E-commerce store')."),
  businessGoals: z.string().describe("The user's primary business goals (e.g., 'Increase sales by 20%', 'Automate marketing process')."),
  platforms: z.array(z.string()).describe("A list of platforms the user uses or plans to use (e.g., ['HubSpot', 'Brevo', 'Twilio'])."),
});
export type AiOnboardingAssistantInput = z.infer<typeof AiOnboardingAssistantInputSchema>;

const AiOnboardingAssistantOutputSchema = z.object({
  suggestedBusinessWorkflow: z.string().describe("A step-by-step business workflow strategy, tailored to the user's business type and goals, explaining how to use OmniFlow and connected platforms. This should be formatted clearly, using Markdown-like structures for readability like headings and bullet points, and explicitly guide the user on which OmniFlow pages to navigate to."),
  crmPipelineSetupInstructions: z.string().describe("Step-by-step instructions for setting up the CRM pipeline, tailored to the chosen platform, referenced within the main workflow."),
  emailCampaignSetupInstructions: z.string().describe("Step-by-step instructions for setting up the email campaign, tailored to the chosen platform, referenced within the main workflow."),
  smsWhatsappMarketingSetupInstructions: z.string().describe("Step-by-step instructions for setting up SMS or WhatsApp marketing, tailored to the chosen platform, referenced within the main workflow."),
  platformSpecificTips: z.string().describe("Concise summary of key credentials or setup points for each selected platform, to be presented as a quick reference."),
  automationToolGuidance: z.string().optional().describe("Guidance on using backend automation tools like n8n, Zapier, or Make.com, with conceptual examples of how OmniFlow can trigger or be part of such workflows."),
  advancedWhatsappTips: z.string().optional().describe("Information on advanced WhatsApp automation and chatbot platform integration if user goals indicate this need."),
});
export type AiOnboardingAssistantOutput = z.infer<typeof AiOnboardingAssistantOutputSchema>;

export async function aiOnboardingAssistant(input: AiOnboardingAssistantInput): Promise<AiOnboardingAssistantOutput> {
  return aiOnboardingAssistantFlow(input);
}

// Define Tools for the AI to use
const crmSetupTool = ai.defineTool(
  {
    name: 'crmPipelineSetupInstructionsTool',
    description: 'Generates setup instructions for the HubSpot CRM platform.',
    inputSchema: z.object({ platform: z.literal("HubSpot").describe("The CRM platform name, must be 'HubSpot'.") }),
    outputSchema: z.string(),
  },
  async ({ platform }) => {
    // In a real app, this could be a more complex knowledge base lookup.
    return `
      ## ${platform} Setup Instructions
      1.  **Create a Free Account:** Go to [HubSpot's website](https://www.hubspot.com/products/crm/free-crm) and sign up.
      2.  **Find Your API Key:** In HubSpot, go to Settings (gear icon) > Integrations > Private Apps. Create a new Private App.
      3.  **Set Scopes:** Give the app access to 'crm.objects.contacts.read' and 'crm.objects.contacts.write'.
      4.  **Copy API Key:** Copy the generated Private App Access Token.
      5.  **Enter in OmniFlow:** Go to OmniFlow's 'Settings > API Keys' tab, find HubSpot, and paste the token.
    `;
  }
);

const emailSetupTool = ai.defineTool(
  {
    name: 'emailCampaignSetupInstructionsTool',
    description: 'Generates setup instructions for the Brevo email marketing platform.',
    inputSchema: z.object({ platform: z.literal("Brevo").describe("The email platform name, must be 'Brevo'.") }),
    outputSchema: z.string(),
  },
  async ({ platform }) => {
    return `
      ## ${platform} Setup Instructions
      1.  **Create a Free Account:** Sign up on the [${platform} website](https://www.brevo.com/).
      2.  **Get API Key:** In Brevo, go to your profile menu > SMTP & API.
      3.  **Create a v3 API Key:** Generate a new API key.
      4.  **Enter in OmniFlow:** Go to OmniFlow's 'Settings > API Keys' tab, find Brevo, and paste the key.
      5.  **Validate Sender:** In Brevo, go to Settings > Senders & IP and validate the email address you will send from. This is crucial for email delivery.
    `;
  }
);

const smsSetupTool = ai.defineTool(
  {
    name: 'smsWhatsappMarketingSetupInstructionsTool',
    description: 'Generates setup instructions for SMS/WhatsApp platforms like Twilio and WhatsApp.',
    inputSchema: z.object({ platform: z.enum(["Twilio", "WhatsApp"]).describe("The messaging platform name, must be either 'Twilio' or 'WhatsApp'.") }),
    outputSchema: z.string(),
  },
  async ({ platform }) => {
    if (platform.toLowerCase() === 'twilio') {
        return `
        ## Twilio (for SMS) Setup Instructions
        1.  **Create an Account:** Sign up on the [Twilio website](https://www.twilio.com/try-twilio).
        2.  **Get a Phone Number:** Purchase a Twilio phone number with SMS capabilities.
        3.  **Find Credentials:** On your Twilio Console Dashboard, find your 'Account SID' and 'Auth Token'.
        4.  **Enter in OmniFlow:** Go to OmniFlow's 'Settings > API Keys' tab, find Twilio, and paste the Account SID, Auth Token, and your Twilio phone number.
        5.  **For AI functions to work, you must also add these credentials to the .env file on the server and restart it.**
      `;
    }
     if (platform.toLowerCase() === 'whatsapp') {
        return `
        ## WhatsApp Setup Instructions
        OmniFlow's built-in WhatsApp marketing uses 'wa.me' links for manual sending. No API key is needed for this basic functionality. You can manage contact lists directly within OmniFlow under the 'WhatsApp Marketing' page.
      `;
    }
    return `No specific setup instructions for ${platform} in this demo.`
  }
);


const prompt = ai.definePrompt({
    name: 'aiOnboardingAssistantPrompt',
    input: { schema: AiOnboardingAssistantInputSchema },
    output: { schema: AiOnboardingAssistantOutputSchema },
    model: 'googleai/gemini-2.0-flash',
    tools: [crmSetupTool, emailSetupTool, smsSetupTool],
    prompt: `
        You are an expert business automation consultant. Your task is to create a comprehensive, actionable 30-60-90 day plan for a user based on their business details. The plan should be easy to follow and directly reference features within the "OmniFlow" application.

        **User's Business Details:**
        *   **Business Type:** {{{businessType}}}
        *   **Primary Goals:** {{{businessGoals}}}
        *   **Platforms they use:** {{{json platforms}}}

        **Your Task:**
        1.  **Generate the main 'suggestedBusinessWorkflow':**
            *   Create a detailed, step-by-step 30-60-90 day plan.
            *   For each step, explain WHAT to do, WHY it's important for their specific business type and goals, and HOW OmniFlow helps achieve it.
            *   When explaining HOW, you **MUST** explicitly mention the exact page name or navigation path within OmniFlow (e.g., "go to the 'Leads (CRM) > Local Leads' page", "use the AI tools on the 'Social Media AI' page").
            *   Format the workflow using Markdown-like syntax: use '##' for main phases (e.g., '## Phase 1: Foundation (Days 1-30)') and '*' for bullet points.
            *   When a setup step is required for a platform (like HubSpot, Brevo, or Twilio), you MUST state that the user should refer to the specific setup instructions section (e.g., "see the 'HubSpot Setup Instructions' section below").

        2.  **Generate Setup Instructions using Tools:**
            *   For each platform listed in the user's input, you **MUST** call the corresponding tool and pass the correct 'platform' parameter.
            *   If 'HubSpot' is in the platforms list, you **must call the tool like this: \`crmPipelineSetupInstructionsTool({ platform: 'HubSpot' })\`**.
            *   If 'Brevo' is in the platforms list, you **must call the tool like this: \`emailCampaignSetupInstructionsTool({ platform: 'Brevo' })\`**.
            *   If 'Twilio' is in the platforms list, you **must call the tool like this: \`smsWhatsappMarketingSetupInstructionsTool({ platform: 'Twilio' })\`**.
            *   If 'WhatsApp' is in the platforms list, you **must call the tool like this: \`smsWhatsappMarketingSetupInstructionsTool({ platform: 'WhatsApp' })\`**.
            *   Populate the corresponding output fields ('crmPipelineSetupInstructions', 'emailCampaignSetupInstructions', 'smsWhatsappMarketingSetupInstructions') with the output from these tools. Combine SMS and WhatsApp instructions if both are requested.

        3.  **Generate Summaries and Tips:**
            *   Based on all the information, create a concise 'platformSpecificTips' summary.
            *   If the user's goals or business type suggest advanced automation is needed, provide conceptual guidance in the 'automationToolGuidance' field.
            *   If the user's goals involve direct customer communication, provide tips for advanced WhatsApp usage in the 'advancedWhatsappTips' field.

        Structure your entire response strictly according to the provided JSON schema. Ensure all required fields are present.
    `,
});

const aiOnboardingAssistantFlow = ai.defineFlow(
  {
    name: 'aiOnboardingAssistantFlow',
    inputSchema: AiOnboardingAssistantInputSchema,
    outputSchema: AiOnboardingAssistantOutputSchema,
  },
  async (input) => {
    try {
        const result = await prompt(input);
        const output = result.output;

        // Fallback checks to ensure the app doesn't crash if the AI misses a required field.
        const finalOutput: AiOnboardingAssistantOutput = {
            suggestedBusinessWorkflow: output?.suggestedBusinessWorkflow || "Error: Could not generate the business workflow. Please try again.",
            crmPipelineSetupInstructions: output?.crmPipelineSetupInstructions || "CRM setup instructions were not generated. Please try again.",
            emailCampaignSetupInstructions: output?.emailCampaignSetupInstructions || "Email setup instructions were not generated. Please try again.",
            smsWhatsappMarketingSetupInstructions: output?.smsWhatsappMarketingSetupInstructions || "SMS/WhatsApp setup instructions were not generated. Please try again.",
            platformSpecificTips: output?.platformSpecificTips || "Error: Could not generate platform-specific tips. Please try again.",
            automationToolGuidance: output?.automationToolGuidance,
            advancedWhatsappTips: output?.advancedWhatsappTips
        };
        return finalOutput;
    } catch(e: any) {
        console.error("Critical error in aiOnboardingAssistantFlow, likely a JSON parsing issue from the LLM.", e);
        // Return a structured error that the UI can still render without crashing.
         return {
            suggestedBusinessWorkflow: "## AI Generation Error\n\n*   The AI failed to generate a valid response. This can happen during periods of high demand or if the request is too complex.\n*   Please try refining your business goals or try again in a few moments.",
            crmPipelineSetupInstructions: "Could not generate CRM setup instructions due to an AI error.",
            emailCampaignSetupInstructions: "Could not generate email setup instructions due to an AI error.",
            smsWhatsappMarketingSetupInstructions: "Could not generate SMS/WhatsApp setup instructions due to an AI error.",
            platformSpecificTips: "Could not generate platform tips due to an AI error.",
            automationToolGuidance: "Could not generate automation guidance due to an AI error.",
            advancedWhatsappTips: "Could not generate advanced tips due to an AI error.",
        };
    }
  }
);
