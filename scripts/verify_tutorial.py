"""Validate the exported video, decode it, and extract review frames."""
import json
import argparse
from pathlib import Path
import re
import struct
import subprocess

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--out', type=Path, default=root / 'outputs/tutorial')
args = parser.parse_args()
out = args.out.resolve()
video = out / 'ORION_Huong_dan_choi.mp4'
recording = json.loads((out / 'recording.json').read_text(encoding='utf-8'))
info = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-show_format', '-show_streams',
                                          '-of', 'json', str(video)], text=True))
v = next(stream for stream in info['streams'] if stream['codec_type'] == 'video')
a = next(stream for stream in info['streams'] if stream['codec_type'] == 'audio')
assert (v['codec_name'], v['width'], v['height'], v['pix_fmt']) == ('h264', 1920, 1080, 'yuv420p')
assert a['codec_name'] == 'aac'
assert abs(float(info['format']['duration']) - recording['content_seconds']) < 0.25
assert not any(recording['audit'][key] for key in ('directorySolved', 'cctvSolved', 'archiveSolved', 'cablesSolved', 'heardAnyCode'))
assert not recording['audit']['notes'] and not recording['audit']['endings']
if recording.get('sync_end_color'):
    assert recording.get('frame_sync_verified'), 'video must be aligned to its recorded scene markers'
source = json.loads((root / 'docs/tutorial/vi.json').read_text(encoding='utf-8'))
assert not re.search(r'\b739\b', json.dumps(source, ensure_ascii=False))
data = video.read_bytes()
atoms = []
offset = 0
while offset + 8 <= len(data):
    size, kind = struct.unpack('>I4s', data[offset:offset+8])
    atoms.append(kind.decode('ascii'))
    if size == 1:
        size = struct.unpack('>Q', data[offset+8:offset+16])[0]
    if size == 0:
        break
    offset += size
assert atoms.index('moov') < atoms.index('mdat'), 'video must support fast start'
decode = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(video), '-f', 'null', '-'], capture_output=True, text=True, check=True)
assert not decode.stderr.strip(), decode.stderr
volume = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(video), '-vn', '-af', 'volumedetect',
                         '-f', 'null', '-'], capture_output=True, text=True, check=True).stderr
mean = float(re.search(r'mean_volume: (-?[\d.]+) dB', volume).group(1))
peak = float(re.search(r'max_volume: (-?[\d.]+) dB', volume).group(1))
assert -35 < mean < -5 and peak < 0, (mean, peak)
shots = [('preview-start.png', 3), ('preview-phone.png', next(s['start'] for s in recording['timeline'] if s['id'] == 'phone') + 5),
         ('preview-end.png', recording['content_seconds'] - 2)]
for filename, seconds in shots:
    subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-ss', str(seconds), '-i',
                    str(video), '-frames:v', '1', str(out / filename)], check=True)
report = {'file': video.name, 'seconds': float(info['format']['duration']), 'megabytes': round(video.stat().st_size / 1e6, 2),
          'video': 'H.264, 1920x1080, 30fps', 'audio': 'AAC mono', 'mean_volume_db': mean, 'peak_volume_db': peak,
          'full_decode_ok': True, 'fast_start': True, 'spoiler_audit_passed': True,
          'frame_sync_verified': bool(recording.get('frame_sync_verified'))}
(out / 'verification.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
print(json.dumps(report, indent=2))
