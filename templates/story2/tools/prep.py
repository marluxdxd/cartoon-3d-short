import sys, numpy as np, subprocess, wave, tempfile, os
sr=48000
tmp=tempfile.mktemp(suffix=".wav")
subprocess.run(["ffmpeg","-v","error","-y","-i",sys.argv[1],"-ac","1","-ar",str(sr),"-c:a","pcm_s16le",tmp],check=True)
w=wave.open(tmp); x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768; w.close()
win=int(0.01*sr); n=len(x)//win
rms=np.sqrt((x[:n*win].reshape(n,win)**2).mean(1)); quiet=rms<10**(-40/20)
out=[]; i=0
while i<n:
    j=i; q=quiet[i]
    while j<n and quiet[j]==q: j+=1
    seg=x[i*win:j*win]; L=len(seg)
    if q:
        keep = min(L,int(0.05*sr)) if i==0 else min(L,int(0.3*sr)) if j==n else (L if L<0.22*sr else int(0.1*sr))
        if keep<L: seg=np.concatenate([seg[:keep//2],seg[L-(keep-keep//2):]])
    out.append(seg); i=j
y=(np.clip(np.concatenate(out),-1,1)*32767).astype(np.int16)
w=wave.open(tmp,"wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(y.tobytes()); w.close()
subprocess.run(["ffmpeg","-v","error","-y","-i",tmp,"-af","atempo=1.15","-ar",str(sr),"-c:a","pcm_s16le",sys.argv[2]],check=True)
os.remove(tmp)
