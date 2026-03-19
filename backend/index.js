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
app.use(express.static('public'));

// Bull Queue for video generation
const videoQueue = new Queue('video-generation', process.env.REDIS_URL || 'redis://127.0.0.1:6379');

// API ENDPOINTS

// 1. Initiate video generation job
app.post('/api/generate-video', async (req, res) => {
  try {
    const { placeName, lat, lng } = req.body;
    
    if (!placeName) return res.status(400).send({ error: 'Place name is required' });

    // Initial database entry for tracking job
    const jobRef = await db.collection('jobs').add({
      placeName,
      lat,
      lng,
      status: 'pending',
      progress: 0,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    const jobId = jobRef.id;

    // Add job to Bull queue
    await videoQueue.add({
      jobId,
      placeName,
      lat,
      lng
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

    await db.collection('jobs').doc(jobId).update({
      script,
      voice,
      images,
      status: 'updated_by_user',
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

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

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
