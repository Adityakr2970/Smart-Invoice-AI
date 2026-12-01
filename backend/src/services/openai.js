import OpenAI from 'openai';
import { config } from '../config.js';

if (!config.openaiApiKey) {
  console.warn('Warning: OPENAI_API_KEY is not configured.');
}

const openai = new OpenAI({
  apiKey: config.openaiApiKey || 'missing-api-key',
});

export default openai;
