import subprocess,wave,numpy as np
U='/mnt/user-data/uploads/'
def load(f,sr):
    d=subprocess.run(['ffmpeg','-v','error','-i',U+f,'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout;return np.frombuffer(d,'<f4').astype(float)
def filt(x,sr,hi=None,lo=25,p=4):
    f=np.fft.rfft(x);fr=np.fft.rfftfreq(len(x),1/sr);g=1/np.sqrt(1+(lo/np.maximum(fr,1e-3))**(2*p))
    if hi:g=g/np.sqrt(1+(fr/hi)**(2*p))
    return np.fft.irfft(f*g,len(x))
def save(n,x,sr,peak=.9,fade=.5):
    q=int(fade*sr);x=x.copy();x[-q:]*=np.linspace(1,0,q)**2;x=x*peak/abs(x).max();o=wave.open('sounds/'+n,'wb');o.setnchannels(1);o.setsampwidth(2);o.setframerate(sr);o.writeframes((x*32767).astype('<i2').tobytes());o.close();print(n,round(len(x)/sr,2),'s rms',round(20*np.log10(np.sqrt((x**2).mean())),1),'onset ms',int(np.argmax(abs(x)>.2)/sr*1000))
g=load('ae28134a-883066__serutonin-deprivd__an-m1-garand-being-shot-once-in-the-woods-one-take.wav',32000);i=max(0,np.argmax(abs(g)>.1)-60);save('gun_rifle.wav',filt(g,32000)[i:i+int(1.5*32000)],32000,fade=.7)
b=load('19f03a18-883125__smillandwelson__m1a1-open-bolt-close-2.mp3',44100);save('gun_bolt.wav',b[int(.012*44100):int(.088*44100)],44100,.8,.01)
t=load('a25fdfba-233068__newciv1__loud-tiger-ii-audio-test.wav',22050);sr=22050
on=lambda s:int(s*sr)
save('tank_shot1.wav',filt(t,sr)[on(6.63):on(9.1)],sr,fade=1.2);save('tank_shot2.wav',filt(t,sr)[on(10.76):on(13.2)],sr,fade=1.2)
save('tank_boom.wav',filt(filt(t,sr,1500),sr,1700)[on(16.17):on(19.5)],sr,fade=1.9)
