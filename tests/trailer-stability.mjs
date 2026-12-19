// Optional production check for this cut. Read the encoded movie with FFmpeg.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const film = process.argv[2] ?? 'public/trailer/clearing.mp4';
const metadata = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', film]));
const video = metadata.streams.find(s => s.codec_type === 'video');
const audio = metadata.streams.find(s => s.codec_type === 'audio');
assert.deepEqual([video.width, video.height, video.r_frame_rate, Number(video.nb_frames)], [1536, 864, '30/1', 1536]);
assert.ok(Number(video.duration) <= 60);
assert.deepEqual([audio.codec_name, audio.channels, Number(audio.sample_rate)], ['aac', 2, 48000]);
assert.ok(Math.abs(Number(video.duration) - Number(audio.duration)) < 1 / 30);

// Track the edge of the wooden sign in the actual footage. Averaging ten
// scan lines ignores small changes in daylight and compression noise.
for (const [name, first, count, edge, y] of [
    ['Skitty', 216, 144, 509, 248],
    ['Jigglypuff', 360, 120, 509, 248],
    ['Torchic', 864, 84, 495, 269],
    ['Psyduck', 948, 72, 464, 224],
    ['Pichu', 1020, 84, 416, 271]
]) {
    const x = edge - 64, width = 96, height = 10;
    const strip = execFileSync('ffmpeg', ['-v', 'error', '-ss', String(first / 30), '-i', film, '-frames:v', String(count),
        '-vf', `crop=${width}:${height}:${x}:${y},format=gray`, '-f', 'rawvideo', '-']);
    assert.equal(strip.length, count * width * height);
    for (let frame = 0; frame < count; frame++) {
        let strongest = 0, found;
        for (let col = 1; col < width; col++) {
            let drop = 0;
            for (let row = 0; row < height; row++) {
                const i = (frame * height + row) * width + col;
                drop += strip[i-1] - strip[i];
            }
            if (drop > strongest) {
                strongest = drop;
                found = x + col;
            }
        }
        assert.equal(found, edge, `${name} sign at frame ${first + frame}`);
    }
    console.log(`${name} · sign fixed at x=${edge} for all ${count} frames`);
}
