/**
 * Audio Utilities for EchoSense AI
 * Encodes audio buffers/blobs into standard 16kHz mono 16-bit PCM WAV.
 */

function writeString(view, offset, str) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

function writeWavHeader(view, numSamples, sampleRate = 16000, numChannels = 1, bitsPerSample = 16) {
  /* RIFF chunk descriptor */
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + numSamples * numChannels * (bitsPerSample / 8), true);
  writeString(view, 8, 'WAVE');

  /* FMT sub-chunk */
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // SubChunk1Size (16 for PCM)
  view.setUint16(20, 1, true);  // AudioFormat (1 for PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * (bitsPerSample / 8), true); // ByteRate
  view.setUint16(32, numChannels * (bitsPerSample / 8), true);             // BlockAlign
  view.setUint16(34, bitsPerSample, true);

  /* DATA sub-chunk */
  writeString(view, 36, 'data');
  view.setUint32(40, numSamples * numChannels * (bitsPerSample / 8), true);
}

/**
 * Converts any browser recorded audio blob (WebM, Ogg, etc.)
 * into a standard 16kHz mono 16-bit PCM WAV Blob.
 */
export async function convertBlobToWav(rawBlob, targetSampleRate = 16000) {
  const arrayBuffer = await rawBlob.arrayBuffer();
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const audioCtx = new AudioCtx();

  let decoded;
  try {
    decoded = await audioCtx.decodeAudioData(arrayBuffer);
  } finally {
    audioCtx.close().catch(() => {});
  }

  // Use OfflineAudioContext to downsample & downmix to 16kHz Mono
  const totalTargetSamples = Math.max(1, Math.ceil(decoded.duration * targetSampleRate));
  const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const offlineCtx = new OfflineCtx(1, totalTargetSamples, targetSampleRate);

  const source = offlineCtx.createBufferSource();
  source.buffer = decoded;
  source.connect(offlineCtx.destination);
  source.start(0);

  const rendered = await offlineCtx.startRendering();
  const channelData = rendered.getChannelData(0);

  // Encode 16-bit PCM WAV
  const numSamples = channelData.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  writeWavHeader(view, numSamples, targetSampleRate, 1, 16);

  let offset = 44;
  for (let i = 0; i < numSamples; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, channelData[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }

  return new Blob([view], { type: 'audio/wav' });
}
