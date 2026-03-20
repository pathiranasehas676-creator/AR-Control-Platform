require('dotenv').config();
const express = require('express');
const admin = require('firebase-admin');
const Queue = require('bull');
const path = require('path');

// Initialize Firebase
const serviceAccount = require('./firebase-adminsdk.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET
});

const db = admin.firestore();
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Bull Queue for video generation
const videoQueue = new Queue('video-generation', process.env.REDIS_URL || 'redis://127.0.0.1:6379');

// API ENDPOINTS

// 1. Initiate video generation job
app.post('/api/generate-video', async (req, res) => {
  try {
    const { placeName, lat, lng, language, mode } = req.body;
    
    if (!placeName) return res.status(400).send({ error: 'Place name is required' });

    const jobData = {
      placeName,
      status: 'pending',
      progress: 0,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      language: language || 'en',
      mode: mode || 'tourist'
    };
    if (lat !== undefined) jobData.lat = lat;
    if (lng !== undefined) jobData.lng = lng;

    // Initial database entry for tracking job
    const jobRef = await db.collection('jobs').add(jobData);

    const jobId = jobRef.id;

    // Add job to Bull queue
    await videoQueue.add({
      jobId,
      placeName,
      lat,
      lng,
      language: jobData.language,
      mode: jobData.mode
    });

    res.status(202).send({ message: 'Video generation started', jobId });
  } catch (error) {
    console.error('API /generate-video Error:', error);
    res.status(500).send({ error: 'Internal server error' });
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

// 3. Update job (for manual editing of script)
app.put('/api/job/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;
    const { script, voice, images } = req.body;

    const updateData = {
      status: 'updated_by_user',
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    };
    if (script) updateData.script = script;
    if (voice) updateData.voice = voice;
    if (images) updateData.images = images;

    await db.collection('jobs').doc(jobId).update(updateData);

    // Re-queue the job marked as "edit_ready" to proceed to rendering
    await videoQueue.add({
      jobId,
      isEditComplete: true
    });

    res.status(200).send({ message: 'Job updated. Video rendering will resume.' });
  } catch (error) {
    console.error('API Update Error:', error);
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

    // Calculate approximate start times for script segments
    let currentStartTime = 0;
    const totalChars = (jobData.script || []).join('').length;
    const duration = jobData.duration || 10; // Default estimate
    
    const timedScript = (jobData.script || []).map(text => {
      const segment = {
        text: text,
        startTime: parseFloat(currentStartTime.toFixed(2))
      };
      // Proportionate time based on character count
      const segmentDuration = (text.length / totalChars) * duration;
      currentStartTime += segmentDuration;
      return segment;
    });

    const response = {
      placeName: jobData.placeName,
      location: {
        lat: jobData.lat || 0,
        lng: jobData.lng || 0
      },
      assets: {
        image: jobData.images && jobData.images.length > 0 
          ? `${host}/uploads/${path.basename(jobData.images[0].path)}` 
          : null,
        audio: jobData.voice 
          ? `${host}/uploads/${path.basename(jobData.voice)}` 
          : null,
        hologramModel: `${host}/hologram_guide.glb` // Placeholder for 3D model
      },
      script: timedScript,
      meta: {
        duration: duration,
        mode: jobData.mode || 'tourist',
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
