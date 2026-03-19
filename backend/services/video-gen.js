const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const fs = require('fs');
const { getAudioDurationInSeconds } = require('get-audio-duration'); // Need to install this

const compileVideo = async (jobId, images, voiceFilePath, sentences) => {
  const outputFilePath = path.join(__dirname, `../uploads/final_${jobId}.mp4`);
  
  try {
    const audioDuration = await getAudioDurationInSeconds(voiceFilePath);
    const durationPerImage = audioDuration / images.length;

    let command = ffmpeg();

    // 1. Add images as inputs
    images.forEach(img => {
      command = command.input(img.path); // Expecting local path
    });

    // 2. Add audio as input
    command = command.input(voiceFilePath);

    // 3. Build filter_complex for transitions and text overlays
    // This is a complex FFmpeg task. To keep it robust, concat images first.
    let filterString = "";
    images.forEach((_, i) => {
      // Scale and overlay text for each image segment
      // Simplified: Just use DrawText on each segment
      const start = i * durationPerImage;
      const end = (i + 1) * durationPerImage;
      const cleanSentence = sentences[i].replace(/'/g, "").replace(/:/g, " -"); // Escape text

      filterString += `[${i}:v]scale=1280:720,setsar=1,drawtext=text='${cleanSentence}':fontcolor=white:fontsize=36:x=(w-text_w)/2:y=h-100:box=1:boxcolor=black@0.5:enable='between(t,${start},${end})'[v${i}];`;
    });

    // Concat video segments
    const concatInputs = images.map((_, i) => `[v${i}]`).join("");
    filterString += `${concatInputs}concat=n=${images.length}:v=1:a=0[outv]`;

    return new Promise((resolve, reject) => {
      command
        .complexFilter(filterString)
        .map('[outv]')
        .map(`${images.length}:a`) // Select audio input (the last one)
        .videoCodec('libx264')
        .outputOptions(['-pix_fmt yuv420p', '-shortest'])
        .on('start', (cmd) => console.log('FFmpeg Command Running:', cmd))
        .on('progress', (progress) => console.log(`Processing Job ${jobId}: ${progress.percent}% done`))
        .on('end', () => resolve(outputFilePath))
        .on('error', (err) => reject(new Error(`FFmpeg error: ${err.message}`)))
        .save(outputFilePath);
    });

  } catch (error) {
    console.error("FFmpeg Compilation Error:", error.message);
    throw error;
  }
};

module.exports = { compileVideo };
