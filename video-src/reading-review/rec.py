# records the missing scenes one at a time, one request every 25 s; stops at the first error (429 included), never retries
import subprocess, sys, os, time
missing = [i for i in range(1, 92) if not os.path.exists(f'wav/s{i:02d}.wav')]
for k, i in enumerate(missing):
    t = time.time(); b = f'wav/s{i:02d}'
    r = subprocess.run([sys.executable, '-B', '../gemini_tts.py', b + '.txt', b + '.tmp'], capture_output=True, text=True, encoding='utf8', errors='replace')
    if r.returncode:
        print('STOPPED at', i, 'code', r.returncode, r.stderr[:400], flush=True); break
    os.replace(b + '.tmp', b + '.wav'); print('ok', i, flush=True)
    if k < len(missing) - 1: time.sleep(max(0, 25 - (time.time() - t)))
print('have', sum(os.path.exists(f'wav/s{i:02d}.wav') for i in range(1, 92)), 'of 91')
