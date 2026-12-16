import numpy as np, json, wave
sr=48000; d=json.load(open('events.json')); TT=d['T']/30; N=int((TT+0.3)*sr)
L=np.zeros(N); R=np.zeros(N); rng=np.random.default_rng(3)
t_all=np.arange(N)/sr
def onepole(x,fc,hp=False):
    a=np.exp(-2*np.pi*fc/sr); y=np.empty_like(x); s=0.
    for i in range(len(x)): s=(1-a)*x[i]+a*s; y[i]=s
    return x-y if hp else y
def add(sig,t0,g=1.,pan=0.):
    st=int(t0*sr); n=min(len(sig),N-st)
    if n<=0: return
    L[st:st+n]+=sig[:n]*g*(1-pan*.6); R[st:st+n]+=sig[:n]*g*(1+pan*.6)
CH={'A':[155.6,233.1,311.1,370.0,466.2,622.3,932.3,1244.5],
    'B':[164.8,207.7,277.2,415.3,554.4,659.3,830.6],
    'B2':[164.8,207.7,246.9,329.6,415.3,659.3,830.6,987.8],
    'C':[103.8,246.9,311.1,415.3,622.3,987.8,1244.5]}
def chord_at(t):
    return 'A' if t<9.3 else 'B' if t<13.3 else 'B2' if t<16.3 else 'C'
# ---- pad bed with event-driven gating ----
events=d['E']; ev_t=np.array([e['t'] for e in events])
gate=np.full(N,0.28)
for e in events:
    st=int(e['t']*sr); n=min(int(0.9*sr),N-st); tt=np.arange(n)/sr
    gate[st:st+n]+=0.75*np.exp(-tt/0.22)*np.minimum(1,tt/0.004)*e['v']
gate=np.minimum(gate,1.15)
gate[:int(0.15*sr)]*=np.linspace(0,1,int(0.15*sr))
pad=np.zeros(N); padR=np.zeros(N)
bounds=[0,9.3,13.3,16.3,TT+0.3]
for si,(a,b) in enumerate(zip(bounds[:-1],bounds[1:])):
    key=['A','B','B2','C'][si]; s0=int(max(0,a-0.08)*sr); s1=min(N,int((b+0.08)*sr)); tt=np.arange(s1-s0)/sr
    env=np.minimum(1,tt/0.08)*np.minimum(1,(tt[-1]-tt)/0.08+1e-9)
    for i,f in enumerate(CH[key]):
        for h,ah in [(1,1),(2,.35),(3,.12)]:
            ph=rng.uniform(0,6.28)
            pad[s0:s1]+=env*ah*np.sin(2*np.pi*f*h*1.0015*tt+ph)/(1+i*.15)
            padR[s0:s1]+=env*ah*np.sin(2*np.pi*f*h*0.9985*tt+ph+.4)/(1+i*.15)
L+=pad*gate*0.05; R+=padR*gate*0.05
# ---- sounds ----
def bloop(v=1):
    n=int(.22*sr); tt=np.arange(n)/sr; f=60+1700*np.exp(-tt/0.022)
    s=np.sin(2*np.pi*np.cumsum(f)/sr)*np.exp(-tt/0.07)*np.minimum(1,tt/0.001)
    return s*0.55*v
def tick(v=1):
    n=int(.06*sr); tt=np.arange(n)/sr; nz=onepole(rng.standard_normal(n),3500,True)*np.exp(-tt/0.004)
    ch=np.sin(2*np.pi*np.cumsum(2300+900*tt/0.03)/sr)*np.exp(-tt/0.012)
    return (nz*.35+ch*.25)*v
def typ(v=1):
    n=int(.08*sr); tt=np.arange(n)/sr; nz=onepole(rng.standard_normal(n),2800)*np.exp(-tt/0.006)
    th=np.sin(2*np.pi*320*tt)*np.exp(-tt/0.018)
    return (nz*.6+th*.35)*v
def ui(v=1):
    n=int(.1*sr); tt=np.arange(n)/sr
    return np.sin(2*np.pi*np.cumsum(1900+1100*tt/0.1)/sr)*np.exp(-tt/0.03)*np.minimum(1,tt/0.002)*.22*v
def chirp(v=1):
    out=np.zeros(int(.25*sr))
    for k,f in enumerate([1244.5,1661.2]):
        n=int(.12*sr); tt=np.arange(n)/sr; s=np.sin(2*np.pi*f*tt)*np.exp(-tt/0.05)*np.minimum(1,tt/0.003)
        st=int(k*0.07*sr); out[st:st+n]+=s*.22
    return out*v
def pluck(key,v=1,dur=.5,plate=.11,tau=.07):
    n=int(dur*sr); tt=np.arange(n)/sr; s=np.zeros(n)
    for f in CH[key][1:6]:
        for h in range(1,6): s+=np.sin(2*np.pi*f*h*tt+rng.uniform(0,6))*(1/h)*np.exp(-.6*(h-1))*np.exp(-tt*(2+h*4))
    env=np.where(tt<plate,1,np.exp(-(tt-plate)/tau))*np.minimum(1,tt/0.003)
    sub=np.sin(2*np.pi*np.cumsum(50+500*np.exp(-tt/0.015))/sr)*np.exp(-tt/0.09)
    return (s*env*.18+sub*.45)*v
def swell():
    n=int(.7*sr); tt=np.arange(n)/sr; nz=onepole(onepole(rng.standard_normal(n),6000),800,True)
    sh=sum(np.sin(2*np.pi*f*tt+k)*a for k,(f,a) in enumerate([(2489,.06),(3729,.04),(4978,.03)]))
    return (nz*.25+sh)*(tt/tt[-1])**2*np.exp(-np.maximum(0,tt-.6)/0.05)
def whoosh(dur=1.6,g=1):
    n=int(dur*sr); tt=np.arange(n)/sr; nz=rng.standard_normal(n)
    # sweeping bandpass via two one-poles with moving cutoff (block-wise)
    out=np.zeros(n); blk=480
    for i in range(0,n,blk):
        u=i/n; fc=300+4000*np.sin(np.pi*min(1,u*1.2))**2
        seg=nz[i:i+blk]; out[i:i+blk]=onepole(onepole(seg,fc),fc*.25,True)
    env=np.sin(np.pi*np.clip(tt/dur,0,1))**1.5
    return out*env*.5*g
def endhit():
    n=int(3.0*sr); tt=np.arange(n)/sr; s=np.zeros(n)
    for f in CH['C']:
        for h in range(1,4): s+=np.sin(2*np.pi*f*h*tt+rng.uniform(0,6))*(1/h)*np.exp(-tt*(0.6+h*.8))
    s*=np.minimum(1,tt/0.004)*.13
    sub=np.sin(2*np.pi*np.cumsum(38+260*np.exp(-tt/0.03))/sr)*np.exp(-tt/0.35)*.8
    # sparkle grains
    sp=np.zeros(n)
    for k in range(60):
        st=int(rng.uniform(0.05,2.2)*sr); m=int(.12*sr); t2=np.arange(m)/sr; f=rng.choice([2489,2960,3729,4978,5920,7459])
        if st+m<n: sp[st:st+m]+=np.sin(2*np.pi*f*t2)*np.exp(-t2/0.035)*np.exp(-st/sr/1.2)*.05
    return s+sub+sp
for e in events:
    t,ty,v=e['t'],e['type'],e['v']; pan=rng.uniform(-.4,.4)
    if ty=='bloop': add(bloop(v),t,.9,pan); add(tick(.4),t,1,-pan)
    elif ty=='tick': add(tick(v),t,1,pan)
    elif ty=='type': add(typ(v),t,1,pan)
    elif ty=='ui': add(ui(v),t)
    elif ty=='chirp': add(chirp(v),t)
    elif ty=='swell': add(swell(),t-0.45,.9)
    elif ty=='cut': add(pluck(chord_at(t+0.01),1),t)
    elif ty=='whoosh':
        add(whoosh(1.7,1.1),t-0.35)
        for k in range(6): add(whoosh(.5,.35),t+0.15+k*0.24,1,rng.uniform(-1,1))
        add(pluck('C',.9,dur=1.,plate=.05,tau=.3),t)
    elif ty=='end': add(endhit(),t); add(swell(),t-0.6,.7)
# transition riser into montage
add(swell(),9.6,.8); add(whoosh(1.0,.6),9.4)
# reverb
ir_len=int(1.8*sr); ti=np.arange(ir_len)/sr
def ir(seed):
    r=np.random.default_rng(seed).standard_normal(ir_len)*np.exp(-ti/0.45); r=onepole(r,5500); r[:int(.015*sr)]=0; return r/np.sqrt(np.sum(r**2))
def conv(x,h):
    n=1<<int(np.ceil(np.log2(len(x)+len(h)))); return np.fft.irfft(np.fft.rfft(x,n)*np.fft.rfft(h,n),n)[:len(x)]
L2=L+.22*conv(L,ir(1)); R2=R+.22*conv(R,ir(2))
L2=onepole(L2,32,True); R2=onepole(R2,32,True)
fo=int(.6*sr); L2[-fo:]*=np.linspace(1,0,fo); R2[-fo:]*=np.linspace(1,0,fo)
m=max(abs(L2).max(),abs(R2).max()); L2/=m/.9; R2/=m/.9
L2=np.tanh(L2*1.5)/np.tanh(1.5); R2=np.tanh(R2*1.5)/np.tanh(1.5)
out=(np.stack([L2,R2],1)*32767*.92).astype(np.int16)
w=wave.open('sfx.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes(out.tobytes()); w.close()
print('rms', np.sqrt(np.mean(L2**2)))
