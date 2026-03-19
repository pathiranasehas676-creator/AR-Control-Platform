// 3. Validation and Sanitization Layer
const sanitizeHistoryText = (text) => {
  if (!text) return "";
  
  // Basic sanitization: Remove character encoding issues and excessive whitespace
  let cleanText = text.replace(/[\n\t\r]/g, ' ').trim();
  
  // Remove snippets like "For other uses, see..." which are common on Wikipedia
  cleanText = cleanText.replace(/For other uses, see.*/i, '').trim();

  // Limit length for video narration (e.g., 200 words max)
  const words = cleanText.split(' ');
  if (words.length > 200) {
    cleanText = words.slice(0, 200).join(' ') + ".";
  }

  return cleanText;
};

const validateBeforeScriptGen = (data) => {
  if (!data || !data.history_text || data.history_text.length < 50) {
    return { 
        valid: false, 
        reason: "Insufficient data found for this location to generate an accurate video." 
    };
  }

  // Check for "stub" or "disambiguation" related keywords if not caught by API
  const lowQualityFlags = ["may refer to", "is a stub", "ambiguous", "needs additional citations"];
  for(let flag of lowQualityFlags) {
      if(data.history_text.toLowerCase().includes(flag)) {
          return { valid: false, reason: "Data quality is too low for this place." };
      }
  }

  return { valid: true };
};

module.exports = { sanitizeHistoryText, validateBeforeScriptGen };
