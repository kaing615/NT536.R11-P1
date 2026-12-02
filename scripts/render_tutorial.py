"""Package the real browser recording and narration into a shareable H.264/AAC MP4."""
import json
import argparse
from pathlib import Path
import subprocess

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--out', type=Path, default=root / 'outputs/tutorial')
args = parser.parse_args()
out = args.out.resolve()
recording = json.loads((out / 'recording.json').read_text(encoding='utf-8'))
steps = recording['timeline']
raw = out / 'orion-tutorial-raw.webm'

def align_frames():
    """Read the corner slate from encoded frames, never infer sync from total duration."""
    colors = [s['syncColor'] for s in steps] + [recording['sync_end_color']]
    palette = [tuple(bytes.fromhex(color[1:])) for color in colors]
    pixels = subprocess.check_output(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-i', str(raw),
             '-vf', 'fps=25,crop=8:8:4:4,scale=1:1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
    marks = []
    target = 0
    streak = 0
    for frame in range(len(pixels) // 3):
        rgb = pixels[frame*3:frame*3+3]
        distance = sum((value - reference)**2 for value, reference in zip(rgb, palette[target]))
        streak = streak + 1 if distance < 1800 else 0
        if streak >= 3:
            marks.append((frame - 2) / 25)
            target += 1
            streak = 0
            if target == len(palette):
                break
    assert len(marks) == len(palette), f'Missing sync slates: {len(marks)}/{len(palette)}'
    for i, step in enumerate(steps):
        step.setdefault('wall_start', step['start'])
        step.setdefault('wall_duration', step['duration'])
        step['start'] = marks[i] - marks[0]
        step['duration'] = marks[i+1] - marks[i]
        assert step['duration'] > step['voice_seconds'] + .5, f'Narration would be cut off: {step["id"]}'
    recording['video_preroll_seconds'] = marks[0]
    recording['content_seconds'] = marks[-1] - marks[0]
    recording['frame_sync_verified'] = True
    (out / 'recording.json').write_text(json.dumps(recording, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'Located {len(marks)} sync slates; content starts at {marks[0]:.2f}s.', flush=True)

if recording.get('sync_end_color'):
    align_frames()

def probe(path):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                 '-of', 'csv=p=0', str(path)], text=True).strip())

def stamp(seconds, srt=False):
    if srt:
        milliseconds = round(seconds * 1000)
        return f'{milliseconds // 3600000:02}:{milliseconds // 60000 % 60:02}:{milliseconds // 1000 % 60:02},{milliseconds % 1000:03}'
    centiseconds = round(seconds * 100)
    return f'{centiseconds // 360000}:{centiseconds // 6000 % 60:02}:{centiseconds // 100 % 60:02}.{centiseconds % 100:02}'

ass = ['[Script Info]', 'ScriptType: v4.00+', 'PlayResX: 1920', 'PlayResY: 1080', 'WrapStyle: 2',
       '[V4+ Styles]', 'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
       'Style: Default,Arial,26,&H00F4F4F4,&H00FFFFFF,&H00101820,&H00101820,0,0,0,0,100,100,0,0,1,0,0,2,90,90,9,1',
       '[Events]', 'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text']
srt = []
for index, step in enumerate(steps):
    start = step['start']
    end = start + step['duration']
    caption = step['caption'].replace('\n', '\\N')
    ass.append(f'Dialogue: 0,{stamp(start)},{stamp(end)},Default,,0,0,0,,{caption}')
    srt.append(f'{index + 1}\n{stamp(start, True)} --> {stamp(end, True)}\n{step["caption"]}\n')
(out / 'tutorial.ass').write_text('\n'.join(ass) + '\n', encoding='utf-8-sig')
(out / 'ORION_Huong_dan_choi.srt').write_text('\n'.join(srt), encoding='utf-8-sig')

raw_seconds = probe(raw)
content_seconds = recording['content_seconds']
preroll = recording.get('video_preroll_seconds', max(0.0, raw_seconds - content_seconds))
inputs = ['-ss', f'{preroll:.3f}', '-i', str(raw)]
slate_mask = 'drawbox=x=0:y=0:w=16:h=16:color=0x111e25:t=fill,' if recording.get('sync_end_color') else ''
filters = [f'[0:v]{slate_mask}scale=1800:1000,pad=1920:1080:60:0:color=0x0b141c,setsar=1,subtitles=tutorial.ass[v]']
for i, step in enumerate(steps):
    inputs += ['-i', step['audio']]
    filters.append(f'[{i+1}:a]aresample=48000,adelay=400:all=1,apad,atrim=duration={step["duration"]:.6f},asetpts=PTS-STARTPTS[a{i}]')
filters.append(''.join(f'[a{i}]' for i in range(len(steps))) + f'concat=n={len(steps)}:v=0:a=1,loudnorm=I=-16:TP=-1.5:LRA=9[a]')
target = out / 'ORION_Huong_dan_choi.mp4'
command = ['ffmpeg', '-y', '-hide_banner', '-loglevel', 'warning', *inputs,
           '-filter_complex', ';'.join(filters), '-map', '[v]', '-map', '[a]',
           '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-r', '30', '-pix_fmt', 'yuv420p',
           '-c:a', 'aac', '-b:a', '128k', '-ac', '1', '-movflags', '+faststart',
           '-t', f'{content_seconds:.3f}', str(target)]
print(f'Rendering {content_seconds:.1f}s, 1920x1080; trimming {preroll:.2f}s startup.', flush=True)
subprocess.run(command, cwd=out, check=True)
print('Ready:', target, flush=True)
