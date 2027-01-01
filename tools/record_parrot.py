# record_parrot.py lines.json outdir [voice key]: the ship's parrot. A free local voice, sped up, roughened and given real squawks.
import json,sys,os,subprocess,numpy as np,wave,ptts
L=json.load(open(sys.argv[1],encoding='utf8')); out=sys.argv[2]
V={'pete':('0zLApsZfVLLNaEGl',1.5,.96),'cap':('xPDpsV3F592srkjA',1.5,.96),'mouse':('40QrMVgAxFiUnP9f',1.4,.96),'grim':('GXaSqMEmOg12OIYb',1.7,1.0)}
v,pitch,tempo=V[sys.argv[3] if len(sys.argv)>3 else 'mouse']
t=ptts.TTS("hf://gradium/phonon-31m-en@8f7a37c94a4c58b04c8287300c53f11d2e208eae",lang="en",quant="q8",voice_catalog="hf://gradium/phonon-voices@0ee17205f254b5abc43b266c8a0f215565c352f7"); rng=np.random.default_rng(7)
def squawk(sr,d=.26,f=1050):
    n=int(sr*d); k=np.linspace(0,1,n); hz=f*(1+.45*np.sin(np.pi*k**.7))*(1+.05*np.sin(2*np.pi*62*k*d)); ph=2*np.pi*np.cumsum(hz)/sr; x=sum(np.sin(ph*h)/h**.8 for h in range(1,7)); x*=.55+.45*np.sign(np.sin(2*np.pi*70*k*d)); x+=rng.normal(0,.5,n); return np.tanh(x*.9)*np.minimum(1,k*18)*(1-k)**.6*.5
for l in L:
    x=np.asarray(t.synth(l['text'].replace('Awk!','').strip(),voice=v),dtype=np.float32); sr=int(t.sample_rate); f=f"{out}/s_{l['id']}"
    hot=np.where(np.abs(x)>.02)[0]; x=x[max(0,hot[0]-300):hot[-1]+900]; x=x/np.abs(x).max()
    w=wave.open(f+'.wav','wb'); w.setparams((1,2,sr,0,'NONE','')); w.writeframes((x*32000).astype('<i2').tobytes()); w.close()
    y=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f+'.wav','-af',f'asetrate={int(sr*pitch)},aresample=44100,atempo={tempo/pitch:.4f}','-f','f32le','-ac','1','-'],capture_output=True,check=True).stdout,dtype=np.float32); k=np.arange(len(y))/44100
    y=y/np.abs(y).max(); y=.84*y+.16*y*np.sign(np.sin(2*np.pi*78*k)); y=np.tanh(y*1.5)*.7 # a syrinx buzzes
    gap=np.zeros(int(44100*.07)); parts=[squawk(44100),gap,y] if l['text'].startswith('Awk!') else [y]
    if l['text'].endswith('Awk!'): parts+=[gap,squawk(44100,.3,1150)]
    z=np.concatenate(parts).astype('<f4'); subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','44100','-ac','1','-i','-','-af','highpass=f=260,equalizer=f=2600:t=q:w=1.1:g=5,lowpass=f=12000,loudnorm=I=-16:TP=-1.5:LRA=7,aresample=44100,apad=pad_dur=0.08','-b:a','64k',f+'.mp3'],input=z.tobytes(),check=True); os.remove(f+'.wav')
print('made',len(L))
