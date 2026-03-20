const textToSpeech = require('@google-cloud/text-to-speech');
const fs = require('fs');
const util = require('util');
const path = require('path');

// Initialize Google TTS client
const ttsClient = new textToSpeech.TextToSpeechClient();

const generateVoiceNarration = async (text, jobId, language = 'en') => {
  const name = `narration_${jobId}.mp3`;
  const outputFile = path.join(__dirname, '..', 'public', 'outputs', name);

  const voiceConfig = language === 'si' 
    ? { languageCode: 'si-LK', name: 'si-LK-Standard-A' }
    : { languageCode: 'en-US', ssmlGender: 'NEUTRAL' };

  const request = {
    input: { text },
    voice: voiceConfig,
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
