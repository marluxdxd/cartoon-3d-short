import json, sys
from faster_whisper import WhisperModel
m = WhisperModel("small.en", device="cpu", compute_type="int8")
import wave, numpy as np
w_=wave.open("voice/v48.wav"); a=np.frombuffer(w_.readframes(w_.getnframes()),np.int16).astype(np.float32)/32768
import subprocess
segs, _ = m.transcribe(a[::3].copy(), word_timestamps=True, language="en", beam_size=5)
words = [{"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)} for s in segs for w in s.words]
json.dump(words, open(sys.argv[2], "w"), indent=0)
print(len(words), "words"); print(" ".join(f"{w['w']}@{w['s']}" for w in words))
