require('dotenv').config();
const Queue = require('bull');
const admin = require('firebase-admin');
const axios = require('axios');
const path = require('path');
const fs = require('fs');

// Initialize Firebase
const serviceAccount = require('../firebase-adminsdk.json');
if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        storageBucket: process.env.FIREBASE_STORAGE_BUCKET
    });
}

const { validateGeneration } = require('../services/validator');
const { createARPackage } = require('../services/ar-packages');
const { generateVPSAnchors, attachVPSToPackage } = require('../services/vps-service');
const { getSiteWeather } = require('../services/weather-sync');
const { sanitizeHistoryText } = require('../services/validation');
const { generateScript } = require('../services/script');
const { generateVoiceNarration } = require('../services/tts');
const { compileVideo } = require('../services/video-gen');
const { fetchPlaceHistory, fetchPlaceImages } = require('../services/data-fetch');
const { generateGuideScript, assignAvatar } = require('../services/ai-guides');

const videoQueue = new Queue('video-generation', process.env.REDIS_URL || 'redis://127.0.0.1:6379');
const db = admin.firestore();
const bucket = admin.storage().bucket();

console.log('Worker started and connecting to Redis...');

videoQueue.process(async (job) => {
    const { jobId, placeName, isEditComplete } = job.data;
    const jobRef = db.collection('jobs').doc(jobId);
    
    try {
        const jobSnapshot = await jobRef.get();
        const jobData = jobSnapshot.data();

        console.log(`Processing Job: ${jobId} (Mode: ${jobData.mode}, Lang: ${jobData.language})`);
        
        let script = jobData.script || [];
        let finalImages = jobData.images || [];

        if (!isEditComplete) {
            // STEP 1: Fetch Raw Data
            await jobRef.update({ status: 'fetching_data', progress: 10 });
            const rawData = await fetchPlaceHistory(placeName);
            const sanitizedHistory = sanitizeHistoryText(rawData?.extract || `Historical info about ${placeName}.`);

            // STEP 2: AI Script Generation (Personalized)
            await jobRef.update({ progress: 30, status: 'generating_script' });
            script = await generateScript(sanitizedHistory, placeName, {
                mode: jobData.mode || 'tourist',
                language: jobData.language || 'en'
            });

            // STEP 3: Image Fetching
            await jobRef.update({ progress: 40, status: 'fetching_images' });
            const remoteImages = await fetchPlaceImages(placeName);
            finalImages = [];
            
            for (let i = 0; i < Math.min(remoteImages.length, 5); i++) {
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

            if (finalImages.length === 0) {
                console.warn("No images could be downloaded, using fallback placeholder.");
                const placeholderPath = path.join(__dirname, '..', 'public', 'placeholder.jpg');
                if (fs.existsSync(placeholderPath)) {
                    finalImages.push({ path: placeholderPath, remoteUrl: 'placeholder' });
                }
            }

            // Quality Check & Auto-Fix
            const validation = await validateGeneration(jobId, {
                placeName,
                script,
                images: finalImages
            });

            if (validation.needsAutoFix) {
                console.log(`⚠️ Auto-Fix triggered for ${jobId} (Score: ${validation.overallScore}%)`);
            }

            // AR Packaging (Phase 4-8 Integration)
            if (validation.overallScore >= 50) {
                updateARCloud(jobId, jobData, script, finalImages);
            }

            await jobRef.update({
                script,
                images: finalImages,
                qualityScore: validation.overallScore,
                validationFeedback: validation.text.feedback,
                status: 'ready_for_edit',
                progress: 50
            });

            return { status: 'waiting_for_user' };
        }

        // --- FINAL RENDERING PHASE ---
        await jobRef.update({ status: 'rendering', progress: 70 });

        // STEP 5: AI Historical Reconstruction Image Generation
        const reconstructionPrompt = `Photorealistic historical reconstruction of ${placeName} during its peak antiquity. 
        Cinematic lighting, high detail, architecturally accurate based on ruins. 16:9 aspect ratio.`;
        
        try {
            const { OpenAI } = require('openai');
            const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
            const imgResponse = await openai.images.generate({
                model: "dall-e-3",
                prompt: reconstructionPrompt,
                n: 1,
                size: "1024x1024"
            });
            const reconUrl = imgResponse.data[0].url;
            const reconName = `recon_${jobId}.jpg`;
            const reconPath = path.join(__dirname, '..', 'uploads', reconName);
            
            const reconDown = await axios({ url: reconUrl, responseType: 'stream' });
            await new Promise((resolve, reject) => {
                reconDown.data.pipe(fs.createWriteStream(reconPath))
                    .on('finish', resolve)
                    .on('error', reject);
            });
            // Inject reconstruction as the first image
            finalImages.unshift({ path: reconPath, remoteUrl: reconUrl });
        } catch (e) {
            console.error("AI Reconstruction Image failed:", e.message);
        }

        if (finalImages.length === 0) {
            const placeholderPath = path.join(__dirname, '..', 'public', 'placeholder.jpg');
            finalImages = [{ path: placeholderPath, remoteUrl: 'placeholder' }];
        }
        
        // Voice Narration (Using AI Guide Script if available)
        const guideData = await generateGuideScript(placeName);
        const narrationText = guideData ? guideData.text : jobData.script.join(' ');
        
        let voicePath = await generateVoiceNarration(narrationText, jobId, jobData.language || 'en');
        if (!voicePath) {
            console.warn("Voice narration failed, proceeding with silent video.");
        }
        
        // FFmpeg Video compilation with AR HUD
        const videoPath = await compileVideo(jobId, finalImages, voicePath, jobData.script, {
            lat: jobData.lat,
            lng: jobData.lng,
            guideText: guideData?.text,
            mode: jobData.mode
        });

        // Upload to Storage
        const [file] = await bucket.upload(videoPath, {
            destination: `videos/${jobId}.mp4`,
            public: true
        });

        await jobRef.update({
            status: 'done',
            videoUrl: file.publicUrl(),
            progress: 100,
            completedAt: admin.firestore.FieldValue.serverTimestamp()
        });

    } catch (error) {
        console.error(`Job ${jobId} failed:`, error.message);
        await jobRef.update({ status: 'failed', error: error.message });
    }
});

async function updateARCloud(jobId, jobData, script, images) {
    try {
        const weather = await getSiteWeather(jobData.lat, jobData.lng);
        const guide = await generateGuideScript(script.join(' '), jobData.placeName);
        const avatar = await assignAvatar(jobData.placeName);
        
        const arPackage = await createARPackage(jobId, {
            ...jobData,
            script: script.join(' '),
            weather
        }, guide, avatar);

        const anchors = await generateVPSAnchors(jobData.placeName, jobData.lat, jobData.lng);
        await attachVPSToPackage(arPackage.packageId, anchors);
        
        await admin.firestore().collection('jobs').doc(jobId).update({
            arPackageId: arPackage.packageId,
            vpsAligned: true,
            weatherContext: weather.condition
        });
    } catch (e) {
        console.error("AR Cloud Sync failed:", e.message);
    }
}

module.exports = videoQueue;
