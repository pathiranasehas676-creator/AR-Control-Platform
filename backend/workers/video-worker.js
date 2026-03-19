const Queue = require('bull');
const admin = require('firebase-admin');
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
      const rawData = await fetchPlaceHistory(placeName);
      const sanitizedHistory = sanitizeHistoryText(rawData?.extract);
      
      const validation = validateBeforeScriptGen({ history_text: sanitizedHistory });
      if (!validation.valid) throw new Error(validation.reason);

      // STEP 2: AI Script Generation
      await jobRef.update({ progress: 30 });
      finalScript = await generateScript(sanitizedHistory, placeName);

      // STEP 3: Image Fetching (Unsplash)
      const remoteImages = await fetchPlaceImages(placeName);
      // For simplicity, download images or use URLs directly in FFmpeg.
      // (FFmpeg can take remote URLs but local is more stable).
      // Here: download to /uploads
      finalImages = [];
      for(let i=0; i<remoteImages.length; i++){
          const imgUrl = remoteImages[i].url;
          const imgPath = `backend/uploads/img_${Date.now()}_${i}.jpg`;
          // ... Download logic (simplified call) ...
          finalImages.push({ path: imgPath, remoteUrl: imgUrl });
      }

      // Update Firestore with draft for user to edit if they want
      await jobRef.update({ 
          script: finalScript, 
          images: finalImages,
          status: 'ready_for_edit', 
          progress: 50 
      });

      // STOP HERE until user confirms edits (This allows the "Secret Weapon" Edit System)
      return { status: 'paused_for_edit' };
    } 

    // IF IS EDIT COMPLETE (User clicked "Save/Confirm")
    const updatedJob = (await jobRef.get()).data();
    finalScript = updatedJob.script;
    finalImages = updatedJob.images;
    
    await jobRef.update({ status: 'rendering', progress: 70 });

    // STEP 4: Voice Narration
    const scriptCombined = finalScript.join(" ");
    finalVoicePath = await generateVoiceNarration(scriptCombined, updatedJob.voice || 'en-US-Neural2-F');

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
