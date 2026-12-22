import numpy as np,wave
S=48000;D=19.6;N=int(S*D);o=np.zeros(N);g=np.random.default_rng(1)
def add(t,x,v=1):
    i=int(max(t,0)*S);x=x[:N-i];o[i:i+len(x)]+=x*v
T=lambda d:np.arange(int(S*d))/S
def pl(f,d=.5): t=T(d);return (np.sin(2*np.pi*f*t)+.4*np.sin(4*np.pi*f*t)+.15*np.sin(6*np.pi*f*t))*np.exp(-t*7)*np.minimum(1,t*400)
def tick(): t=T(.05);return np.sin(2*np.pi*2100*t)*np.exp(-t*120)
def kick(): t=T(.28);return np.sin(2*np.pi*(48*t+7*(1-np.exp(-t*28))))*np.exp(-t*13)
def whoosh():
    n=int(S*.42);x=np.convolve(g.standard_normal(n),np.ones(14)/14,'same');return x*np.sin(np.pi*np.arange(n)/n)**2
for t in np.arange(0,1.9,.25): add(t,tick(),.35)
C=[2.1,4.9,8.1,10.6,12.4,15.6]
ch=[(60,64,67),(65,69,72),(67,71,74),(65,69,72),(67,71,74),(60,64,67)]
f=lambda m:440*2**((m-69)/12)
for c,h in zip(C,ch):
    add(c-.21,whoosh(),.55);add(c,kick(),.8)
    for i,m in enumerate(h): add(c+.02+i*.07,pl(f(m)),.2)
b=2.1
while b<18.8: add(b,kick(),.33);add(b+.225,tick(),.1);b+=.45
for i,m in enumerate([72,76,79,84]): add(15.95+i*.11,pl(f(m),1.2),.24)
for m in (48,60,64,67,72): add(18.1,pl(f(m),1.4),.16)
o[-int(.3*S):]*=np.linspace(1,0,int(.3*S));o=np.tanh(o*1.1);o*=.85/abs(o).max()
w=wave.open('a.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(S);w.writeframes((o*32767).astype('<i2').tobytes())
