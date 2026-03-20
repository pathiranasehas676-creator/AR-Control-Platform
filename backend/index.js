require('dotenv').config();
const express = require('express');
const admin = require('firebase-admin');
const { generateFullARContent } = require('./services/ai-content-gen');
const { generateVoiceNarration } = require('./services/tts');
const axios = require('axios');
const fs = require('fs');

// Initialize Firebase
const serviceAccount = require('./firebase-adminsdk.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET
});

const db = admin.firestore();
const bucket = admin.storage().bucket();
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API ENDPOINTS

/**
 * 7. Generate Full AR Experience (Master Prompt Integration)
 * Orchestrates: Script Gen → Timings → DALL-E (Image) → TTS (Voice) → Firestore
 */
app.post('/api/generate-full-ar', async (req, res) => {
  try {
    const { placeName, mode, lat, lng } = req.body;
    
    if (!placeName) return res.status(400).send({ error: 'Place name is required' });

    console.log(`🚀 Starting Full AR Generation for: ${placeName} (${mode || 'Tourist'})`);

    // STEP 0: Initial DB entry for Polling (Processing state)
    const jobData = {
      placeName: placeName,
      status: 'processing',
      progress: 10,
      meta: {
        mode: mode || 'Tourist',
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      }
    };
    const docRef = await db.collection('jobs').add(jobData);
    const jobId = docRef.id;

    // STEP 1: Generate Structured Content via Master Prompt (GPT-4o)
    const arContent = await generateFullARContent(placeName, mode || 'Tourist');
    
    // STEP 2: PARALLEL PROCESSING (DALL-E + TTS)
    const [imageRes, audioRes] = await Promise.all([
      // A. Historic Reconstruction (DALL-E 3)
      (async () => {
        try {
          const { OpenAI } = require('openai');
          const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
          const imgResponse = await openai.images.generate({
            model: "dall-e-3",
            prompt: arContent.visualPrompt,
            n: 1,
            size: "1024x1024"
          });
          const imgUrl = imgResponse.data[0].url;
          // Upload to CDN
          const reconName = `recon_${jobId}.jpg`;
          const reconPath = path.join(__dirname, 'uploads', reconName);
          const response = await axios({ url: imgUrl, responseType: 'stream' });
          await new Promise((resolve, reject) => {
            response.data.pipe(fs.createWriteStream(reconPath)).on('finish', resolve).on('error', reject);
          });
          const [file] = await bucket.upload(reconPath, { destination: `ar_assets/${reconName}`, public: true });
          return file.publicUrl();
        } catch (e) {
          console.error("DALL-E Asset error:", e.message);
          return null;
        }
      })(),

      // B. Voice Narration (Google TTS)
      (async () => {
        try {
          const voicePath = await generateVoiceNarration(arContent.audioScript, jobId, 'en');
          if (!voicePath) return null;
          // Upload to CDN
          const voiceName = path.basename(voicePath);
          const [file] = await bucket.upload(voicePath, { destination: `ar_assets/${voiceName}`, public: true });
          return file.publicUrl();
        } catch (e) {
          console.error("TTS Asset error:", e.message);
          return null;
        }
      })()
    ]);

    // STEP 3: Finalize DB entry (Completed state)
    const finalData = {
      ...jobData,
      placeName: arContent.placeName || placeName,
      location: {
        lat: lat || arContent.location.lat || 0,
        lng: lng || arContent.location.lng || 0
      },
      script: arContent.script,
      assets: {
        image: imageRes,
        audio: audioRes,
        hologramModel: `${req.protocol}://${req.get('host')}/hologram_guide.glb`
      },
      meta: {
        ...arContent.meta,
        ...jobData.meta,
      },
      status: 'completed',
      progress: 100
    };

    await db.collection('jobs').doc(jobId).set(finalData);

    // ANALYTICS: Track scan success
    await db.collection('analytics').add({
        type: 'generation_success',
        placeName,
        jobId,
        duration: arContent.meta.duration,
        timestamp: admin.firestore.FieldValue.serverTimestamp()
    });

    res.status(200).send({ 
      message: 'Full AR Experience Generated', 
      jobId: jobId,
      data: finalData
    });

  } catch (error) {
    console.error('API /generate-full-ar Error:', error);
    
    // ANALYTICS: Track failure
    try {
        await admin.firestore().collection('analytics').add({
            type: 'generation_failure',
            placeName: req.body.placeName,
            error: error.message,
            timestamp: admin.firestore.FieldValue.serverTimestamp()
        });
    } catch (ae) { console.error("Analytics failing too:", ae.message); }

    res.status(500).send({ error: 'Failed to generate full AR experience.' });
  }
});

// 2. Check job status
app.get('/api/job/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;
    const jobDoc = await db.collection('jobs').doc(jobId).get();
    
    if (!jobDoc.exists) {
      return res.status(404).send({ error: 'Job not found' });
    }

    res.status(200).send(jobDoc.data());
  } catch (error) {
    console.error('API /job/:jobId Error:', error);
    res.status(500).send({ error: 'Internal server error' });
  }
});

// 4. List all jobs (for Admin Panel)
app.get('/api/jobs', async (req, res) => {
  try {
    const snapshot = await db.collection('jobs').orderBy('createdAt', 'desc').limit(20).get();
    const jobs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.status(200).send(jobs);
  } catch (error) {
    console.error('API /jobs Error:', error);
    res.status(500).send({ error: 'Internal server error' });
  }
});

// 5. Fetch AR Package for Mobile App
app.get('/api/ar-package/:packageId', async (req, res) => {
  try {
    const { packageId } = req.params;
    const packageDoc = await db.collection('ar_packages').doc(packageId).get();
    
    if (!packageDoc.exists) {
      return res.status(404).send({ error: 'AR Package not found' });
    }

    res.status(200).send(packageDoc.data());
  } catch (error) {
    console.error('API /ar-package Error:', error);
    res.status(500).send({ error: 'Internal server error' });
  }
});

// 6. Unity AR Content API (Production Ready - Nested JSON)
app.get('/api/ar-content/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;
    const jobDoc = await db.collection('jobs').doc(jobId).get();
    
    if (!jobDoc.exists) {
      return res.status(404).send({ error: 'Job not found' });
    }

    const jobData = jobDoc.data();
    const host = `${req.protocol}://${req.get('host')}`;

    // Handle Timed Script (Use stored objects if available, otherwise calculate)
    let finalScript = [];
    if (jobData.script && jobData.script.length > 0) {
        if (typeof jobData.script[0] === 'object' && jobData.script[0].startTime !== undefined) {
            finalScript = jobData.script;
        } else {
            let currentStartTime = 0;
            const totalChars = jobData.script.join('').length;
            const duration = jobData.duration || 10;
            finalScript = jobData.script.map(text => {
                const segment = { text, startTime: parseFloat(currentStartTime.toFixed(2)) };
                currentStartTime += (text.length / totalChars) * duration;
                return segment;
            });
        }
    }

    // Unify Assets (New structure vs Legacy structure)
    const assets = {
        image: jobData.assets?.image || (jobData.images?.length > 0 ? `${host}/uploads/${path.basename(jobData.images[0].path)}` : null),
        audio: jobData.assets?.audio || (jobData.voice ? `${host}/uploads/${path.basename(jobData.voice)}` : null),
        hologramModel: jobData.assets?.hologramModel || `${host}/hologram_guide.glb`
    };

    const response = {
        placeName: jobData.placeName,
        location: jobData.location || { lat: jobData.lat || 0, lng: jobData.lng || 0 },
        assets: assets,
        script: finalScript,
        meta: {
            ...jobData.meta,
            jobId: jobId
        }
    };

    res.status(200).send(response);
  } catch (error) {
    console.error('API /ar-content Error:', error);
    res.status(500).send({ error: 'Internal server error' });
  }
});

const PORT = process.env.PORT || 3005;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Time Machine AR Server running on port ${PORT}`);
});
