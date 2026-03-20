const { compileVideo } = require('./services/video-gen');
const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');
const ffmpegPath = require('ffmpeg-static');

const runVerification = async () => {
    const jobId = "rbWdHYAZ5gyuiZdnXnkv";
    console.log(`🚀 VERIFICATION START: Manual AR Rendering for Job: ${jobId}`);

    // Mock Data
    const jobData = {
        place_name: "Sigiriya Rock Fortress",
        lat: 7.957,
        lng: 80.760,
        mode: 'tourist',
        script: ["Standing before the majestic Sigiriya rock, we see the lion's paw entrance."]
    };

    const dummyImage = path.join(__dirname, 'public/placeholder.jpg');
    const finalImages = [{ path: dummyImage }];
    const voicePath = path.join(__dirname, `public/outputs/narration_${jobId}.mp3`);
    
    // Ensure directories
    if (!fs.existsSync('public/outputs')) fs.mkdirSync('public/outputs', { recursive: true });
    if (!fs.existsSync('uploads')) fs.mkdirSync('uploads', { recursive: true });

    // 1. Generate Voice (Mock)
    console.log("🔊 Generating AI Guide Voice...");
    try {
        // If TTS fails, create 5 sec silence
        execSync(`"${ffmpegPath}" -y -f lavfi -i anullsrc=r=44100:cl=mono -t 5 "${voicePath}"`);
    } catch (e) {
        console.error("TTS Mock failed:", e.message);
    }

    console.log("🎬 Compiling AR Video with HUD...");
    try {
        const videoPath = await compileVideo(jobId, finalImages, voicePath, jobData.script, {
            lat: jobData.lat,
            lng: jobData.lng,
            guideText: "Welcome to Sigiriya. I am your AR guide.",
            mode: jobData.mode
        });
        console.log(`✅ AR Video Generated Successfully at: ${videoPath}`);
    } catch (error) {
        console.error("❌ Final Verification Failed:", error.message);
    }
};

runVerification().catch(console.error);
