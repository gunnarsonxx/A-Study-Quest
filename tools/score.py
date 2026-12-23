# The darker score. Each piece = sections of layers over a chord line. Layers marked ! go to a second file, the
# "intensity" stem, which the game fades in over the first. usage: python3 score.py [piece...]
import tempfile,mido,subprocess,sys,os,re,random,wave
import numpy as np
T=480;SF='/usr/share/sounds/sf2/FluidR3_GM.sf2';HERE=os.path.dirname(os.path.abspath(__file__));OUT=HERE+'/../audio';TMP=os.environ.get('TMPM',tempfile.gettempdir())
N=dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11);SR=44100
def n(s):
    m=re.match(r'([A-G])([#b]?)(-?\d)',s);return N[m[1]]+{'#':1,'b':-1,'':0}[m[2]]+12*(int(m[3])+1)
CH={'':[0,4,7],'m':[0,3,7],'7':[0,4,7,10],'dim':[0,3,6]}
def pcs(s):
    m=re.match(r'([A-G][#b]?)(.*)',s);r=n(m[1]+'0')%12;return r,[(r+i)%12 for i in CH[m[2]]]
def win(s,lo): # chord tones inside one octave from lo: smooth voice leading for free
    return sorted(lo+(p-lo)%12 for p in pcs(s)[1])
def root(s,lo=28):return lo+(pcs(s)[0]-lo)%12
#        program volume pan reverb
INS=dict(vln=(48,96,44,70),vla=(48,92,70,62),slow=(49,96,54,90),trem=(44,84,60,80),cel=(42,104,74,80),solo=(40,84,50,95),bas=(43,108,70,55),choir=(52,100,64,105),horn=(60,108,42,90),bone=(57,104,78,80),brass=(61,104,68,80),tuba=(58,110,66,70),organ=(19,58,64,100),timp=(47,122,60,85),taiko=(116,122,66,75),bell=(14,84,84,110),piano=(0,86,56,85),harp=(46,84,84,85),oboe=(68,76,50,90),clar=(71,80,54,85),pizz=(45,96,72,65),rise=(119,92,64,100),tick=(115,70,80,60),bassoon=(70,90,76,75),kit=(48,112,64,80))
class Song:
    def __init__(s,bpm):s.bpm=bpm;s.ev=[];s.ch={};s.cc=[]
    def c(s,name,stem=0):
        k=(name,stem)
        if k not in s.ch:
            if name=='kit':s.ch[k]=9
            else:
                u=[v for (a,b),v in s.ch.items() if b==stem and v!=9];i=len(u);s.ch[k]=i+(i>=9)
        return k
    def note(s,k,p,t,d,v):
        j=random.uniform(-.012,.012);s.ev.append((max(0,t+j),d,k,int(p),max(1,min(127,int(v+random.uniform(-5,5))))))
    def swell(s,k,t,d,a,b,back=False):
        m=16
        for i in range(m+1):
            u=i/m;x=(a+(b-a)*(1-abs(2*u-1))) if back else a+(b-a)*u;s.cc.append((t+d*u*.995,k,int(x)))
    def mel(s,name,txt,t,v,tr=0,stem=0,leg=.98):
        k=s.c(name,stem);d=1;t0=t
        for w in txt.split():
            if w=='|':continue
            a=w.split(':');d=float(a[1]) if len(a)>1 else d
            if a[0]!='r':
                for q in a[0].split('+'):s.note(k,n(q)+tr,t,d*leg,v+(6 if (t-t0)%4<.1 else 0)+(4 if d>=2 else 0))
                if d>=2 and name in('horn','brass','solo','cel','vln','bone','choir','oboe','clar'):s.swell(k,t,d,86,122,True)
                else:s.cc.append((t,k,108))
            t+=d
        return t
    def wav(s,name,stem,beats):
        mf=mido.MidiFile(ticks_per_beat=T);tr=mido.MidiTrack();mf.tracks.append(tr);tr.append(mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(s.bpm)));E=[]
        for (nm,b),c in s.ch.items():
            if b!=stem:continue
            p,v,pa,r=INS[nm]
            tr+=[mido.Message('program_change',channel=c,program=p)]+[mido.Message('control_change',channel=c,control=a,value=x) for a,x in((7,v),(10,pa),(91,min(127,r)),(11,110))]
        for t,d,k,p,v in s.ev:
            if k[1]==stem:c=s.ch[k];E+=[(int(t*T),2,mido.Message('note_on',channel=c,note=p,velocity=v)),(int((t+d)*T),0,mido.Message('note_off',channel=c,note=p))]
        for t,k,x in s.cc:
            if k[1]==stem:E.append((int(t*T),1,mido.Message('control_change',channel=s.ch[k],control=11,value=max(1,min(127,x)))))
        if not E:return None
        last=0
        for t,_,m in sorted(E,key=lambda e:e[:2]):m.time=max(0,t-last);last=max(last,t);tr.append(m)
        tr.append(mido.Message('control_change',channel=0,control=91,value=60,time=int(6*s.bpm/60*T)));mid=f'{TMP}/{name}{stem}.mid';wv=mid[:-3]+'wav';mf.save(mid)
        subprocess.run(['fluidsynth','-ni','-q','-g','.35','-r',str(SR),'-o','synth.reverb.active=1','-o','synth.polyphony=512','-o','synth.reverb.room-size=0.9','-o','synth.reverb.damp=0.35','-o','synth.reverb.width=1','-o','synth.reverb.level=0.75','-F',wv,SF,mid],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        w=wave.open(wv);a=np.frombuffer(w.readframes(w.getnframes()),np.int16).reshape(-1,2)/32768.;w.close();os.remove(wv);os.remove(mid);return a
    def render(s,name,beats,loop=True):
        L=int(round(beats*60/s.bpm*SR));P=[]
        for st in(0,1):
            a=s.wav(name,st,beats)
            if a is None:continue
            if loop:
                b=np.zeros((L,2))
                for k in range(0,len(a),L):q=a[k:k+L];b[:len(q)]+=q
            else:
                b=np.zeros((L,2));q=a[:L];b[:len(q)]=q;b*=np.clip((L-np.arange(L))/(SR*2.5),0,1)[:,None]
            P.append(b)
        # one level for both stems: loud, gently limited, equal between pieces
        tot=sum(P);g=.17/np.sqrt((P[0]**2).mean());g=min(g,1.5/np.abs(tot).max())
        for i,b in enumerate(P):
            b=np.tanh(b*g*1.1)/1.1*.93;m=int(.25*SR)
            if loop:b=np.concatenate([b[-m:],b,b[:m]])
            f=name+('_i' if i else '');wv=f'{TMP}/{f}.wav';w=wave.open(wv,'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((b*32000).astype(np.int16).tobytes());w.close()
            subprocess.run(['ffmpeg','-y','-loglevel','error','-i',wv,'-af','equalizer=f=280:t=q:w=1:g=-2,equalizer=f=3200:t=q:w=0.8:g=5,treble=g=5:f=5500','-b:a','96k',f'{OUT}/{f}.mp3'],check=True);os.remove(wv)
            print(f,'L',round(L/SR,3),'rms',round(float(np.sqrt((b**2).mean())),3),'peak',round(float(np.abs(b).max()),2),os.path.getsize(f'{OUT}/{f}.mp3')//1024,'KB',flush=True)
# ---- layers: f(song, stem, chords, t0, beats per bar, velocity)
def each(P,t,b):
    for i,x in enumerate(P):yield i,x,t+i*b
def L_drone(s,k,P,t,b,v):
    c=s.c('bas',k);
    for i,x,u in each(P,t,b):s.note(c,root(x),u,b*1.02,v);s.note(c,root(x)+12,u,b*1.02,v-14)
def L_pad(s,k,P,t,b,v,nm='slow',lo=55):
    c=s.c(nm,k)
    for i,x,u in each(P,t,b):
        for p in win(x,lo):s.note(c,p,u,b*1.03,v)
        s.swell(c,u,b,78,116,True)
def L_low(s,k,P,t,b,v):L_pad(s,k,P,t,b,v,'slow',43)
def L_trem(s,k,P,t,b,v):
    c=s.c('trem',k)
    for i,x,u in each(P,t,b):
        for p in win(x,67)[:3]:s.note(c,p,u,b*1.02,v)
    for j in range(0,len(P),4):s.swell(c,t+j*b,4*b,60,122)
def L_choir(s,k,P,t,b,v):
    c=s.c('choir',k)
    for i,x,u in each(P,t,b):
        for p in win(x,60)+[win(x,48)[0]]:s.note(c,p,u,b*1.03,v)
        s.swell(c,u,b,84,122,True)
def L_organ(s,k,P,t,b,v):L_pad(s,k,P,t,b,v,'organ',48)
def L_brass(s,k,P,t,b,v):
    c=s.c('bone',k);d=s.c('tuba',k)
    for i,x,u in each(P,t,b):
        for p in win(x,46):s.note(c,p,u,b*.97,v)
        s.note(d,root(x),u,b*.97,v);s.swell(c,u,b,66,124);s.swell(d,u,b,80,124)
def L_braam(s,k,P,t,b,v):
    for i,x,u in each(P,t,b):
        if i%2:continue
        for nm in('bone','tuba'):
            c=s.c(nm,k)
            for p in((root(x),root(x)+12) if nm=='tuba' else (root(x)+12,root(x)+19)):s.note(c,p,u,b*1.4,v)
            s.swell(c,u,.5,60,127);s.swell(c,u+.5,b*1.4-.5,127,50)
def L_stab(s,k,P,t,b,v):
    c=s.c('brass',k)
    for i,x,u in each(P,t,b):
        for a in((0,1.5,3) if i%2==0 else (0,1.5,2.5,3)):
            if a<b:
                for p in win(x,53):s.note(c,p,u+a,.38,v)
def ost(nm,fig,step,lo):
    def f(s,k,P,t,b,v):
        c=s.c(nm,k)
        for i,x,u in each(P,t,b):
            w=win(x,lo);r=lo+(pcs(x)[0]-lo)%12;S=[r-12 if r-12>=36 else r,r]+[p for p in w if p!=r]+[r+12]
            for j in range(int(round(b/step))):
                q=fig[j%len(fig)]
                if q>=0:s.note(c,S[min(q,len(S)-1)],u+j*step,step*.82,v+(14 if j%len(fig)==0 else 0))
    return f
L_ost=ost('vla',(1,1,2,1,3,1,2,1),.5,48);L_ost16=ost('vla',(1,1,2,1,3,1,2,1,4,1,3,1,2,1,3,2),.25,48);L_gal=ost('vla',(1,-1,1,1,2,-1,1,1,3,-1,1,1,2,1,1,1),.25,48)
L_332=ost('vla',(1,2,3,1,2,3,1,4),.5,48);L_cello=ost('bas',(1,1,1,1,1,1,1,1),.5,36);L_pno=ost('piano',(0,1,2,3,4,3,2,1),.5,45);L_pno3=ost('piano',(0,2,3,4,3,2),.5,45);L_pizz=ost('pizz',(1,-1,2,1,-1,3,2,-1),.5,48);L_waltz=ost('bas',(1,-1,1),1,36)
def L_harp(s,k,P,t,b,v):ost('harp',(0,1,2,3,4,3,2,3),.5,50)(s,k,P,t,b,v)
def L_taiko(s,k,P,t,b,v):
    c=s.c('taiko',k);kt=s.c('kit',k)
    for i,x,u in each(P,t,b):
        for a,q in((0,1),(1.5,.72),(2,.6),(2.5,.86),(3.5,.8)) if i%4<3 else ((0,1),(.75,.7),(1.5,.85),(2,.7),(2.5,.8),(3,.92),(3.25,.8),(3.5,.95),(3.75,.85)):
            if a<b:s.note(c,45 if q>.9 else 50,u+a,.6,v*q)
        s.note(kt,36,u,1,v)
def L_deep(s,k,P,t,b,v): # slow heartbeat
    c=s.c('taiko',k);d=s.c('timp',k)
    for i,x,u in each(P,t,b):s.note(c,43,u,1,v);s.note(c,43,u+.75,1,v*.7);s.note(d,root(x,36),u,1,v*.8)
def L_timp(s,k,P,t,b,v):
    c=s.c('timp',k)
    for i,x,u in each(P,t,b):
        r=root(x,36);s.note(c,r,u,1,v);s.note(c,r,u+b-1,.4,v*.75);s.note(c,r,u+b-.5,.4,v*.85)
def L_march(s,k,P,t,b,v):
    c=s.c('kit',k)
    for i,x,u in each(P,t,b):
        for a,q in((0,.8),(.5,.4),(.75,.5),(1,.8),(1.5,.45),(1.75,.5),(2,.85),(2.5,.45),(2.75,.55),(3,.8),(3.25,.55),(3.5,.65),(3.75,.75)):
            if a<b:s.note(c,38,u+a,.2,v*q)
def L_bell(s,k,P,t,b,v):
    c=s.c('bell',k)
    for i,x,u in each(P,t,b):
        if i%2==0:s.note(c,root(x,53),u,b*2,v)
def L_tick(s,k,P,t,b,v):
    c=s.c('tick',k)
    for i,x,u in each(P,t,b):
        for a in range(int(b*2)):s.note(c,76 if a%2==0 else 71,u+a*.5,.2,v if a%2==0 else v*.6)
def L_crash(s,k,P,t,b,v):
    c=s.c('kit',k);s.note(c,49,t,4,v);s.note(c,57,t,4,v*.8);s.note(c,35,t,2,v)
def L_rise(s,k,P,t,b,v): # last two bars: timpani roll and cymbal swell into what follows
    e=t+len(P)*b;c=s.c('timp',k);r=root(P[-1],36);m=int(b*2*4)
    for i in range(m):s.note(c,r,e-b*2+i*.25,.25,v*(.3+.7*i/m))
    s.note(s.c('rise',k),60,e-3,3,v)
def piece(name,bpm,secs,b=4,loop=True):
    s=Song(bpm);t=0
    for ch_,layers,mels in secs:
        P=ch_.split()
        for q in layers.split():
            k=q[0]=='!';q=q.lstrip('!');nm,v=q.split('=');globals()['L_'+nm](s,int(k),P,t,b,float(v))
        for m in mels:
            k=m[0][0]=='!';e=s.mel(m[0].lstrip('!'),m[1],t,m[2],m[3] if len(m)>3 else 0,int(k))
            if abs(e-t-len(P)*b)>.02:print('LENGTH',name,m[0],e-t,len(P)*b)
        t+=len(P)*b
    s.render(name,t,loop)
# ---- the pieces. The theme "1 5 5 | b6 5 b3" returns in most of them.
def title():
    th='D5:1.5 A5:.5 A5:2 | Bb5:1.5 A5:.5 F5:2 | G5:1 A5 Bb5 D6 | C#6:2 A5 | D6:1.5 C6:.5 A5:1 F5 | C6:2 A5:1 F5 | G5:1 Bb5 Eb6 D6 | C#6:3 r:1'
    hn='D4:1.5 A4:.5 A4:2 | Bb4:1.5 A4:.5 F4:2 | A4:1 C5 F5 C5 | E4:2 G4:1 C5 | Bb4:1.5 A4:.5 G4:1 D4 | F4:2 A4 | G4:1 Bb4 Eb5 D5 | C#5:3 r:1'
    piece('title',72,[('Dm Dm Bb Gm Dm Eb Gm A','drone=70 low=52 bell=74 deep=62 rise=80',[('cel','r:4 | D3:1.5 A3:.5 A3:2 | Bb3:1.5 A3:.5 F3:2 | G3:1 A3 Bb3 D4 | A3:3 F3:1 | G3:1.5 Bb3:.5 Eb4:2 | D4:1 C4 Bb3 G3 | A3:3 C#3:1',96)]),
     ('Dm Bb F C Gm Dm Eb A','drone=76 ost=74 pad=60 choir=62 deep=88 crash=70 rise=100',[('horn',hn,98)]),
     ('Dm Bb Gm A Dm F Eb A','drone=88 ost16=80 choir=88 brass=84 taiko=104 timp=96 bell=82 crash=112',[('vln',th,104),('brass',th,100,-12),('horn',th,96,-12)])])
def road():
    a='G3:1.5 D4:.5 D4:2 | r:1 D4 C4 Bb3 | Eb4:1.5 D4:.5 Bb3:2 | A3:3 D3:1 | G3:1 Bb3 D4 G4 | F4:2 D4 | Eb4:1 D4 C4 G4 | F#4:3 r:1'
    c='G4:1.5 D5:.5 D5:2 | Eb5:1.5 D5:.5 Bb4:2 | C5:1 D5 Eb5 G5 | F#5:2 D5 | G5:1.5 F5:.5 D5:1 Bb4 | F5:2 D5 | Eb5:1 C5 Ab4 C5 | D5:3 r:1'
    piece('road',84,[('Gm Gm Eb D Gm Bb Cm D','drone=72 gal=64 low=48 deep=74',[('horn',a,92)]),
     ('Eb F Gm Bb Cm Gm Ab D','drone=76 gal=70 pad=62 march=50 timp=74 rise=92',[('vln','G4:2 Bb4:1 Eb5 | D5:1.5 C5:.5 A4:2 | Bb4:1 D5 G5 F5 | D5:3 Bb4:1 | C5:1 Eb5 G5 Eb5 | D5:2 Bb4 | C5:1.5 Bb4:.5 Ab4:1 C5 | A4:3 r:1',94)]),
     ('Gm Eb Cm D Gm Bb Ab D','drone=84 gal=78 choir=78 brass=74 taiko=92 march=62 crash=98',[('vln',c,98),('brass',c,90),('horn',c,90,-12)])])
def ashes():
    piece('ashes',96,[('Bm Bm G F# Bm D Em F# Bm G Em C F# F# Bm Bm','waltz=74 pno3=62 low=48 bell=60',[('solo','F#4:2 B4:1 | D5:2 C#5:1 | B4:2 G4:1 | A#4:3 | B4:2 D5:1 | F#5:2 E5:1 | G5:1 F#5 E5 | C#5:3 | D5:2 F#5:1 | G5:2 D5:1 | B4:1 E5 G5 | C5:2 E5:1 | F#5:2 E5:1 | C#5:2 A#4:1 | B4:3 | r:3',90)]),
     ('G A F#m Bm G Em F# F# Bm A G F# Em C F# F#7','drone=80 pno3=70 trem=62 choir=78 brass=70 timp=88 crash=92 rise=80',[('horn','D4:2 B3:1 | E4:2 A4:1 | F#4:3 | D4:2 F#4:1 | G4:1 B4 D5 | E5:2 B4:1 | C#5:3 | A#4:3 | B4:2 F#5:1 | E5:2 C#5:1 | D5:2 B4:1 | C#5:2 A#4:1 | G4:1 B4 E5 | G5:2 E5:1 | F#5:3 | r:3',102),('vln','D4:2 B3:1 | E4:2 A4:1 | F#4:3 | D4:2 F#4:1 | G4:1 B4 D5 | E5:2 B4:1 | C#5:3 | A#4:3 | B4:2 F#5:1 | E5:2 C#5:1 | D5:2 B4:1 | C#5:2 A#4:1 | G4:1 B4 E5 | G5:2 E5:1 | F#5:3 | r:3',92,12)])],b=3)
def omen():
    piece('omen',66,[('Fm Fm Gb Fm Db Bbm Gb C','drone=80 low=54 bell=80 deep=78 choir=50 trem=40',[('cel','F3:1.5 C4:.5 C4:2 | Db4:1 C4 Ab3 F3 | Gb3:2 Bb3:1 Db4 | C4:4 | Ab3:1.5 Db4:.5 F4:2 | F4:1 Db4 Bb3 F3 | Gb3:2 Db4:1 Bb3 | G3:3 r:1',100)]),
     ('Fm Db Ab Eb Bbm Fm Gb C','drone=84 ost=66 choir=86 organ=54 braam=92 deep=98 bell=80 crash=92 rise=96',[('horn','C4:2 F4:1 Ab4 | Ab4:1.5 F4:.5 Db4:2 | C4:1 Eb4 Ab4 C5 | Bb4:3 G4:1 | F4:1 Bb4 Db5 F5 | C5:2 Ab4 | Bb4:1.5 Db5:.5 Gb5:2 | E5:3 r:1',104)])])
def vigil():
    piece('vigil',66,[('Am Am F Dm Am C Dm E','drone=60 pno=54 low=42 !trem=50 !deep=84 !cello=66',[('cel','r:4 | A3:1.5 E4:.5 E4:2 | F4:1.5 E4:.5 C4:2 | D4:3 A3:1 | C4:2 E4 | G4:2 E4 | F4:1 E4 D4 F4 | E4:4',80)]),
     ('F G Em Am Dm F Bb E','drone=62 pno=56 low=46 choir=40 !trem=58 !deep=92 !cello=72 !braam=74',[('solo','A4:2 C5 | B4:3 D5:1 | B4:2 G4 | C5:3 A4:1 | D5:2 F5 | E5:1 C5 A4 C5 | D5:2 Bb4 | B4:4',70)])])
def cipher():
    a='r:4 | E4:.5 G4 B4:1 A4 F#4 | G4:2 E4 | C5:1 B4 A4 E4 | G4:3 r:1 | A4:1 C5 F5 C5 | B4:2 G4 | F#4:3 D#4:1'
    piece('cipher',92,[('Em Em C Am Em F Em B','pizz=66 drone=56 tick=34 !ost16=58 !deep=78',[('clar',a,78)]),
     ('Am Em C B Am C F B','pizz=70 drone=58 low=46 tick=34 !ost16=64 !deep=84 !trem=50',[('cel','E4:2 A4:1 C5 | B4:3 G4:1 | E4:1 G4 C5 E5 | D#5:2 B4 | C5:2 E5:1 A4 | G4:2 C5 | A4:1 F4 A4 C5 | B4:4',84,-12)]),
     ('Em C Am B Em F Em B','pizz=70 pno=50 drone=62 low=50 choir=40 tick=34 !ost16=70 !taiko=76 !braam=76',[('bassoon','E3:1.5 B3:.5 B3:2 | C4:1.5 B3:.5 G3:2 | A3:1 B3 C4 E4 | D#4:3 B3:1 | E4:2 B3 | A3:1 C4 F4 C4 | B3:2 G3 | F#3:3 r:1',88)])])
def nocturne():
    piece('nocturne',58,[('Cm Ab Fm G Cm Eb Db G','pno=56 drone=58 low=40 !cello=62 !deep=80 !trem=46',[('solo','G4:2 C5:1 Eb5 | D5:1.5 C5:.5 Ab4:2 | F4:1 Ab4 C5 F5 | B4:3 G4:1 | Eb5:2 D5:1 C5 | Bb4:2 G4 | Ab4:1 F4 Db5 C5 | B4:4',74)]),
     ('Ab Bb Gm Cm Fm Db G G7','pno=58 drone=62 pad=44 choir=42 !cello=70 !deep=90 !trem=56 !braam=74',[('cel','C5:3 Eb5:1 | D5:2 F5 | Bb4:2 D5 | Eb5:3 C5:1 | Ab4:1 C5 F5 Ab5 | F5:2 Db5 | D5:4 | B4:3 r:1',88,-12)])])
def hunt():
    c='E5:1.5 B5:.5 B5:2 | C6:1.5 B5:.5 G5:2 | A5:1 B5 C6 E6 | D#6:2 B5 | B5:1.5 G5:.5 E5:2 | F5:1 A5 C6 A5 | B5:1 G5 E5 G5 | F#5:3 r:1'
    piece('hunt',150,[('Em Em C B Em G Am B','cello=84 ost=80 taiko=98 stab=78 crash=98 !choir=84 !march=72 !timp=98',[('vln','E4:1.5 B4:.5 B4:2 | C5:1 B4 G4 E4 | C5:2 E5:1 G5 | F#5:2 D#5 | E5:1.5 D5:.5 B4:1 G4 | D5:2 B4 | C5:1 E5 A5 G5 | F#5:3 r:1',98)]),
     ('C D Em Em Am F B B','cello=86 332=82 taiko=98 brass=76 rise=96 !choir=88 !march=74 !timp=98',[('horn','G4:3 C5:1 | A4:2 D5 | B4:1 E5 G5 F#5 | E5:3 B4:1 | C5:2 E5:1 A5 | A5:1.5 G5:.5 F5:2 | F#5:2 D#5 | B4:3 r:1',106,-12)]),
     ('Em C Am B Em F Em B','cello=90 ost16=80 taiko=106 stab=84 timp=98 crash=108 !choir=96 !march=80 !braam=96',[('vln',c,100),('brass',c,98,-12)])])
def ambush():
    c='F#4:1.5 C#5:.5 C#5:2 | D5:1.5 C#5:.5 A4:2 | B4:1 C#5 D5 F#5 | F5:2 C#5 | F#5:1.5 E5:.5 C#5:1 A4 | E5:2 C#5 | D5:1 B4 G4 B4 | C#5:3 r:1'
    piece('ambush',138,[('F#m F#m D C# F#m E G C#','cello=84 332=84 taiko=100 braam=90 crash=96 !trem=70 !choir=80 !march=72',[('vln','r:4 | C#5:1.5 D5:.5 C#5:1 A4 | F#4:2 A4:1 D5 | C#5:3 G#4:1 | A4:1 C#5 F#5 C#5 | B4:2 G#4 | B4:1 D5 G5 D5 | F5:3 r:1',98)]),
     ('D E C#m F#m Bm G C# C#','cello=86 332=84 taiko=100 pad=66 stab=74 rise=96 !choir=88 !march=74 !timp=98',[('horn','F#5:2 D5 | E5:1.5 D5:.5 B4:2 | C#5:1 E5 G#5 E5 | F#5:3 C#5:1 | D5:1 F#5 B5 F#5 | G5:2 D5 | F5:2 C#5 | G#4:3 r:1',106,-12)]),
     ('F#m D Bm C# F#m A G C#','cello=92 ost16=82 taiko=108 brass=82 timp=98 crash=108 !choir=98 !march=80 !braam=96',[('vln',c,102,12),('brass',c,100)])])
def tyrant():
    c='C5:1.5 G5:.5 G5:2 | Ab5:1.5 G5:.5 Eb5:2 | F5:1 G5 Ab5 C6 | B5:2 G5 | C6:1.5 G5:.5 Eb5:2 | B5:1.5 Ab5:.5 Eb5:2 | F5:1 Ab5 Db6 Ab5 | G5:3 r:1'
    piece('tyrant',156,[('Cm Cm Ab G Cm Db Fm G','cello=90 ost16=80 taiko=106 braam=98 organ=48 crash=104 !choir=94 !march=78 !timp=104',[('horn','C4:1.5 G4:.5 G4:2 | Ab4:1 G4 Eb4 C4 | Ab4:2 C5:1 Eb5 | D5:2 B4 | C5:1.5 Eb5:.5 G5:2 | F5:1 Ab5 F5 Db5 | C5:1 F5 Ab5 C6 | B5:3 r:1',108)]),
     ('Ab Bb Cm Cm Fm Db G G','cello=90 332=84 taiko=106 choir=86 organ=50 rise=104 !march=80 !stab=88 !timp=104',[('vln','Eb4:3 Ab4:1 | F4:2 Bb4 | G4:1 C5 Eb5 D5 | C5:4 | Ab4:2 C5:1 F5 | F5:1.5 Eb5:.5 Db5:2 | D5:4 | B4:3 r:1',102,12)]),
     ('Cm Ab Fm G Cm Abm Db G','cello=96 ost16=84 taiko=112 choir=94 brass=88 bell=84 timp=104 crash=114 !march=86 !braam=104 !organ=66 !stab=88',[('vln',c,104),('brass',c,104,-12),('horn',c,100,-12)])])
def hydra():
    c='Bb4:1.5 F5:.5 F5:2 | Gb5:1.5 F5:.5 Db5:2 | Eb5:1 F5 Gb5 Bb5 | A5:2 F5 | Bb5:1.5 Ab5:.5 F5:1 Db5 | Ab5:2 F5 | F#5:1 D#5 B4 D#5 | F5:3 r:1'
    piece('hydra',132,[('Bbm Bbm Gb F Bbm B Ebm F','cello=92 gal=84 taiko=108 organ=60 braam=100 crash=106 !choir=96 !march=80 !timp=106',[('bone','Bb3:1.5 F4:.5 F4:2 | Gb4:1 F4 Db4 Bb3 | Gb4:2 Bb4:1 Db5 | C5:2 A4 | Db5:2 Bb4:1 F4 | F#4:1 B4 D#5 B4 | Bb4:1 Eb5 Gb5 Eb5 | F5:3 r:1',106)]),
     ('Gb Ab Fm Bbm Ebm B F F','cello=88 gal=84 taiko=104 choir=90 pad=66 rise=106 !march=80 !stab=88 !timp=106',[('vln','Bb4:2 Db5:1 Gb5 | Eb5:2 C5 | Ab4:1 C5 F5 C5 | Db5:3 Bb4:1 | Gb5:2 Eb5 | D#5:1 F#5 B5 F#5 | A5:4 | C5:3 r:1',104)]),
     ('Bbm Gb Ebm F Bbm Db B F','cello=98 ost16=86 taiko=114 choir=98 brass=90 organ=60 timp=106 bell=84 crash=116 !march=88 !braam=106 !stab=90',[('vln',c,106),('brass',c,104,-12),('horn',c,102,-12)])])
def judgment():
    a='D4:1.5 A4:.5 A4:2 | Bb4:1 A4 F4 D4 | F4:2 D4:1 Bb3 | C#4:3 A3:1 | D4:1 F4 A4 D5 | C5:2 A4 | Bb4:1.5 G4:.5 Eb4:2 | E4:3 r:1'
    piece('judgment',96,[('Dm Dm Bb A Dm F Eb A','tick=46 drone=72 ost=62 bell=78 deep=76 !choir=80 !taiko=96 !trem=62',[('horn',a,84)]),
     ('Gm Dm Bb A Gm Eb A A7','tick=46 drone=74 ost=66 low=54 choir=54 deep=82 rise=84 !taiko=98 !brass=80 !trem=66',[('cel','D4:2 G4:1 Bb4 | A4:3 F4:1 | D4:1 F4 Bb4 D5 | C#5:3 A4:1 | Bb4:2 G4:1 D4 | G4:1 Bb4 Eb5 Bb4 | A4:4 | G4:3 r:1',94)]),
     ('Dm Bb Gm A Dm F Eb A','tick=46 drone=80 ost=72 choir=74 organ=46 deep=94 bell=80 crash=86 !taiko=104 !brass=88 !march=70',[('vln','D5:1.5 A5:.5 A5:2 | Bb5:1.5 A5:.5 F5:2 | G5:1 A5 Bb5 D6 | C#6:2 A5 | D6:1.5 C6:.5 A5:1 F5 | C6:2 A5 | G5:1 Bb5 Eb6 Bb5 | A5:3 r:1',86,-12)])])
def dragon():
    piece('dragon',112,[('Gm Gm Eb D Gm Bb Ab D','cello=70 pno=60 low=50 deep=84 braam=78 !choir=84 !taiko=98 !ost16=70',[('cel','G4:3 Bb4:1 | D5:4 | C5:2 Bb4 | A4:4 | Bb4:2 D5:1 G5 | F5:4 | Eb5:2 C5 | D5:4',92,-12)]),
     ('Eb F Gm Gm Cm Ab D D','cello=74 332=66 pad=58 choir=60 deep=90 rise=92 !taiko=100 !stab=78 !march=70',[('horn','Eb5:2 G5 | F5:3 D5:1 | G5:2 D5 | Bb4:4 | C5:1 Eb5 G5 Bb5 | Ab5:3 G5:1 | F#5:4 | D5:3 r:1',98,-12)]),
     ('Gm Ab Gm D Cm Eb Ab D','cello=80 332=72 choir=76 organ=48 deep=98 bell=80 crash=90 !taiko=106 !brass=90 !march=76',[('vln','G4:1.5 D5:.5 D5:2 | Eb5:1.5 D5:.5 C5:2 | Bb4:1 D5 G5 Bb5 | A5:3 F#5:1 | G5:2 Eb5 | Bb5:2 G5 | Ab5:1 Eb5 C5 Eb5 | D5:3 r:1',94)])])
def victory():
    piece('victory',92,[('Dm Bb C D','drone=90 choir=98 brass=94 taiko=100 timp=100 bell=86 crash=112',[('brass','D5:1.5 A5:.5 A5:2 | Bb5:1.5 A5:.5 F5:2 | G5:1 A5 C6:2 | A5:4',106,-12),('vln','D5:1.5 A5:.5 A5:2 | Bb5:1.5 A5:.5 F5:2 | G5:1 A5 C6:2 | D6:4',104)])],loop=False)
ALL='title road ashes omen vigil cipher nocturne hunt ambush tyrant hydra judgment dragon victory'.split()
if __name__=='__main__':
    for a in sys.argv[1:] or ALL:random.seed(5);globals()[a]()
