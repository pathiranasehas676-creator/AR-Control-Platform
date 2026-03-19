const textToSpeech = require('@google-cloud/text-to-speech');
const fs = require('fs');
const util = require('util');
const path = require('path');

// Initialize Google TTS client
const ttsClient = new textToSpeech.TextToSpeechClient();

const generateVoiceNarration = async (text, voiceType = 'en-US-Neural2-F') => {
  const outputFile = path.join(__dirname, '..', 'uploads', `voice_${Date.now()}.mp3`);
  
  const request = {
    input: { text },
    voice: { languageCode: 'en-US', name: voiceType },
    audioConfig: { audioEncoding: 'MP3' },
  };

  try {
    const [response] = await ttsClient.synthesizeSpeech(request);
    const writeFile = util.promisify(fs.writeFile);
    await writeFile(outputFile, response.audioContent, 'binary');
    return outputFile;
  } catch (error) {
    console.error("Google TTS Error:", error.message);
    return null;
  }
};

module.exports = { generateVoiceNarration };
