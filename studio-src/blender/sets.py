# Product-table photographs: a real device with the real screen on it, next to the thing from the pan.
from props import *
from props import grid as gr
import mathutils
def screenm(img):
    n='scr'+img
    if n in M: return M[n]
    m=newm(n,'#000000',.09,img=W+f'tex/scr/{img}.png'); p=bsdf(m); s=p.inputs['Base Color'].links[0].from_socket; m.node_tree.links.remove(p.inputs['Base Color'].links[0]); p.inputs['Base Color'].default_value=(.004,.004,.005,1)
    L(m,s,p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=EMI; sm=smudge(m); L(m,rng(m,sm,0,1,.06,.22),p.inputs['Roughness']); return m
EMI=1.3
def phone(img):
    """0.72 wide, 1.5 tall, standing up facing -y"""
    w,h,d=.72,1.49,.078; fr=steel('titan','#8d8a85',.34,(1.5,90,1.5),.08,.02,.08); bl=newm('glassb','#050506',.08,coat=.6); bk=plastic('backg','#2b2a28',.35,.05)
    P=[ext([rrect(w,h,.112,12)],d,fr,.022,-d/2,6),ext([rrect(w-.030,h-.030,.098,12)],.008,bl,.003,d/2-.006),plane_round(w-.066,h-.066,.082,screenm(img),d/2+.0024),ext([rrect(w-.03,h-.03,.098,12)],.006,bk,.003,-d/2-.002)]
    P.append(ext([rrect(.17,.046,.023,8,0,h/2-.080)],.0015,bl,.0003,d/2+.0026))
    for x,y,l in((w/2,.28,.17),(-w/2,.36,.10),(-w/2,.20,.10)): P.append(box(.014,.022,l,fr,(x,0,y),.004))
    return join(P,'phone')
def plane_round(w,h,r,m,z):
    pts=rrect(w,h,r,14); me=bpy.data.meshes.new('pr'); me.from_pydata([(x,-z,y) for x,y in pts],[],[tuple(range(len(pts)))]); u=me.uv_layers.new(name='img')
    for l in me.loops: v=me.vertices[l.vertex_index].co; u.data[l.index].uv=(v.x/w+.5,v.z/h+.5)
    if me.polygons[0].normal.y>0: me.flip_normals()
    o=link(bpy.data.objects.new('pr',me)); setm(o,m); return o
def laptop(img,ang=1.95):
    """lies on z=0, screen towards -y; 2.9 wide"""
    al=steel('alu','#b4b2ae',.42,(1.5,60,1.5),.06,.015,.10); bl=newm('glassb','#050506',.08,coat=.6); ky=plastic('keys','#1c1b1a',.6,.1); w,d=2.9,1.98; P=[ext([rrect(w,d,.13,10)],.085,al,.018,0)]
    move(P,rot=(-math.pi/2,0,0)); P[0].location=(0,0,.0); bake_xf(P[0])
    zt=.085; r=[14,14,13,12,11]; ky2=[]
    for j,n in enumerate(r):
        kw=(2.36-.03*(n-1))/n
        for i in range(n): ky2.append(box(kw,.135,.012,ky,(-1.18+kw/2+i*(kw+.03),.60-j*.165,zt+.004),.006))
    P+=ky2; P.append(box(2.42,.86,.004,newm('well','#a19f9b',.5,.8),(0,.27,zt+.0005),.001)); tp=ext([rrect(1.05,.62,.04,6)],.004,al,.0015,0); move(tp,rot=(-math.pi/2,0,0)); move(tp,(0,-.56,zt)); P.append(tp)
    h=1.90; LD=[ext([rrect(w,h,.13,10,0,h/2)],.05,al,.014,-.05),ext([rrect(w-.05,h-.05,.11,10,0,h/2)],.004,bl,.001,-.001)]; s=plane_img(w-.17,(w-.17)*.625,screenm(img),.0045,0,h/2+.005); LD+=[s]
    move(LD,rot=(-(ang-math.pi/2),0,0)); move(LD,(0,d/2-.03,zt+.01)); P+=LD; P.append(cyl(.035,2.2,newm('hinge','#3a3836',.5,.8),(0,d/2-.03,zt-.005),(0,math.pi/2,0),.004)); return join(P,'laptop')
# surfaces -----------------------------------------------------------------
def board(kind):
    a,b,c,r={'walnut':('#7a5033','#472b19','#24140b',.36),'oak':('#c39a6b','#9a7044','#6b4a2a',.44)}[kind]; m=newm('bd'+kind,a,r); co=coords(m); p=bsdf(m)
    big=noise(m,coords(m,(.16,2.1,1)),1,4,.55,.35); g1=noise(m,coords(m,(.9,34,1)),1,7,.7,.15); g2=noise(m,coords(m,(3.2,150,1)),1,4,.7)
    x=mix(m,rng(m,big,.36,.64,0,1),a,b); x=mix(m,rng(m,g1,.48,.66,0,.75),x,b); x=mix(m,rng(m,g2,.56,.70,0,.7),x,c)
    s=N(m,'ShaderNodeSeparateXYZ'); L(m,co,s.inputs[0]); pl=N(m,'ShaderNodeMath'); pl.operation='PINGPONG'; pl.inputs[1].default_value=.72; L(m,s.outputs[1],pl.inputs[0]); sm=rng(m,pl.outputs[0],.0,.006,1,0); x=mix(m,sm,x,'#120a05'); L(m,x,p.inputs['Base Color'])
    L(m,math2(m,'ADD',rng(m,g1,.3,.7,r-.08,r+.14),math2(m,'MULTIPLY',smudge(m),.08)),p.inputs['Roughness']); L(m,bump(m,g2,.14,.004,bump(m,math2(m,'MULTIPLY',sm,-1),.5,.01)),p.inputs['Normal']); return m
def table(kind):
    if kind in('walnut','oak'): m=board(kind)
    if kind=='steel': m=steel('ts','#a9a6a0',.30,(1.2,70,1.2),.10,.05,.14)
    if kind=='linen': m=paperm('tl','#cfc6b2',dirt=.12,rough=.95)
    if kind=='stone': m=newm('tst','#b9b2a5',.42); co=coords(m); n=noise(m,co,1.3,10,.62,1.8); c=mix(m,rng(m,n,.40,.62,0,1),'#cfc8ba','#97907f'); c=mix(m,rng(m,noise(m,co,42,3),.55,.62,0,.45),c,'#5c564a'); L(m,c,bsdf(m).inputs['Base Color']); L(m,rng(m,n,.3,.7,.28,.5),bsdf(m).inputs['Roughness'])
    if kind=='green': m=paperm('tg','#0b4f38',dirt=.25,rough=.92)
    if kind=='maroon': m=paperm('tm','#5e141d',dirt=.3,rough=.95)
    if kind=='slate': m=newm('tsl','#2b2c2d',.6); co=coords(m); n=noise(m,co,2.2,12,.7); L(m,mix(m,rng(m,n,.35,.7,0,1),'#33343500'[:7],'#1c1d1e'),bsdf(m).inputs['Base Color']); L(m,bump(m,n,.25,.02),bsdf(m).inputs['Normal'])
    cloth=kind in('linen','green','maroon')
    if cloth: o=gr(lambda u,v:((u-.5)*16,(v-.35)*14,(.05*mathutils.noise.noise((u*7,v*5,1))+.018*mathutils.noise.noise((u*22,v*9,4))-.03) if 1 else 0),200,1 and 200,m); return o
    return box(16,14,.1,m,(0,2,-.05),.002)
def put(o,loc,rot=(0,0,0),k=1): o.scale=(k,k,k); o.location=loc; o.rotation_euler=rot; return o
LAY=-math.pi/2
def sheets(n,loc,rz,col='#eee8db'):
    for i in range(n): o=box(.95,1.32,.004,paperm('sh%d'%(i%2),col,dirt=.08),(0,0,0),.001); put(o,(loc[0]+.02*math.sin(i*3),loc[1]+.02*math.cos(i*5),.004+i*.0052),(0,0,rz+.05*math.sin(i*2.3)))
def S_taxtray():
    table('oak'); put(laptop('taxtray-d'),(-.45,.3,0),(0,0,.10)); put(bubble(),(1.55,-.55,.40),(-.18,0,-.32),.58); sheets(9,(1.95,.55),-.22); return (0,-7.6,3.2),(.10,.10,.82),62
def S_trident():
    table('walnut'); put(qr(),(-.92,.55,.76),(0,0,.24)); lean(phone('trident-m'),(.55,-.15),-.12,1.08); pl=lathe([(0,.02),(.52,.02),(.62,.035),(.80,.085),(.86,.10),(.87,.092),(.8,.06),(.6,.0),(0,.0)],newm('china','#ece8df',.16,coat=.7),96); put(pl,(1.95,.75,0)); fork((1.02,.62,.03),.06); return (.2,-6.4,2.0),(.25,.05,.74),62
def fork(loc,rz):
    s=steel('ts2','#c4c0b9',.16,(1.5,1.5,60),.08,.02); P=[stroke([(0,-.75,0),(0,-.3,.02),(0,.15,.035)],.030,s,res=5)]+[stroke([(x*.4,.15,.035),(x,.28,.02),(x,.62,.035)],.013,s,res=5) for x in(-.075,-.025,.025,.075)]; o=join(P,'fork'); o.scale=(1,1,.5); o.location=loc; o.rotation_euler=(0,0,rz)
def lean(o,xy,rz,k=1,t=.24,flat=False):
    """stands on its lower edge, leaning back on a small steel foot"""
    h=1.49*k; o.scale=(k,k,k); o.rotation_euler=(-t,0,rz); o.location=(xy[0],xy[1],h/2*math.cos(t)+.03)
    b=box(.42,.34,.03,steel('ts2','#c4c0b9',.16,(1.5,1.5,60),.08,.02),(0,0,.015),.008); a=box(.30,.02,.62*k,M['ts2'],(0,.17,.33*k),.006,(-t,0,0)); e=box(.42,.02,.07,M['ts2'],(0,-.16,.045),.006); f=join([b,a,e],'foot'); f.rotation_euler=(0,0,rz); f.location=(xy[0]+math.sin(-rz)*-.02,xy[1]-.02+h/2*math.sin(t)*-1,0); return o
def S_momentum():
    table('slate'); lean(phone('momentum-m'),(-.35,.1),.14,1.15); rn=random.Random(3); y=0
    for cx,cy,n in((.85,.15,7),(1.50,.45,4),(1.28,-.42,2)):
        for i in range(n): c=coin(); put(c,(cx+rn.uniform(-.02,.02),cy+rn.uniform(-.02,.02),.032+i*.058),(LAY,0,rn.uniform(-3,3)),.56)
    c=coin(); put(c,(.42,-.72,.33),(-.10,0,.4),.53); return (0,-6.2,2.3),(.3,.05,.68),62
def S_vitrine():
    table('stone'); put(painting(),(-.85,.75,.965),(-.12,0,.16),1.38); lean(phone('vitrine-m'),(.85,-.1),-.16,1.08); return (.1,-6.8,2.0),(.05,.2,.84),62
def S_cooks():
    table('steel'); put(laptop('cooks-d'),(-.45,.35,0),(0,0,.12)); put(cooks(),(1.62,-.35,.26),(0,0,.3),.78); return (0,-7.7,3.0),(.12,.10,.82),62
def S_salon():
    table('stone'); put(laptop('salon-d'),(-.35,.35,0),(0,0,.10)); put(salon(),(1.55,-.35,.05),(LAY,0,-.12),.82); comb((1.95,.75,.03),.35); return (0,-7.7,3.2),(.10,.10,.82),62
def comb(loc,rz):
    k=plastic('comb','#1a1917',.35,.05); P=[box(1.5,.12,.05,k,(0,.10,0),.02)]+[box(.016 if x<0 else .012,.24,.03,k,(-.72+i*.0305 if 1 else 0,-.06,0),.005) for i in range(48) for x in(i-24,)]; o=join(P,'comb'); o.location=loc; o.rotation_euler=(0,0,rz)
def S_shoebox():
    table('linen'); put(shoebox(),(-.72,.55,.37),(0,0,.22),1.06); lean(phone('shoebox-m'),(.75,-.1),-.14,1.08); return (.05,-6.6,2.35),(.05,.15,.76),62
def S_folio():
    table('walnut'); put(page(),(-.55,.05,.06),(LAY+.02,0,.12),1.28); lean(phone('folio-m'),(1.22,.15),-.18,1.08); return (.15,-6.2,3.1),(.25,.10,.52),60
def S_ganga():
    table('maroon'); g=ganga(); put(g,(-.78,.45,.755),(-.16,0,.20),1.18); lean(phone('gangagomti-m'),(.72,-.1),-.14,1.08); d=lathe([(0,.0),(.20,.0),(.30,.10),(.33,.22),(.30,.215),(.27,.12),(0,.05)],coinm('brassb','#b98a3e','#4f3412'),72); put(d,(1.72,.35,0)); return (.1,-6.6,2.2),(.1,.1,.76),62
def clapper():
    k=newm('slateb','#1b1c1d',.55); wh=newm('sw','#ded8ca',.6); P=[box(1.7,.05,1.15,k,(0,0,.575),.02)]
    for r,z in((0,0),(-.30,.0)):
        a=[box(1.7,.06,.17,k,(.85,0,.085),.01)]+[ext([[(x,0.004),(x+.17,.004),(x+.26,.166),(x+.09,.166)]],.004,wh,.0008,.030) for x in(.03,.38,.73,1.08,1.40)]
        move(a,rot=(0,r,0)); move(a,(-.85,0,1.16+(.19 if r else 0))); P+=a
    for z in(.36,.70): P.append(box(1.58,.004,.008,wh,(0,-.026,z),.001))
    P+=[box(.008,.004,.34,wh,(x,-.026,.53),.001) for x in(-.26,.28)]
    for t,x,z,c in(('FINELY TOSSED',-.40,.90,.12),('SCENE',-.56,.60,.06),('TAKE',.0,.60,.06),('ROLL',.52,.60,.06),('12',-.56,.42,.15),('2',.0,.42,.15),('A',.52,.42,.15),('DIRECTOR  UDDIPAN DATTA',-.12,.17,.07)): P.append(text(t,HK,c,.002,wh,.0255,.0002,x,z))
    return join(P,'clap')
def namecard(col,ink,face=1):
    P=[ext([rrect(1.0,.60,.012,3)],.018,paperm('nc'+col,col,dirt=.05),.002,-.009)]
    for i,m in enumerate((paperm('ni'+ink,ink,dirt=0,rough=.5),paperm('nico','#e2502d',dirt=0,rough=.5),paperm('nigr','#0b6b49',dirt=0,rough=.5))): P.append(ext([ftpoly(i,1/1500)],.003,m,.0004,.0088))
    return join(P,'nc')
def S_software():
    table('steel'); put(laptop('operator-d'),(-.55,.35,0),(0,0,.12)); lean(phone('trident-m'),(1.55,-.35),-.22,1.0); return (0,-7.7,2.8),(.12,.10,.84),62
def S_films():
    table('slate'); put(laptop('trilogy-d'),(-.55,.40,0),(0,0,.12)); put(clapper(),(1.60,-.10,0),(-.05,0,-.26),.82); return (0,-7.7,2.8),(.12,.10,.84),62
def S_touch():
    table('stone'); put(qr(),(-1.10,.70,.80),(0,0,.26),1.05); put(ganga(),(.12,.95,.80),(-.15,0,-.05),1.18); put(pad(),(-.10,-.75,.40),(LAY+.62,0,.12),.86); put(coin(),(1.12,-.25,.42),(-.12,0,-.35),.66); put(page(),(1.75,.95,.10),(LAY,0,-.30),.8); return (0,-7.0,2.9),(.12,.10,.62),62
def S_launch():
    table('green'); 
    for i in range(12): put(namecard('#efe9dc','#17150f'),(-.95+.012*math.sin(i*2.1),.35+.01*math.cos(i*3),.012+i*.0195),(LAY,0,.16+.03*math.sin(i*1.7)),1.25)
    put(namecard('#17150f','#efe9dc'),(.62,.12,.42),(-.32,0,-.14),1.35); box(.5,.10,.05,wood('walnut','#7a5030','#3d2414',(9,1.3,1.3)),(.60,-.02,.025),.01,(0,0,-.14)); put(namecard('#efe9dc','#17150f'),(-.35,-1.0,.014),(LAY,0,-.24),1.1); put(bubble(),(1.40,-.55,.09),(LAY+.08,0,-.3),.46); c=coin(); put(c,(.75,-1.05,.035),(LAY,0,.4),.40); return (0,-6.2,3.2),(.08,-.05,.30),62
def frame(k,size,spp,out,light=None):
    s=begin(spp,size,False); D={'slate':'apartment'}; world('apartment',.9,rot=1.9,fill=.5); area((-3.8,1.2,4.4),(1.6,2.0),760,(1,.94,.85)); area((3.6,-2.6,3.2),(2.4,2.4),190,(.93,.96,1)); area((-.4,4.6,3.4),(4,.8),190,(1,.96,.9))
    l,t,mm=globals()['S_'+k](); camera(l,t,mm,4.0,(t[0],-.05,.7)); w=box(30,.1,14,newm('back',{'taxtray':'#0b4f38','trident':'#3a322b','momentum':'#202224','vitrine':'#8f978f','cooks':'#8d8374','salon':'#0f5b43','shoebox':'#b9ae97','folio':'#1f3d31','ganga':'#3f0f16','software':'#7d8a83','films':'#1c1d1e','touch':'#c9bda6','launch':'#0b4634'}[k],.95),(0,6.5,6),.001); shot(W+out)
if __name__=='__main__':
    import time
    size=(int(sys.argv[2]),int(sys.argv[3])); 
    for k in sys.argv[1].split(','): t=time.time(); frame(k,size,int(sys.argv[4]),f'{sys.argv[5]}/{k}.png'); print(k,round(time.time()-t),flush=True)
