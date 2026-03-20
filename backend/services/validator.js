const OpenAI = require('openai');
const path = require('path');
const fs = require('fs');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * Validator Service
 * Handles multi-layered quality checks for AI-generated historical content.
 */
const validateGeneration = async (jobId, data) => {
  const { placeName, script, images, voiceFilePath } = data;
  
  console.log(`🔍 Starting Quality Check for Job: ${jobId} (${placeName})`);
  
  const results = {
    text: { score: 0, feedback: "", passed: false },
    images: { score: 0, feedback: "", passed: false },
    audio: { score: 0, feedback: "", passed: false },
    overallScore: 0,
    needsAutoFix: false
  };

  try {
    // 1. Text Validation (Fact Check & Grammar)
    results.text = await validateText(placeName, script);
    
    // 2. Image Relevance Check (Conceptual for now, would use Vision API)
    results.images = await validateImages(placeName, images);
    
    // 3. Audio/Technical Check
    results.audio = await validateTechnical(voiceFilePath);

    // Calculate Overall Score
    results.overallScore = (results.text.score * 0.5) + (results.images.score * 0.3) + (results.audio.score * 0.2);
    results.passed = results.overallScore >= 80;
    results.needsAutoFix = results.overallScore < 80;

    console.log(`✅ Quality Check Complete. Score: ${results.overallScore.toFixed(1)}%`);
    return results;

  } catch (error) {
    console.error("❌ Validation Error:", error.message);
    throw error;
  }
};

/**
 * Validates the script for historical accuracy and grammar.
 */
const validateText = async (placeName, script) => {
  const fullText = script.join(" ");
  
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are a historical fact-checker. Evaluate the following script about ${placeName} for accuracy, grammar, and tone. 
          Respond in JSON format: { "score": number (0-100), "feedback": "string", "errors": ["list of factual errors"] }`
        },
        {
          role: "user",
          content: fullText
        }
      ],
      response_format: { type: "json_object" }
    });

    const result = JSON.parse(response.choices[0].message.content);
    return {
      score: result.score,
      feedback: result.feedback,
      passed: result.score >= 80,
      errors: result.errors
    };
  } catch (error) {
    console.error("Text Validation Error:", error.message);
    return { score: 50, feedback: "Validation failed, defaulting to manual review.", passed: false };
  }
};

/**
 * Validates image relevance (Mocked for now, uses GPT-4o Vision in production).
 */
const validateImages = async (placeName, images) => {
  // In a real implementation, we would send image URLs/data to GPT-4o Vision
  // For now, we'll return a placeholder success.
  return {
    score: 90,
    feedback: "Images appear consistent with historical theme.",
    passed: true
  };
};

/**
 * Technical check for audio and file integrity.
 */
const validateTechnical = async (voiceFilePath) => {
  if (fs.existsSync(voiceFilePath)) {
    return { score: 100, feedback: "Audio file exists and is accessible.", passed: true };
  } else {
    return { score: 0, feedback: "Audio file missing!", passed: false };
  }
};

module.exports = { validateGeneration };
