"""Vibi API adapter. Credentials stay in the local environment, never the web bundle."""
from __future__ import annotations

import hashlib
import json
import math
import os
import shutil
import subprocess
import tempfile
from pathlib import Path
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = Path(__file__).resolve().parents[1]

PRESETS = {
    'ORION': {'voice': 'UHS2YO0dX7XwljIvctE7', 'name': 'Vita',
              'settings': {'stability': 0.85, 'similarity_boost': 0.75, 'speed': 0.96}},
    'Chu_Khai': {'voice': '1vQIxPxX4lsNi2g3Z4cF', 'name': 'Quyet Nguyen',
                 'settings': {'stability': 0.6, 'similarity_boost': 0.75, 'speed': 0.96}},
    'May_kho': {'voice': 'Hq7udsaTAvCBrAg8DSP2', 'name': 'Mai Anh',
                'settings': {'stability': 0.9, 'similarity_boost': 0.75, 'speed': 0.98}},
    'Minh': {'voice': 'uJQBnAMc33Lfc8J84XQY', 'name': 'Huy',
             'settings': {'stability': 0.6, 'similarity_boost': 0.75, 'speed': 1.02}},
}


def settings() -> dict[str, str]:
    values: dict[str, str] = {}
    for path in (ROOT / '.env', ROOT / '.env.local'):
        if not path.exists():
            continue
        for line in path.read_text(encoding='utf-8-sig').splitlines():
            key, sep, value = line.strip().partition('=')
            if sep and key.startswith('VIBI_'):
                values[key] = value.strip().strip('\"\'')
    values.update({k: v for k, v in os.environ.items() if k.startswith('VIBI_')})
    return values


def replace_when_available(source: Path, destination: Path) -> None:
    """Windows readers or antivirus may briefly hold an asset during a dev reload."""
    for attempt in range(40):
        try:
            source.replace(destination)
            return
        except PermissionError:
            if attempt == 39:
                raise
            time.sleep(0.25)


class VibiClient:
    def __init__(self) -> None:
        self.env = settings()
        self.key = self.env.get('VIBI_API_KEY', '')
        if not self.key:
            raise RuntimeError('Set VIBI_API_KEY in the root .env.local before generating speech.')
        self.base = self.env.get('VIBI_BASE_URL', 'https://api.vibi.pro').rstrip('/')
        if urllib.parse.urlparse(self.base).scheme != 'https':
            raise ValueError('VIBI_BASE_URL must use HTTPS.')

    def request(self, path: str, payload: dict | None = None) -> object:
        body = None if payload is None else json.dumps(payload, ensure_ascii=False).encode('utf-8')
        request = urllib.request.Request(self.base + path, data=body, headers={
            'xi-api-key': self.key, 'Content-Type': 'application/json',
            'User-Agent': 'ORION-voice-build/1.0',
        })
        # Never retry a POST blindly: the service might already have charged/queued it.
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return json.load(response)
        except urllib.error.HTTPError as exc:
            raise RuntimeError(f'Vibi HTTP {exc.code} at {path.split("?")[0]}') from None

    def synthesize(self, text: str, speaker: str, destination: Path, preset: dict) -> dict:
        provider = self.env.get('VIBI_PROVIDER', 'elevenlabs')
        voice = self.env.get(f'VIBI_VOICE_{speaker.upper()}', preset['voice'])
        payload = {
            'text': text, 'provider': provider,
            'model_id': self.env.get('VIBI_MODEL', 'eleven_v4_turbo'),
            'language_code': 'vi', 'export_transcript': False,
            'voice_settings': preset['settings'],
        }
        signature = hashlib.sha256(json.dumps({'voice': voice, **payload}, sort_keys=True,
                                              ensure_ascii=False).encode()).hexdigest()
        cache = ROOT / 'audio' / 'raw' / 'vibi-cache'
        cache.mkdir(parents=True, exist_ok=True)
        record_path = cache / f'{signature}.json'
        media_path = cache / f'{signature}.mp3'
        record = json.loads(record_path.read_text()) if record_path.exists() else None
        if not record:
            task = self.request('/v1/text-to-speech/' + urllib.parse.quote(voice, safe=''), payload)
            if not isinstance(task, dict) or not task.get('id'):
                raise RuntimeError('Vibi did not return a task id; check history before retrying.')
            record = {'task_id': task['id'], 'signature': signature, 'speaker': speaker,
                      'voice_id': voice, 'model': payload['model_id'], 'provider': provider}
            record_path.write_text(json.dumps(record, indent=2), encoding='utf-8')
        if not media_path.exists():
            deadline = time.monotonic() + 600
            while time.monotonic() < deadline:
                task = self.request('/v1/history/' + urllib.parse.quote(record['task_id'], safe=''))
                if not isinstance(task, dict):
                    raise RuntimeError('Invalid Vibi task response.')
                if task.get('status') == 'failed':
                    raise RuntimeError(f'Vibi task {record["task_id"]} failed; inspect history before retrying.')
                if task.get('status') == 'completed':
                    url = (task.get('result') or {}).get('audio_url') or task.get('audio_url')
                    if not url or urllib.parse.urlparse(url).scheme != 'https':
                        raise RuntimeError('Vibi task has no valid HTTPS audio URL.')
                    # Media can be on a CDN. Do not forward the API key to that host.
                    request = urllib.request.Request(url, headers={'User-Agent': 'ORION-voice-build/1.0'})
                    with urllib.request.urlopen(request, timeout=60) as response:
                        media = response.read()
                    if len(media) < 1000 or media.lstrip().startswith((b'{', b'<')):
                        raise RuntimeError('Vibi returned invalid or empty audio.')
                    media_path.write_bytes(media)
                    break
                time.sleep(2)
            else:
                raise TimeoutError('Vibi synthesis timed out; rerun to resume the saved task.')
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_bytes(media_path.read_bytes())
        return record


def generate(data: dict, only: set[str], publish: bool, dry_run: bool) -> None:
    client = VibiClient()
    selected = {key: item for key, item in data['lines'].items()
                if not only or key in only or item['file'] in only}
    if not selected:
        raise ValueError('No voice clips match --only.')
    if publish and len(selected) != len(data['lines']):
        raise ValueError('--publish requires the complete voice pack, without --only.')
    characters = sum(len(' '.join(item['text'].split())) for item in selected.values())
    model_id = client.env.get('VIBI_MODEL', 'eleven_v4_turbo')
    models = client.request('/v1/models')
    model = next((m for m in models if m['model_id'] == model_id), None)
    if not model or not any(l['language_id'] == 'vi' for l in model.get('languages', [])):
        raise ValueError(f'{model_id} is not a verified Vietnamese TTS model.')
    multiplier = model.get('model_rates', {}).get('character_cost_multiplier', 1)
    estimate = sum(math.ceil(len(' '.join(i['text'].split())) * multiplier)
                   for i in selected.values())
    balance = client.request('/v1/auth/me').get('credit_balance', 0)
    print(f'Vibi {model_id}: {len(selected)} clips, {characters} characters, '
          f'up to approximately {estimate} credits; balance {balance}.', flush=True)
    if dry_run:
        return
    if balance < estimate:
        # Conservative preflight includes cached clips; no surprise partial paid runs.
        raise RuntimeError('Insufficient Vibi credit for the complete selected voice pack.')
    if not shutil.which('ffmpeg') or not shutil.which('ffprobe'):
        raise RuntimeError('ffmpeg and ffprobe must be installed before generating speech.')
    raw = ROOT / 'audio/raw'
    raw.mkdir(parents=True, exist_ok=True)
    manifest = {'engine': 'vibi', 'model': model_id, 'language': 'vi',
                'story_revision': data.get('story_revision', ''), 'clips': {}}
    transcripts = {}
    # Render and validate everything before replacing the playable pack.
    with tempfile.TemporaryDirectory(prefix='vibi-render-', dir=raw) as temp:
        stage = Path(temp)
        for key, item in selected.items():
            fid = item['file']
            if Path(fid).name != fid or '/' in fid or '\\' in fid:
                raise ValueError('Voice clip id must be a plain filename.')
            text = ' '.join(item['text'].split())
            speaker = item.get('speaker', 'ORION')
            preset = PRESETS[speaker]
            print(f'[vibi] {fid} / {speaker} / {preset["name"]}', flush=True)
            media = stage / f'{fid}.mp3'
            record = client.synthesize(text, speaker, media, preset)
            wav = stage / f'{fid}.wav'
            subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error',
                            '-i', str(media), '-af', 'highpass=f=75,lowpass=f=11000,loudnorm=I=-16:TP=-1.5:LRA=11',
                            '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', str(wav)], check=True)
            duration = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries',
                             'format=duration', '-of', 'csv=p=0', str(wav)], text=True).strip())
            if duration < 0.5 or duration > item['max_seconds']:
                raise RuntimeError(f'{fid}: duration {duration:.2f}s outside expected bounds.')
            subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', str(wav),
                            '-ar', '8000', '-ac', '1', '-c:a', 'pcm_s16le',
                            str(stage / f'{fid}.8k.wav')], check=True)
            manifest['clips'][fid] = {**record, 'seconds': round(duration, 3),
                                     'sha256': hashlib.sha256(wav.read_bytes()).hexdigest()}
            transcripts[fid] = {'speaker': {'Chu_Khai': 'KHẢI', 'May_kho': 'LƯU TRỮ',
                                'Minh': 'MINH / BẢN GHI 07/11'}.get(speaker, 'ORION'), 'text': text}
            print(f'  verified {duration:.2f}s', flush=True)
        for fid in manifest['clips']:
            shutil.copyfile(stage / f'{fid}.wav', raw / f'{fid}.wav')
        if publish:
            for fid in manifest['clips']:
                for folder, source in (
                    ('web/public/assets/audio', stage / f'{fid}.wav'),
                    ('audio/asterisk', stage / f'{fid}.8k.wav'),
                    ('asterisk/sounds/escape', stage / f'{fid}.8k.wav'),
                    ('asterisk/sounds/custom', stage / f'{fid}.8k.wav'),
                ):
                    destination = ROOT / folder / f'{fid}.wav'
                    destination.parent.mkdir(parents=True, exist_ok=True)
                    temporary = destination.with_suffix('.wav.tmp')
                    shutil.copyfile(source, temporary)
                    replace_when_available(temporary, destination)
            for filename, content in (('voice-manifest.json', manifest), ('phone-dialogue.json', transcripts)):
                destination = ROOT / 'web/src/data' / filename
                temporary = destination.with_suffix('.json.tmp')
                temporary.write_text(json.dumps(content, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
                replace_when_available(temporary, destination)
            print('Published verified Vibi audio to web and Asterisk sound directories.', flush=True)


if __name__ == '__main__':
    client = VibiClient()
    me = client.request('/v1/auth/me')
    # Only report balance fields, never account details or credentials.
    print('Credit fields:', json.dumps({k: v for k, v in me.items()
          if any(word in k.lower() for word in ('credit', 'balance', 'quota'))}))
    models = client.request('/v1/models')
    print('Models:', json.dumps([{'id': m['model_id'], 'rates': m.get('model_rates')} for m in models]))
    voices = client.request('/v1/shared-voices?page_size=30&required_languages=vi')
    print('Vietnamese voices:', json.dumps([{k: v.get(k) for k in ('voice_id', 'name', 'gender')}
                                           for v in voices.get('voices', [])], ensure_ascii=False))
