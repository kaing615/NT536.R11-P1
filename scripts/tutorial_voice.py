"""Produce only the tutorial narration. Reuses the Vibi task cache on reruns."""
import json
import math
from pathlib import Path
import subprocess

from vibi_tts import VibiClient, PRESETS

root = Path(__file__).resolve().parents[1]
script = json.loads((root / 'docs/tutorial/vi.json').read_text(encoding='utf-8'))
out = root / 'outputs/tutorial'
out.mkdir(parents=True, exist_ok=True)
client = VibiClient()
estimate = sum(math.ceil(len(segment['text']) * 0.5) for segment in script['segments'])
balance = client.request('/v1/auth/me').get('credit_balance', 0)
print(f'Tutorial narration: {len(script["segments"])} segments, approximately {estimate} credits; balance {balance}.', flush=True)
if balance < estimate and not (out / 'timings.json').exists():
    raise SystemExit('Not enough credit for the tutorial narration.')
timings = []
for segment in script['segments']:
    mp3 = out / f'{segment["id"]}.mp3'
    print('Narration:', segment['id'], flush=True)
    record = client.synthesize(segment['text'], 'Tutorial', mp3, PRESETS['Minh'])
    seconds = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries',
                    'format=duration', '-of', 'csv=p=0', str(mp3)], text=True).strip())
    timings.append({**segment, 'voice_seconds': seconds, 'duration': max(seconds + 2.0, 10.0),
                    'audio': str(mp3), 'task_id': record['task_id']})
    print(f'  {seconds:.2f}s', flush=True)
(out / 'timings.json').write_text(json.dumps(timings, ensure_ascii=False, indent=2), encoding='utf-8')
print('Narration and timings ready.', flush=True)
