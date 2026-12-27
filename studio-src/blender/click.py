# What happens when a project is clicked: scissors snip, the cloche lifts, the menu opens. Only the part that moves is rendered.
# python click.py key a b spp
import sys, os, time; ARGS=sys.argv[1:]; sys.argv=['x']
import sets, cset, props
from sets import *
from props import *
from props import grid as gr
import cine
REG=dict(salon=(.66,1,.16,.50),cooks=(.74,1,.18,.86),ganga=(.24,.66,.16,.80))
NF_=dict(salon=17,cooks=16,ganga=18)
def e(t): t=max(0,min(1,t)); return t*t*(3-2*t)
def shears(a):
    st=steel('shear','#cbc8c2',.15,(1.4,1.4,90),.10,.03,.10); P=[]
    for k in(-1,1):
        bl=[(-.075,-.02),(-.055,.10),(-.012,.92),(.012,.945),(.03,.90),(.088,.10),(.085,-.05),(.02,-.10)]; q=cat(bl+[bl[0]],5)[:-1]
        b=ext([[(k*x,y) for x,y in q]],.045,st,.012,.0); sh=cat([(k*.02,-.02,.0),(-k*.05,-.20,.0),(-k*.12,-.42,.0),(-k*.155,-.58,.0)],6); s=stroke(sh,.052,st,.022,res=6)
        r=stroke([(-k*.27+.155*math.cos(t)*.86+k*.03,-.735+.175*math.sin(t)) for t in [2*math.pi*i/48 for i in range(48)]],.036,st,.022,True,8); A=[b,s,r]
        if k>0: A.append(stroke([(-.27-.10,-.88),(-.40,-.98),(-.46,-1.02)],.024,st,.022,res=6))
        move(A,rot=(0,k*a,0)); move(A,(0,-.024*k-.024,0)); P+=A
    sc=cyl(.062,.05,coinm('brass','#c79a4a','#4f3412'),(0,-.07,0),(math.pi/2,0,0),.010,40); sl=box(.10,.01,.013,newm('hole','#0d0c0b',.8),(0,-.094,0),.001,(0,.5,0)); return move(join(P+[sc,sl],'salon'),(0,0,.05))
def lid(u):
    s=steel('plt','#c4c0b9',.2,radial=True); t=lathe(cat([(0,-.03),(.5,-.03),(.66,-.028),(.78,.0),(.84,.018),(.85,.010),(.79,-.022),(.6,-.055),(0,-.055)],4),s,140); c=cloche()
    if u: move(c,rot=(0,-.62*u,0)); move(c,(-.16*u,.10*u,1.02*u))
    P=c+[t]
    if u:
        rd=newm('tom','#a3170d',.16,coat=.7); gn=newm('leafm','#1f5a1c',.36,coat=.3)
        for x,y,r in((-.17,-.05,.19),(.19,.03,.20),(.02,-.28,.17),(.03,.24,.18)):
            P.append(lathe(cat([(0,-r*.86),(r*.6,-r*.72),(r,0),(r*.66,r*.70),(r*.2,r*.80),(0,r*.72)],8),rd,48)); move(P[-1],(x,y,r*.84-.03))
            for a in range(5): b=stroke([(x,y,r*1.6-.05),(x+.055*math.cos(a*1.257),y+.055*math.sin(a*1.257),r*1.62-.04),(x+.10*math.cos(a*1.257),y+.10*math.sin(a*1.257),r*1.55-.05)],.012,gn,res=4); P.append(b)
    return move(join(P,'cooks'),(0,0,-.26))
def book(u):
    cv=paperm('cover',None,img=W+'tex/menu.png',dirt=.10,rough=.62); bk=paperm('coverb','#6d1420',dirt=.12,rough=.62); lf=paperm('leaf2','#eee6d6',dirt=.06); pg=paperm('page1',None,img=W+'tex/gpage.png',dirt=.06,rough=.7); w,h=.92,1.307; P=[]
    P.append(ext([rrect(w,h,.012,3)],.012,bk,.002,-.03)); fl=1-u*.8
    for i in range(9): P.append(gr(lambda u_,v:((u_-.5)*w-.004*i*u_,.014-.0065*i-.010*i*u_**1.5*.55*fl-.004*math.sin(u_*3+i),(v-.5)*(h-.012)),16,1,pg if i==8 else lf))
    def cover(d,m):
        def f(a,v):
            x=(a**1.02)*w-.05*a*a; y=-.05-.23*a**1.7+.010*math.sin(a*3.1)+d; bend=2.35*u; th=bend*(1-.10*(1-a)); X,Y=x,y+.05; c,s=math.cos(th),math.sin(th)
            return (-w/2+X*c+Y*s,-.05-X*s+Y*c,(v-.5)*h)
        return gr(f,26,2,m)
    P+=[cover(0,cv),cover(.011,lf)]
    for z in(-.36,.36): P.append(stroke([(-w/2-.004,z-.045),(-w/2-.004,z+.045)],.006,chrome(),.02))
    return join(P,'ganga')
def at(k,i):
    t=i/(NF_[k]-1)
    if k=='salon': a=.21+.24*e(t/.34) if t<.34 else .45-.42*e((t-.34)/.30) if t<.64 else .03+.0*t; return shears(a)
    if k=='cooks': return lid(e(t))
    return book(e(t))
if __name__=='__main__':
    key,a,b,spp=ARGS[0],int(ARGS[1]),int(ARGS[2]),int(ARGS[3]); sets.shot=cset.shot=lambda p:None; H=[]
    _put=sets.put
    def put(o,loc,rot=(0,0,0),k=1):
        if o.name.split('.')[0]==key: H.append((o,loc,rot,k))
        return _put(o,loc,rot,k)
    sets.put=put; cset.scene(key,(1280,720),spp,'x'); o,loc,rot,k=H[0]; r=C().scene.render; r.use_border=True; r.use_crop_to_border=False; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=REG[key]
    out=W+f'fr/clk/{key}'; os.makedirs(out,exist_ok=True)
    for i in range(a,min(b,NF_[key])):
        q=f'{out}/{i:03d}.png'
        if os.path.exists(q): continue
        t=time.time(); bpy.data.objects.remove(o); o=at(key,i); _put(o,loc,rot,k); props.shot(q) if hasattr(props,'shot') else None; print(key,i,round(time.time()-t,1),flush=True)
