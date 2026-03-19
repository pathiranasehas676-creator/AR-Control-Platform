const fetch = require('node-fetch');

// CONFIG: Change this to your local server URL
const SERVER_URL = "http://localhost:3000/api";

async function testEndToEnd(placeName) {
    console.log(`🚀 Starting Manual Test for: ${placeName}`);

    // 1. Request Video Generation
    const genResponse = await fetch(`${SERVER_URL}/generate-video`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ placeName: placeName, lat: 0, lng: 0 })
    });

    if (!genResponse.ok) {
        console.error("❌ Failed to initiate job:", await genResponse.text());
        return;
    }

    const { jobId } = await genResponse.json();
    console.log(`✅ Job Created! ID: ${jobId}`);

    // 2. Poll for "ready_for_edit" or "done"
    console.log("⏳ Polling for status (this may take 15-30 seconds)...");
    
    const interval = setInterval(async () => {
        const statusRes = await fetch(`${SERVER_URL}/job/${jobId}`);
        const jobData = await statusRes.json();

        process.stdout.write(`\rProgress: ${jobData.progress}% | Status: ${jobData.status}      `);

        if (jobData.status === 'ready_for_edit') {
            console.log("\n\n📍 SYSTEM ACTION: Edit Ready!");
            console.log("Draft Script:", jobData.script);
            
            // Simulating a User Edit: Just Confirm as is
            console.log("🛠️ Simulating User Edit & Confirm...");
            await fetch(`${SERVER_URL}/job/${jobId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    script: jobData.script, 
                    images: jobData.images,
                    voice: 'en-US-Neural2-F'
                })
            });
        }

        if (jobData.status === 'done') {
            clearInterval(interval);
            console.log("\n\n✨ TEST COMPLETE!");
            console.log("🎥 Final Video URL:", jobData.videoUrl);
            console.log("🔗 Open the link above to verify the historical accuracy and audio sync.");
        }

        if (jobData.status === 'failed') {
            clearInterval(interval);
            console.log("\n\n❌ TEST FAILED:", jobData.error);
        }

    }, 3000);
}

// Run test for Sigiriya
testEndToEnd("Sigiriya");
