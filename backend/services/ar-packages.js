const admin = require('firebase-admin');
const path = require('path');
const { generateCdnManifest } = require('./cdn-service');

const { generateGuideScript, assignAvatar } = require('./ai-guides');

/**
 * AR Asset Packaging Service
 * Responsible for bundling 3D models, validated scripts, and spatial coordinates
 * for delivery to the Mobile AR App.
 */
const createARPackage = async (jobId) => {
    const db = admin.firestore();
    const jobRef = db.collection('jobs').doc(jobId);
    const jobData = (await jobRef.get()).data();

    if (!jobData || jobData.qualityScore < 70) {
        throw new Error("Quality too low for AR packaging.");
    }

    // Generate AI Guide Data
    const guideData = await generateGuideScript(jobData.placeName);
    const avatarData = assignAvatar(jobData.placeName);

    const arPackage = {
        packageId: `ar_${jobId}`,
        placeName: jobData.placeName,
        location: {
            lat: jobData.lat || 7.957, // Default Sigiriya Lat
            lng: jobData.lng || 80.760  // Default Sigiriya Lng
        },
        historicalScript: jobData.script,
        assets: await generateCdnManifest({
            primary3DModel: `models/historical_${jobData.placeName.toLowerCase().replace(/\s/g, '_')}.glb`,
            textures: [`textures/ancient_rock_01.jpg`],
            audio: jobData.videoUrl, // Using the generated narration audio
            spatialAudio: [
                { id: "ambient_chant", type: "loop", position: [10, 0, 5], volume: 0.8, file: "audio/chants.mp3" },
                { id: "water_fountain", type: "proximity", position: [0, -2, 20], minDistance: 5, file: "audio/water.mp3" }
            ]
        }),
        vpsAnchors: [
            { id: "lion_paw", type: "visual_anchor", offset: [0, 5, 10] }
        ],
        interactiveGuide: guideData,
        npcAvatar: avatarData,
        personalization: {
            availableModes: ["tourist", "student", "child"],
            availableLanguages: ["en", "si", "ta"]
        },
        sceneTriggers: [
            { zone: "entrance", triggerType: "auto", sceneId: "intro_story" },
            { zone: "water_gardens", triggerType: "proximity", sceneId: "architect_secret" },
            { zone: "palace_top", triggerType: "manual", sceneId: "battle_scene" }
        ],
        offlineSupport: {
            isCacheable: true,
            assetSizeMb: 120 // Estimated
        }
    };

    // Store the package in a new 'ar_packages' collection
    await db.collection('ar_packages').doc(arPackage.packageId).set({
        ...arPackage,
        status: 'ready_for_download',
        createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    return arPackage;
};

module.exports = { createARPackage };
