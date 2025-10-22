import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';

// This configuration uses the API key from environment variables
export const ai = genkit({
  plugins: [
    googleAI({
      apiKey: process.env.GOOGLE_GENAI_API_KEY || process.env.GEMINI_API_KEY,
    }),
  ],
});

// Export model references for consistent usage
export const geminiModel = 'googleai/gemini-2.0-flash';
