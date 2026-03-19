require('dotenv').config();
const Queue = require('bull');
const admin = require('firebase-admin');

// Initialize Firebase
const serviceAccount = require('../firebase-adminsdk.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET
});

const { fetchPlaceHistory, fetchPlaceImages } = require('../services/data-fetch');
const { sanitizeHistoryText, validateBeforeScriptGen } = require('../services/validation');
const { generateScript } = require('../services/script');
const { generateVoiceNarration } = require('../services/tts');
const { compileVideo } = require('../services/video-gen');
const path = require('path');
const fs = require('fs');

const videoQueue = new Queue('video-generation', process.env.REDIS_URL || 'redis://127.0.0.1:6379');
const db = admin.firestore();
const bucket = admin.storage().bucket();

videoQueue.process(async (job) => {
  const { jobId, placeName, isEditComplete } = job.data;
  const jobRef = db.collection('jobs').doc(jobId);

  try {
    await jobRef.update({ status: 'processing', progress: 10 });

    let finalScript, finalVoicePath, finalImages;

    if (!isEditComplete) {
      // STEP 1: Fetch Raw Data (Wikipedia)
      let rawData;
      try {
        rawData = await fetchPlaceHistory(placeName);
      } catch (e) {
        console.warn("Wikipedia fetch failed, using fallback.");
      }
      
      const sanitizedHistory = sanitizeHistoryText(rawData?.extract || `Historical information about ${placeName}.`);
      
      // STEP 2: AI Script Generation
      await jobRef.update({ progress: 30 });
      try {
        finalScript = await generateScript(sanitizedHistory, placeName);
      } catch (e) {
        console.warn("Script generation failed, using fallback.");
        finalScript = [
          `${placeName} is a place of great historical significance.`,
          `It continues to attract visitors from all over the world due to its unique heritage.`
        ];
      }

      // STEP 3: Image Fetching (Unsplash)
      let remoteImages = [];
      try {
        remoteImages = await fetchPlaceImages(placeName);
      } catch (e) {
        console.warn("Image fetch failed, using fallback.");
      }

      if (remoteImages.length === 0) {
        // Fallback dummy images (using a reliable placeholder)
        remoteImages = [
          { url: 'https://images.unsplash.com/photo-1540611025311-01df3cef54b5?q=80&w=1000' },
          { url: 'https://images.unsplash.com/photo-1503360613372-9226507c8702?q=80&w=1000' }
        ];
      }

      finalImages = [];
      const axios = require('axios');
      for(let i=0; i < Math.min(remoteImages.length, 5); i++){
          const imgUrl = remoteImages[i].url;
          const imgName = `img_${jobId}_${i}.jpg`;
          const imgPath = path.join(__dirname, '..', 'uploads', imgName);
          
          try {
            const response = await axios({ url: imgUrl, responseType: 'stream' });
            await new Promise((resolve, reject) => {
              response.data.pipe(fs.createWriteStream(imgPath))
                .on('finish', resolve)
                .on('error', reject);
            });
            finalImages.push({ path: imgPath, remoteUrl: imgUrl });
          } catch (e) {
            console.error(`Failed to download image ${i}:`, e.message);
          }
      }

      if (finalImages.length === 0) throw new Error("Could not download any images for the video.");

      // Update Firestore with draft for user to edit if they want
      await jobRef.update({ 
          script: finalScript, 
          images: finalImages,
          status: 'ready_for_edit', 
          progress: 50 
      });

      return { status: 'paused_for_edit' };
    } 

    // IF IS EDIT COMPLETE (User clicked "Save/Confirm")
    const updatedJob = (await jobRef.get()).get('script') ? (await jobRef.get()).data() : job.data;
    finalScript = updatedJob.script;
    finalImages = updatedJob.images;
    
    await jobRef.update({ status: 'rendering', progress: 70 });

    // STEP 4: Voice Narration
    const scriptCombined = finalScript.join(" ");
    try {
      finalVoicePath = await generateVoiceNarration(scriptCombined, updatedJob.voice || 'en-US-Neural2-F');
      if (!finalVoicePath) throw new Error("TTS failed to generate file.");
    } catch (e) {
       console.error("Voice generation failed:", e.message);
       throw e;
    }

    // STEP 5: FFmpeg Video Compilation
    const videoPath = await compileVideo(jobId, finalImages, finalVoicePath, finalScript);

    // STEP 6: Upload to Firebase Storage
    const [file] = await bucket.upload(videoPath, {
      destination: `videos/${jobId}.mp4`,
      public: true
    });

    const videoUrl = file.publicUrl();

    // UPDATE DB
    await jobRef.update({ 
        status: 'done', 
        videoUrl, 
        progress: 100, 
        completedAt: admin.firestore.FieldValue.serverTimestamp() 
    });

    console.log(`Job ${jobId} completed successfully!`);

  } catch (error) {
      console.error(`Workflow Error (Job ${jobId}):`, error.message);
      await jobRef.update({ status: 'failed', error: error.message });
  }
});

module.exports = videoQueue;
