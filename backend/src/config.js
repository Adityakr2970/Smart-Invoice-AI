
import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT || 5000),
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  model: process.env.OPENAI_MODEL || 'gpt-5.5',
  stepDelay: Number(process.env.STEP_DELAY_MS || 700),
  frontendUrl:
    process.env.FRONTEND_URL || 'http://localhost:5173',

  nodeEnv: process.env.NODE_ENV || 'development',
};
