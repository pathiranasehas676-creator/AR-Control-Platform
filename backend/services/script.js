const { OpenAI } = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// AI Script Generation with Fact-checking Prompting
const generateScript = async (historyText, placeName) => {
  const prompt = `
  You are a professional historical tour guide. 
  Task: Create a factual and engaging video script for a 30-45 second tourism video about ${placeName}.
  Constraint: 
  - Strictly use ONLY the following historical data: "${historyText}".
  - DO NOT invent facts (No fake data!).
  - Divide the script into exactly 3-5 short sentences.
  - Each sentence should describe one visual era or key fact.
  - Output should be a JSON array of sentences.
  
  Example Output Format:
  {
    "sentences": [
        "Sigiriya, an ancient rock fortress in Sri Lanka, was built by King Kashyapa in the 5th century.",
        "Known as Lion's Rock, it served as both a royal palace and a Buddhist monastery.",
        "The site is world-famous for its colorful frescoes and the massive lion-shaped gateway."
    ]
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
    // Fallback: simple text splitting if AI fails
    return historyText.match(/[^.!?]+[.!?]+/g).slice(0, 3);
  }
};

module.exports = { generateScript };
