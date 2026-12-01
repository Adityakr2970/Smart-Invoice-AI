
import 'dotenv/config';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

async function testOpenAI() {
  try {
    const response = await openai.responses.create({
      model: process.env.OPENAI_MODEL || 'gpt-5.5',
      input: 'Reply with exactly: OpenAI connection successful!'
    });

    console.log(response.output_text);

  } catch (error) {
    console.error('OpenAI Error:', error.message);
  }
}

testOpenAI();
