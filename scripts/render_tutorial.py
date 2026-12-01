"""Package the real browser recording and narration into a shareable H.264/AAC MP4."""
import json
from pathlib import Path
import subprocess

root = Path(__file__).resolve().parents[1]
out = root / 'outputs/tutorial'
recording = json.loads((out / 'recording.json').read_text(encoding='utf-8'))
steps = recording['timeline']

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

raw = out / 'orion-tutorial-raw.webm'
raw_seconds = probe(raw)
content_seconds = recording['content_seconds']
preroll = max(0.0, raw_seconds - content_seconds)
inputs = ['-ss', f'{preroll:.3f}', '-i', str(raw)]
filters = ['[0:v]scale=1800:1000,pad=1920:1080:60:0:color=0x0b141c,setsar=1,subtitles=tutorial.ass[v]']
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
