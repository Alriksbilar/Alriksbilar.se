import numpy as np,wave
S=48000;D=13.0;N=int(S*D);o=np.zeros(N);g=np.random.default_rng(1)
def add(t,x,v=1):
    i=int(max(t,0)*S);x=x[:N-i];o[i:i+len(x)]+=x*v
T=lambda d:np.arange(int(S*d))/S
def pl(f,d=.5): t=T(d);return (np.sin(2*np.pi*f*t)+.4*np.sin(4*np.pi*f*t)+.15*np.sin(6*np.pi*f*t))*np.exp(-t*7)*np.minimum(1,t*400)
def tick(): t=T(.05);return np.sin(2*np.pi*2100*t)*np.exp(-t*120)
def kick(): t=T(.28);return np.sin(2*np.pi*(48*t+7*(1-np.exp(-t*28))))*np.exp(-t*13)
def whoosh():
    n=int(S*.42);x=np.convolve(g.standard_normal(n),np.ones(14)/14,'same');return x*np.sin(np.pi*np.arange(n)/n)**2

f=lambda m:440*2**((m-69)/12)
# bilen rullar in och stannar
t=T(2.0);add(0,np.convolve(g.standard_normal(len(t)),np.ones(60)/60,'same')*(1-t/2.0),1.2)
# eld: mjukt knaster
n=np.convolve(g.standard_normal(N),np.ones(30)/30,'same');o+=n*.10*np.clip(1-(np.arange(N)/S-10)/.4,0,1)
for k in g.uniform(0,10.2,70): add(k,tick(),float(g.uniform(.03,.12)))
# steg och glad basgang
def steg(): t=T(.07);return np.sin(2*np.pi*170*t)*np.exp(-t*60)
for a0,b0 in((2.9,4.1),(5.2,8.6)):
    k=a0
    while k<b0: add(k,steg(),.5);k+=np.pi/7
L=[60,64,67,69,67,64,62,65]
k=2.9;i=0
while k<10.1: add(k,pl(f(L[i%8])),.17);i+=1;k+=np.pi/7
add(4.9,pl(f(84),.8),.25);add(5.0,pl(f(88),.8),.22)
add(10.0,whoosh(),.6)
for i,m in enumerate([72,76,79,84]): add(10.5+i*.11,pl(f(m),1.2),.26)
for m in(48,60,64,67,72): add(11.6,pl(f(m),1.3),.17)
o[-int(.3*S):]*=np.linspace(1,0,int(.3*S));o=np.tanh(o*1.1);o*=.85/abs(o).max()
w=wave.open('a.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(S);w.writeframes((o*32767).astype('<i2').tobytes())
