#!/usr/bin/env node
// ElevenLabs Voice Pack Generator for RED RIDING DOOM!
// Usage:
//   ELEVENLABS_API_KEY="sk_..." node scripts/generate_voices.mjs
// Optional env vars:
//   ELEVENLABS_VOICE_ID   - Voice ID (defaults to Bella / energetic female action voice)
//   ELEVENLABS_MODEL_ID   - Model ID (defaults to eleven_turbo_v2_5)
//   OVERWRITE=1           - Regenerate existing MP3 clips

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { VOICE_LINES } from '../src/game/voiceLines.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../assets/voices');
const API_KEY = process.env.ELEVENLABS_API_KEY;
// Default: "Rachel" / "Bella" or override with your favorite feisty action voice ID!
const VOICE_ID = process.env.ELEVENLABS_VOICE_ID || 'ek08NM58tA8Pf4nIPBdo';
const MODEL_ID = process.env.ELEVENLABS_MODEL_ID || 'eleven_turbo_v2_5';
const OVERWRITE = process.env.OVERWRITE === '1';

if (!API_KEY) {
  console.error('Missing ELEVENLABS_API_KEY environment variable.');
  console.error('Run: ELEVENLABS_API_KEY="your_key" node scripts/generate_voices.mjs');
  process.exit(1);
}

fs.mkdirSync(OUT_DIR, { recursive: true });

const generatedIds = [];

for (const line of VOICE_LINES) {
  const outPath = path.join(OUT_DIR, `${line.id}.mp3`);
  if (!OVERWRITE && fs.existsSync(outPath) && fs.statSync(outPath).size > 512) {
    console.log(`[skip] ${line.id}.mp3 already exists`);
    generatedIds.push(line.id);
    continue;
  }

  console.log(`[gen]  ${line.id}: "${line.text}"`);
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: {
      'xi-api-key': API_KEY,
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text: line.text,
      model_id: MODEL_ID,
      voice_settings: {
        stability: 0.36,
        similarity_boost: 0.78,
        style: 0.65,
        use_speaker_boost: true,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error(`[err]  ${line.id} failed (${res.status}): ${errText}`);
    continue;
  }

  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(outPath, buf);
  generatedIds.push(line.id);
}

fs.writeFileSync(
  path.join(OUT_DIR, 'manifest.json'),
  JSON.stringify({ voiceId: VOICE_ID, modelId: MODEL_ID, ids: generatedIds }, null, 2) + '\n'
);
console.log(`\nDone! Generated/verified ${generatedIds.length}/${VOICE_LINES.length} clips in assets/voices/`);
