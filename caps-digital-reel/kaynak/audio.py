import numpy as np, json, wave
sr=48000; info=json.load(open('cuts.json')); T=info['T']/30+0.4
N=int(T*sr); L=np.zeros(N); R=np.zeros(N)
rng=np.random.default_rng(7)
def lp(x,fc):
    a=np.exp(-2*np.pi*fc/sr); y=np.zeros_like(x); s=0.
    for i in range(len(x)): s=(1-a)*x[i]+a*s; y[i]=s
    return y
chord=[246.94,311.13,369.99,466.16]
def voice(f,dur,det):
    t=np.arange(int(dur*sr))/sr; v=np.zeros_like(t)
    for n in range(1,9):
        v+=np.sin(2*np.pi*f*n*(1+det)*t+rng.uniform(0,6.28))*(1/n)*np.exp(-0.55*(n-1))*np.exp(-t*(2+n*4))
    return v
def hit(dur=0.42,plate=0.15,tau=0.065,big=False):
    t=np.arange(int(dur*sr))/sr
    env=np.where(t<plate,1.0,np.exp(-(t-plate)/tau))*np.minimum(1,t/0.003)
    env=env*(0.55+0.45*np.exp(-t/0.02))
    outL=np.zeros_like(t); outR=np.zeros_like(t)
    fs=chord+([123.47,185.0] if big else [])
    for i,f in enumerate(fs):
        g=1.0 if f>200 else 0.6
        outL+=g*voice(f,dur,-0.0025*(i%2))[:len(t)]; outR+=g*voice(f,dur,0.0025*((i+1)%2))[:len(t)]
    outL*=env; outR*=env
    # click
    nz=rng.standard_normal(len(t))*np.exp(-t/0.004)
    nz=nz-lp(nz,1800)
    # sub thump
    ph=2*np.pi*np.cumsum(np.interp(t,[0,0.12],[95,48]))/sr
    sub=np.sin(ph)*np.exp(-t/0.07)*np.minimum(1,t/0.002)
    outL+=0.35*nz+0.55*sub; outR+=0.35*nz+0.55*sub
    return outL,outR
cuts=info['C']; endf=cuts[-1]
for i,c in enumerate(cuts):
    st=int(c/30*sr); tt=c/30
    big=(c==endf)
    if big:
        l,r=hit(dur=3.0,plate=0.05,tau=0.9,big=True)
    else:
        l,r=hit()
    g=0.35+0.65*min(1,tt/1.1)
    if big: g=1.25
    n=min(len(l),N-st); L[st:st+n]+=g*l[:n]; R[st:st+n]+=g*r[:n]
# shimmer on end
st=int(endf/30*sr); t=np.arange(N-st)/sr
sh=sum(np.sin(2*np.pi*f*t+k)*a for k,(f,a) in enumerate([(1479.98,.05),(1864.66,.04),(2959.96,.02)]))*np.exp(-t/1.2)*np.minimum(1,t/0.08)
L[st:]+=sh; R[st:]+=np.roll(sh,int(0.011*sr))
# airy swell before end
sw0=int((endf/30-0.55)*sr); n=st-sw0; tt=np.arange(n)/n
nz=rng.standard_normal(n); nz=lp(nz,2500)-lp(nz,300)
swl=nz*tt**2.5*0.25
L[sw0:st]+=swl; R[sw0:st]+=np.roll(swl,300)
# reverb: exponential noise IR convolution
ir_len=int(1.4*sr); ti=np.arange(ir_len)/sr
def ir(seed):
    r=np.random.default_rng(seed).standard_normal(ir_len)*np.exp(-ti/0.25)
    r=lp(r,5000); r[:int(0.012*sr)]=0; return r/np.sqrt(np.sum(r**2))
def conv(x,h):
    n=1<<int(np.ceil(np.log2(len(x)+len(h))))
    return np.fft.irfft(np.fft.rfft(x,n)*np.fft.rfft(h,n),n)[:len(x)]
wl=conv(L,ir(1)); wr=conv(R,ir(2))
L2=L+0.11*wl; R2=R+0.11*wr
# fade out tail
fo=int(0.5*sr); L2[-fo:]*=np.linspace(1,0,fo); R2[-fo:]*=np.linspace(1,0,fo)
m=max(np.abs(L2).max(),np.abs(R2).max()); L2/=m/0.89; R2/=m/0.89
# soft limiter
L2=np.tanh(L2*1.3)/np.tanh(1.3); R2=np.tanh(R2*1.3)/np.tanh(1.3)
out=(np.stack([L2,R2],1)*32767*0.93).astype(np.int16)
w=wave.open('sfx.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes(out.tobytes()); w.close()
print('ok',T)
