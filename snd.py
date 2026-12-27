import wave,numpy as np
F="/mnt/user-data/uploads/6223fbcd-232641__mensageirocs__environment-war-1.wav"
w=wave.open(F);sr=w.getframerate();a=np.frombuffer(w.readframes(w.getnframes()),'<i2').astype(float)/32768
f=np.fft.rfft(a);fr=np.fft.rfftfreq(len(a),1/sr);a=np.fft.irfft(f*np.clip((fr-25)/20,0,1),len(a)) # nothing below what speakers can play
def save(n,x):
    o=wave.open('sounds/'+n,'wb');o.setnchannels(1);o.setsampwidth(2);o.setframerate(sr);o.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes());o.close();print(n,round(len(x)/sr,2),'s peak',round(abs(x).max(),2),'rms dB',round(20*np.log10(np.sqrt((x**2).mean())),1))
b=a[int(2.9*sr):int(12.35*sr)].copy()
k=int(1.6*sr);p=np.pad(b**2,k,mode='reflect');env=np.sqrt(np.convolve(p,np.hanning(2*k+1)/np.hanning(2*k+1).sum(),'valid'))
b*=np.clip(.1/env,.4,4.5) # it fades away toward the end: hold the level steady
n=int(1.6*sr);t=np.linspace(0,np.pi/2,n);loop=b[n:].copy();loop[-n:]=b[-n:]*np.cos(t)+b[:n]*np.sin(t) # the end melts into the beginning
pk=abs(loop).max();loop=np.tanh(loop*1.1)/1.1;save('war_loop.wav',loop)
def cut(s,e,n):
    x=a[int(s*sr):int(e*sr)].copy();q=int(.7*sr);x[-q:]*=np.linspace(1,0,q)**2;x[:40]*=np.linspace(0,1,40);save(n,x*.9/abs(x).max())
cut(0,1.72,'war_blast1.wav');cut(1.74,4.4,'war_blast2.wav')
j=np.concatenate([loop,loop]);m=len(loop);e=lambda i:20*np.log10(np.sqrt((j[i:i+sr//4]**2).mean()))
print('level across the join',[round(e(m+d*sr//4),1) for d in range(-4,4)],'jump at join',abs(j[m]-j[m-1]).round(4),'typical',np.abs(np.diff(loop)).mean().round(4))
