const { OpenAI } = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * Generate Structured AR Content using the Master Prompt
 * @param {string} placeName - The location name
 * @param {string} mode - 'Tourist', 'Student', or 'Child'
 */
const generateFullARContent = async (placeName, mode = 'Tourist') => {
  const prompt = `
You are an advanced AI system designed to generate content for a real-time Augmented Reality (AR) mobile application built with Unity.
Your task is to generate structured AR content for a given location.

INPUT:
placeName: ${placeName}
mode: ${mode}

OUTPUT FORMAT (STRICT JSON):
{
  "placeName": "",
  "location": {
    "lat": 0,
    "lng": 0
  },
  "script": [
    {
      "text": "",
      "startTime": 0
    }
  ],
  "visualPrompt": "",
  "audioScript": "",
  "hologramStyle": "",
  "meta": {
    "duration": 0,
    "tone": ""
  }
}

REQUIREMENTS:
1. SCRIPT GENERATION:
   - Write 5–8 short sentences.
   - Ensure historical accuracy.
   - Adapt tone based on mode:
     - Tourist → engaging and cinematic
     - Student → educational and factual
     - Child → simple and fun
   - Each sentence must be concise and immersive.

2. TIMING:
   - Estimate natural narration timing.
   - Assign realistic startTime (in seconds) for each sentence.

3. VISUAL PROMPT (VERY IMPORTANT):
   - Generate a detailed AI image prompt describing how the place looked in the past.
   - Include: historical era, environment, architecture, people/activity, lighting, and mood.
   - This will be used by an image generation model (DALL·E).

4. AUDIO SCRIPT:
   - Combine all sentences into a smooth narration paragraph.
   - Must sound natural when converted to speech.

5. HOLOGRAM STYLE:
   - Describe a futuristic blue hologram guide character.
   - Include: gender/voice tone, personality, animation style (floating, glowing, scanning effect).

6. META:
   - Estimate total duration of narration.
   - Define tone clearly.

IMPORTANT:
- Do NOT include explanations.
- Output ONLY valid JSON.
- Ensure all fields are filled.
`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" }
    });

    const parsedResponse = JSON.parse(response.choices[0].message.content);
    return parsedResponse;
  } catch (error) {
    console.error("Master Prompt AI Gen Error:", error.message);
    throw new Error("Failed to generate AR content via Master Prompt.");
  }
};

module.exports = { generateFullARContent };
