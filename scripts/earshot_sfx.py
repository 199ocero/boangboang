"""Pick sound cues from the open-source earshot bank, choosing by listening with its models.

usage: earshot_sfx.py cues.json out_dir bank_dir
cues.json: [{"prompt": "...", "file": "sfx/abc.wav"}, ...]  ->  prints [{"prompt", "file", "sound", "z"}] for the
cues the bank really matches; the rest are left to the caller.

The bank is made for motion graphics. Story cues are foley, so only physical one-shot families may answer them
(a riser is never a shutter slam, a glitch is never a chain), and only on a clear reading (z >= 2.8).
"""
import json
import os
import sys

from earshot import api

MIN_Z = 2.8
FOLEY = ('fit', 'click', 'pro_click', 'knock', 'tap', 'pro_tap', 'drip', 'toggle', 'mallet', 'notify', 'pro_notify', 'cut_hit', 'impact', 'pro_impact')
TYPING = ('typing_key', 'pro_typing_key', 'pro_typing_run')  # only for cues about keyboards

cues_path, out_dir, bank_dir = sys.argv[1:4]
cues = json.load(open(cues_path))
os.makedirs(bank_dir, exist_ok=True)

# render the whole bank once (cached across episodes); its takes are the candidates
paths = []
for s in api.sfx_list()['sounds']:
    p = os.path.join(bank_dir, s['id'].replace('/', '__') + '.wav')
    if not os.path.exists(p):
        api.sfx_render(s['id'], out=p)
    paths.append(p)

picked = []
family = lambda p: os.path.basename(p).split('__')[0]
for cue in cues:
    typing = any(w in cue['prompt'].lower() for w in ('keyboard', 'typing', 'typed'))
    allowed = [p for p in paths if family(p) in FOLEY or (typing and family(p) in TYPING)]
    best = api.rank(allowed, cue['prompt'], top=1)['results'][0]
    if best['z'] >= MIN_Z and not best.get('near_silent'):
        dest = os.path.join(out_dir, cue['file'])
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        with open(best['path'], 'rb') as src, open(dest, 'wb') as dst:
            dst.write(src.read())
        picked.append({'prompt': cue['prompt'], 'file': cue['file'], 'sound': os.path.basename(best['path'])[:-4].replace('__', '/'), 'z': best['z']})
print(json.dumps(picked))
