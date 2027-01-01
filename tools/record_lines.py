# record_lines.py lines.json outdir [id,id]: bonds.js lines as [{id,text,who}], free local voices
import json,sys,os,subprocess,time,numpy as np,wave,ptts
out=sys.argv[2]; L=json.load(open(sys.argv[1],encoding='utf8')); only=sys.argv[3] if len(sys.argv)>3 else ''
V={'wr':('qIxlZ7Ei8KvWlyQH',.8,1.0),'wq':('nOykTmcH9ydsGGIc',1.1,1.14),'bq':('gfP44RlHwr2kEwk7',1.12,1.0),'wk!':('xPDpsV3F592srkjA',1.0,1.0),'wa':('lX3LavMNdlIbgEHH',1.0,1.08),'wb':('cYtsRSxV5q9IMehn',.94,1.04),'wc':('m9MxpY6IUGXtWp76',.96,.98),'wd':('GXaSqMEmOg12OIYb',1.0,1.1),'we':('X6NceqF285Gr04gb',.97,1.0),'wf':('Zn7g6NxLqXlJb7Qi',1.08,1.02),'wg':('_6Aslh2DxfmnRLmP',.9,1.1),'wh':('dME3IWyZBvmh1n1q',.84,1.06),
'ba':('y2eiKxtQo2B67deU',1,1.03),'bb':('gSgG5Tor0GPEnqzC',1,1.08),'bc':('JOW0vchyswkQUMDS',1.07,1.1),'bd':('zUCxzrOrugTSis03',.88,1.0),'be':('40QrMVgAxFiUnP9f',1.06,1.0),'bf':('YyKcxPG7iIgS3jsK',1,1.0),'bg':('uem82D50GRv2Dwma',.93,1.0),'bh':('0zLApsZfVLLNaEGl',1,1.02)}
t=ptts.TTS("hf://gradium/phonon-31m-en@8f7a37c94a4c58b04c8287300c53f11d2e208eae",lang="en",quant="q8",voice_catalog="hf://gradium/phonon-voices@0ee17205f254b5abc43b266c8a0f215565c352f7")
T=time.time(); n=0
for l in L:
    who=l['who']; who='wk!' if who=='wk' else who
    if who not in V: continue
    f=f"{out}/s_{l['id']}"
    if only and l['id'] not in only.split(','): continue
    if os.path.exists(f+'.mp3') and not only: continue
    v,pitch,tempo=V[who]; x=np.asarray(t.synth(l['text'],voice=v),dtype=np.float32); sr=int(t.sample_rate)
    w=wave.open(f+'.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes()); w.close()
    af=f"asetrate={int(sr*pitch)},aresample={sr},atempo={tempo/pitch:.4f},silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=7,aresample=44100,apad=pad_dur=0.08"
    subprocess.run(['ffmpeg','-v','error','-y','-i',f+'.wav','-af',af,'-ac','1','-b:a','64k',f+'.mp3'],check=True); n+=1
print('made',n,'in',round(time.time()-T),'s')
