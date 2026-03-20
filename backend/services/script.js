const { OpenAI } = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * Generate Historical Script using AI
 * @param {string} historyText - Verified facts
 * @param {string} placeName - Location name
 * @param {object} options - { mode: 'student/tourist/child', language: 'en/si/ta' }
 */
const generateScript = async (historyText, placeName, options = {}) => {
  const mode = options.mode || 'tourist';
  const language = options.language || 'en';

  const modeInstructions = {
    'tourist': 'Engaging, highlights, and fun facts for general public.',
    'student': 'Academic, detailed, including archeological terms and precise dates.',
    'child': 'Adventure-style storytelling, simple words, and magical tone.'
  };

  const prompt = `
  You are a professional historical tour guide. 
  Task: Create a factual video script for ${placeName} in ${language}.
  Target Audience: ${mode} (${modeInstructions[mode]})
  
  Constraint: 
  - Strictly use ONLY the following historical data: "${historyText}".
  - Language: The output MUST be in ${language === 'si' ? 'Sinhala' : language === 'ta' ? 'Tamil' : 'English'}.
  - Divide into exactly 3-5 short sentences.
  - Output should be a JSON array of sentences.
  
  Example Output Format:
  {
    "sentences": ["Sentence 1", "Sentence 2", "Sentence 3"]
  }`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" }
    });

    const parsedResponse = JSON.parse(response.choices[0].message.content);
    return parsedResponse.sentences;
  } catch (error) {
    console.error("OpenAI Script Gen Error:", error.message);
    return [historyText.substring(0, 100)]; // Simple fallback
  }
};

module.exports = { generateScript };
