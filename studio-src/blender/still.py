# the framed picture: a small still life, set up and lit, then painted over
from real import *
s=begin(40,(900,1100),False); world('apartment',.35,fill=.25); area((-3,-2,3.2),(1,1.2),300,(1,.86,.66)); area((3,-1,1.5),(1,2),18,(.7,.82,1))
cl=paperm('linen','#cfc4ad',dirt=.3); bg=paperm('wall','#23392f',dirt=.5)
import random; random.seed(3)
tb=grid2=None
import mathutils
def g(fx,n,m):
    V=[fx(i/n,j/n) for j in range(n+1) for i in range(n+1)]; F=[(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i) for j in range(n) for i in range(n)]
    me=bpy.data.meshes.new('g'); me.from_pydata(V,[],F); o=link(bpy.data.objects.new('g',me)); setm(o,m); return smooth(o,80)
g(lambda u,v:((u-.5)*8,(v-.4)*4,.05*mathutils.noise.noise((u*9,v*5,0))+.03*mathutils.noise.noise((u*20,v*14,3))),120,cl); g(lambda u,v:((u-.5)*10,2.2,v*5-.5),2,bg)
def skin(n,a,b,c):
    m=newm(n,a,.42,coat=.15); co=coords(m); x=mix(m,rng(m,noise(m,co,1.6,4),.38,.66,0,1),a,b); x=mix(m,rng(m,noise(m,co,26,3),.62,.72,0,.7),x,c); L(m,x,bsdf(m).inputs['Base Color']); return m
pe=skin('pear','#b9a23c','#a9552a','#4f3a16'); pc=skin('peach','#c96a35','#8e2520','#d9a65a')
def pear(x,y,k,r,t=0):
    o=lathe([(0,0),(.16,.01),(.33,.10),(.39,.26),(.34,.43),(.22,.60),(.16,.74),(.12,.82),(.03,.86),(0,.85)],pe,48); st=stroke([(0,.84),(.02,.92),(.07,1.0)],.017,newm('stem','#3a2612',.8)); o=join([o,st],'p'); o.modifiers.new('s','SUBSURF').levels=2; o.scale=(k,k,k); o.rotation_euler=(t,r,random.random()*6); o.location=(x,y,.04); return o
pear(-.42,-.05,1.05,.05); pear(.62,-.34,.95,1.35,.2); pear(.12,.25,1.12,-.08)
for x,y in((.05,-.52),(-.75,-.45),(.62,.22)): sphere(.29,pc,(x,y,.30),(1,1,.93),48)
jug=lathe([(0,0),(.30,.0),(.42,.12),(.50,.45),(.44,.85),(.26,1.15),(.22,1.35),(.30,1.52),(.27,1.52),(.18,1.34),(.18,1.2)],newm('glaze','#2d4a5a',.16,coat=.8),72); jug.location=(-.72,.72,.02)
h=stroke([(.24,1.40),(.62,1.36),(.72,1.0),(.44,.72)],.05,M['glaze'],res=8); h.location=(-.72,.72,.02)
camera((.0,-5.2,1.75),(-.05,.1,.62),62); shot(W+'r/still.png')
