const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');
const ffmpegPath = require('ffmpeg-static');
const { getAudioDurationInSeconds } = require('get-audio-duration');

const compileVideo = async (jobId, images, voiceFilePath, sentences, arData = {}) => {
  const { lat, lng, guideText, mode } = arData;
  const outputFileName = `final_${jobId}.mp4`;
  const outputFilePath = path.join(__dirname, `../uploads/${outputFileName}`).replace(/\\/g, '/');
  
  // Assets 2.0
  const avatarPath = path.join(__dirname, '../public/hologram_guide_v2.png').replace(/\\/g, '/');
  const scanLinePath = path.join(__dirname, '../public/scan_line.png').replace(/\\/g, '/');
  
  try {
    let audioDuration = 5; 
    if (voiceFilePath && fs.existsSync(voiceFilePath)) {
      audioDuration = await getAudioDurationInSeconds(voiceFilePath);
    }
    const durationPerImage = audioDuration / images.length;

    // 1. Prepare Inputs
    let inputs = "";
    images.forEach(img => {
      inputs += ` -i "${path.resolve(img.path).replace(/\\/g, '/')}"`;
    });
    inputs += ` -i "${avatarPath}" -i "${scanLinePath}"`;
    if (voiceFilePath && fs.existsSync(voiceFilePath)) {
      inputs += ` -i "${path.resolve(voiceFilePath).replace(/\\/g, '/')}"`;
    }

    // 2. Build Filter Complex
    let filter = "";
    const escapeFfmpeg = (str) => {
      if (!str) return "";
      return str.replace(/'/g, "").replace(/:/g, "\\:").replace(/,/g, " ");
    };
    
    // Step A: Sequence and Scale images
    images.forEach((_, i) => {
      const start = i * durationPerImage;
      const end = (i + 1) * durationPerImage;
      const cleanLabel = escapeFfmpeg(sentences[i] || "RECONSTRUCTION");
      
      filter += `[${i}:v]scale=1280:720,setsar=1,drawtext=text='${cleanLabel}':fontcolor=white:fontsize=28:x=(w-text_w)/2:y=h-80:box=1:boxcolor=black@0.6:enable='between(t,${start},${end})'[v${i}];`;
    });

    // Step B: Concat
    const concatLabels = images.map((_, i) => `[v${i}]`).join("");
    filter += `${concatLabels}concat=n=${images.length}:v=1:a=0[tempv];`;

    // Step C: AR HUD & Advanced Hologram Animation
    const gps = escapeFfmpeg(`LOC: ${lat || '7.957'} N  ${lng || '80.760'} E | ALT: 184m | AR_SYNC: TRUE`);
    const modeLabel = escapeFfmpeg(`MODE: RECONSTRUCTION_${(mode || 'tourist').toUpperCase()}`);
    const avatarIdx = images.length;
    const scanIdx = images.length + 1;
    const audioIdx = images.length + 2;

    // Advanced Hologram Effects: 
    // - Pulsing size (scale) 
    // - Flickering opacity (colorchannelmixer)
    // - Periodic Glitch (noise + offset)
    filter += `[tempv]drawtext=text='${gps}':fontcolor=0x22d3ee:fontsize=20:x=60:y=60,` +
              `drawtext=text='${modeLabel}':fontcolor=0xc084fc:fontsize=18:x=w-text_w-60:y=60[v_hud_base];` +
              
              // New SIGNAL STRENGTH bar (Bottom Left)
              `[v_hud_base]drawtext=text='SIGNAL\\: [|||||] 100%':fontcolor=0x22ffaa:fontsize=16:x=60:y=h-120[v_with_signal];`;
              
    // Process Hologram Avatar with Animated Pulsing in Overlay
    filter += `[${avatarIdx}:v]scale=250:250,format=bgra[v_talking_avatar];` +
              `[v_with_signal][v_talking_avatar]overlay=x=W-w-50:y=H-h-50+10*sin(t*5)[v_avatar_added];`;

    // 2.3 Audio Waveform (Optional)
    let lastV = "v_avatar_added";
    if (voiceFilePath && fs.existsSync(voiceFilePath)) {
      filter += `[${audioIdx}:a]showwaves=s=300x50:mode=line:colors=0x22d3ee@0.8,format=bgra[v_wave];` +
                `[v_avatar_added][v_wave]overlay=x=(W-w)/2:y=H-150[v_avatar_with_wave];`;
      lastV = "v_avatar_with_wave";
    }

    filter += `[${lastV}][${scanIdx}:v]overlay=x=0:y=t*250[finalv]`;

    // 3. Construct Command
    let mapAudio = "";
    if (voiceFilePath && fs.existsSync(voiceFilePath)) {
      mapAudio = `-map ${audioIdx}:a`;
    }

    const command = `"${ffmpegPath}" -y ${inputs} -filter_complex "${filter}" -map "[finalv]" ${mapAudio} -c:v libx264 -pix_fmt yuv420p -shortest "${outputFilePath}"`;
    
    console.log(`🎬 Executing FFmpeg for Job ${jobId}...`);
    execSync(command, { stdio: 'pipe' });
    
    return outputFilePath;

  } catch (error) {
    console.error("AR Video Generation Failed:", error.message);
    throw error;
  }
};

module.exports = { compileVideo };
