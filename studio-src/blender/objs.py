from lib import *
RF=W+'tex/rupee.ttf'
def P(n):
    return {'ink':lambda:mat('ink',INK,.38,coat=.4),'bone':lambda:mat('bone','#f1efe8',.5),'coral':lambda:mat('coral',CORAL,.42,coat=.25),'green':lambda:mat('green',GREEN,.42,coat=.25),
     'steel':lambda:brushed('steel'),'iron':lambda:mat('iron','#2a2a2d',.42,.85),'slate':lambda:mat('slate','#4a4952',.42,coat=.3),'pansteel':lambda:brushed('pansteel','#c4c6ca',.3,(3,3,60)),'panin':lambda:brushed('panin','#6f7075',.36,(40,40,2)),'char':lambda:mat('char','#26252a',.5,coat=.2),'paper':lambda:mat('paper','#f7f6f2',.8),'grey':lambda:mat('grey','#b9b7af',.6),'dgreen':lambda:mat('dgreen','#065a3e',.5),'dcoral':lambda:mat('dcoral','#d8431f',.5)}[n]()
def pan():
    pr=[(0,.0),(.78,.0),(.86,.015),(1.10,.30),(1.13,.315),(1.145,.30),(1.13,.285),(.90,-.02),(.84,-.045),(0,-.045)]
    inn=lathe(pr[:5],P('panin'),96); out=lathe(pr[4:],P('pansteel'),96); b=inn
    if inn.data.polygons[0].normal.z<0: inn.data.flip_normals()
    if out.data.polygons[-1].normal.z>0: out.data.flip_normals()
    # long flat handle, riveted, rising away from the rim
    pts=[(1.02,.20,.15),(1.22,.235,.12),(1.5,.31,.095),(1.9,.40,.095),(2.35,.47,.12),(2.62,.485,.135),(2.74,.485,.09)]
    V=[];F=[]; t=.028
    for x,z,w in pts:
        V+=[(x,-w,z-t),(x,w,z-t),(x,w,z+t),(x,-w,z+t)]
    for i in range(len(pts)-1):
        a=i*4; c=a+4
        for k in range(4): F.append((a+k,a+(k+1)%4,c+(k+1)%4,c+k))
    F+= [(3,2,1,0),(len(V)-4,len(V)-3,len(V)-2,len(V)-1)]
    me=bpy.data.meshes.new('h'); me.from_pydata(V,[],F); h=link(bpy.data.objects.new('h',me)); act(h); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    m=h.modifiers.new('b','BEVEL'); m.width=.02; m.segments=3; h=tomesh(h); setm(h,P('steel')); smooth(h)
    L=[b,out,h]
    for x,y in((1.0,.07),(1.0,-.07),(.93,0)): L.append(sphere(.034,P('steel'),(x-.03,y,.21),(1,1,.6),16))
    return join(L,'pan')
def bubble():
    r=rrect(1.5,1.0,.24,10); 
    # tail at the lower right
    i=[k for k,p in enumerate(r) if p[0]>.5 and p[1]<0]; body=[p for k,p in enumerate(r) if k not in i]; k0=i[0]
    q=r[:k0]+[(.55,-.5),(.66,-.52),(.80,-.60),(.93,-.66),(.86,-.55),(.79,-.40),(.75,-.24)]
    L=[ext([q],.26,P('green'),.045)]
    for y,w in((.20,.98),(-.02,.72)): L.append(ext([rrect(w,.095,.047,6,-.55+w/2,y)],.05,P('bone'),.012,.245))
    for dx in(0,.13): L.append(stroke([(.24+dx,-.27),(.32+dx,-.35),(.50+dx,-.17)],.024,P('bone'),.27))
    return join(L,'bubble')
def coin():
    G=mat('gold','#e9b23f',.24,.95) if False else mat('coinm','#ff6a42',.30,.55,coat=.5); D=mat('coind','#c93d19',.42,.5)
    L=[ext([circ(.62,72)],.16,G,.028,-.08),]
    for s in(1,-1):
        rg=ext([circ(.585,72),circ(.50,72)],.05,G,.012,.075); face=ext([circ(.5,72)],.02,D,.002,.075); ru=text('₹',RF,.92,.05,mat('bone','#f1efe8',.5),.085,.01)
        dots=[sphere(.017,G,(.455*math.cos(a),-.1,.455*math.sin(a)),seg=8) for a in [2*math.pi*i/36 for i in range(36)]]
        A=[rg,face,ru]+dots
        if s<0: move(A,rot=(0,0,math.pi))
        L+=A
    return join(L,'coin')
def qr():
    wood=P('coral')
    L=[ext([rrect(1.06,1.34,.09,8)],.07,P('bone'),.018,-.035),plane_img(.9,.9,mat('qr',None,.6,img=W+'tex/qr.png'),.037,0,.13)]
    L.append(text('SCAN',W+'tex/hk.ttf',.17,.012,P('ink'),.036,.001,0,-.47))
    L.append(ext([rrect(1.2,.13,.05,6,0,-.70)],.42,wood,.03,-.21))
    return join(L,'qr')
def page():
    # an open book, one leaf lifting
    cov=ext([rrect(1.62,1.08,.05,6)],.05,P('green'),.015,-.06)
    f=lambda s:(lambda u,v:.13*math.sin(math.pi*min(1,(u if s>0 else 1-u)*1.02)**.55)*(1))
    L=[cov]; pg=mat('pg',None,.75,img=W+'tex/page.jpg')
    for s in(-1,1):
        for k in range(3):
            L.append(plane_img(.76,1.0,P('paper') if k<2 else pg,.0+k*.012,s*.385,0,f(s),14))
    lf=plane_img(.76,1.0,pg,0,.38,0,lambda u,v:.10*math.sin(math.pi*u)+.0,14); move(lf,(0,-.05,0)); move(lf,rot=(0,0,-1.0)); L.append(lf)
    return join(L,'page')
def painting():
    w,h=.92,1.12; L=[]
    fr=P('bone')
    L.append(ext([rrect(w+.34,h+.34,.02,2),rrect(w+.02,h+.02,.005,2)],.14,fr,.03,-.04))
    L.append(ext([rrect(w+.12,h+.12,.01,2),rrect(w-.02,h-.02,.005,2)],.07,P('coral'),.016,-.02))
    L.append(plane_img(w,h,mat('art',None,.6,img=W+'tex/painting.png'),0)); L.append(ext([rrect(w+.2,h+.2,.01,2)],.03,P('char'),.004,-.05))
    return join(L,'painting')
def pad():
    q=[]
    half=[(0,.40),(.30,.41),(.52,.44),(.72,.38),(.86,.20),(.97,-.10),(1.02,-.38),(.93,-.56),(.78,-.55),(.62,-.38),(.45,-.21),(.25,-.17),(0,-.17)]
    # smooth outline through the points
    full=half+[(-x,y) for x,y in half[-2:0:-1]]
    n=len(full)
    for i in range(n):
        a,b,c,d=[full[(i+k)%n] for k in(-1,0,1,2)]
        for t in [j/6 for j in range(6)]:
            q.append(tuple(.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(-a[k]+3*b[k]-3*c[k]+d[k])*t**3) for k in(0,1)))
    L=[ext([q],.34,P('bone'),.13,-.17,8)]
    f=.17
    L.append(ext([[(x-.52,y+.13) for x,y in [(-.06,-.17),(.06,-.17),(.06,-.06),(.17,-.06),(.17,.06),(.06,.06),(.06,.17),(-.06,.17),(-.06,.06),(-.17,.06),(-.17,-.06),(-.06,-.06)]]],.07,P('ink'),.012,f-.02))
    for dx,dy,c in((.12,0,'coral'),(-.12,0,'green'),(0,.12,'ink'),(0,-.12,'ink')): L.append(cyl(.062,.09,P(c),(.52+dx,-f-.01,.13+dy),(math.pi/2,0,0),.02,24))
    for x in(-.24,.24):
        L.append(cyl(.135,.05,P('char'),(x,-f-.005,-.05),(math.pi/2,0,0),.02,32)); L.append(cyl(.09,.13,P('ink'),(x,-f-.06,-.05),(math.pi/2,0,0),.03,32))
    for x in(-.1,.1): L.append(ext([rrect(.1,.04,.02,4,x,.24)],.03,P('ink'),.006,f-.005))
    for s in(-1,1): L.append(ext([rrect(.36,.12,.05,5,s*.56,.44)],.16,P('ink'),.03,-.08))
    return join(L,'pad')
def tile(name,base,glyph):
    L=[ext([rrect(1.04,1.04,.24,10)],.2,P(base),.05,-.1)]+glyph(); return join(L,name)
def g_shoebox():
    b=lambda P0,c,z:ext([P0],.09,P(c),.014,z)
    rot=lambda R,a,cx,cy:[(cx+(x*math.cos(a)-y*math.sin(a)),cy+(x*math.sin(a)+y*math.cos(a))) for x,y in R]
    return [b(rot(rrect(.22,.36,.03,3),.18,-.10,.13),'coral',.07),b(rot(rrect(.22,.36,.03,3),-.16,.10,.14),'green',.09),b(rrect(.62,.34,.03,3,0,-.18),'ink',.11),b(rot(rrect(.72,.09,.02,3),.06,0,.02),'ink',.14),ext([rrect(.22,.10,.01,2,0,-.2)],.02,P('bone'),.003,.195)]
def g_scissors():
    s=P('bone'); L=[]
    for k in(-1,1):
        L.append(ext([[(k*a,b) for a,b in [(-.02,-.08),(.05,-.10),(.20,.34),(.15,.36)]]],.05,P('steel'),.01,.1+.03*(k>0)))
        L.append(stroke([(-k*.15+.105*math.cos(t),-.25+.105*math.sin(t)) for t in [2*math.pi*i/28 for i in range(28)]],.035,P('coral'),.14,True))
        L.append(stroke([(k*.0,-.05),(-k*.09,-.165)],.035,P('coral'),.14))
    L.append(sphere(.035,P('bone'),(0,-.17,-.04),seg=16)); return L
def dome(r=.32,cx=0,cy=0,z=.09,m='bone',base='bone'):
    pr=[(r*math.sin(a),r*.92*math.cos(a)) for a in [math.pi/2*i/12 for i in range(13)]]
    d=lathe(pr,P(m),40); d.data.transform(Matrix.Diagonal((1,.5,1,1))); move(d,(cx,-z-.06,cy)); k=sphere(.05,P(m),(cx,-z-.06,cy+r*.92+.035),seg=16)
    pl=ext([rrect(r*2.5,.07,.034,6,cx,cy-.035)],.24,P(base),.02,z-.04); return [d,k,pl]
def g_cloche(): return dome(.29,0,-.12,.09)
def g_river():
    L=[]
    for j,(c,y) in enumerate((('bone',.17),('coral',.0),('bone',-.17))): L.append(stroke([(-.32+.64*i/40,y+.055*math.sin(i/40*4*math.pi+j*.5)) for i in range(41)],.045,P(c),.11,res=4))
    return L
def shoebox(): return tile('shoebox','bone',g_shoebox)
def salon(): return tile('salon','slate',g_scissors)
def cooks(): return tile('cooks','coral',g_cloche)
def ganga(): return tile('ganga','green',g_river)
HERO=[pan,bubble,coin,qr,page,painting,pad,shoebox,salon,cooks,ganga]
# ---- service icons
def s_apps():
    L=[ext([rrect(.86,1.6,.13,8)],.12,P('ink'),.03,-.06),ext([rrect(.76,1.5,.09,8)],.012,P('bone'),.003,.058)]
    L+=[ext([rrect(.62,.40,.05,5,0,.44)],.05,P('green'),.012,.068),ext([rrect(.29,.30,.04,5,-.165,.02)],.05,P('coral'),.012,.068),ext([rrect(.29,.30,.04,5,.165,.02)],.05,P('ink'),.012,.068)]
    for k in range(3): L.append(ext([rrect(.62-.12*k,.07,.03,4,-.06*k,-.25-.14*k)],.03,P('grey'),.008,.068))
    return join(L,'s1')
def s_web():
    L=[ext([rrect(1.6,1.14,.07,6)],.10,P('bone'),.02,-.05),ext([rrect(1.6,.17,.06,6,0,.485)],.12,P('ink'),.02,-.055)]
    L+=[ext([rrect(.62,.12,.02,3,-.38,.23)],.03,P('ink'),.006,.048),ext([rrect(.46,.12,.02,3,-.46,.06)],.03,P('ink'),.006,.048),ext([rrect(.36,.13,.06,5,-.51,-.2)],.05,P('coral'),.012,.048),ext([rrect(.58,.70,.04,5,.41,-.04)],.05,P('green'),.012,.048)]
    a=[(0,0),(0,-.42),(.10,-.33),(.17,-.48),(.245,-.445),(.175,-.30),(.31,-.30)]; L.append(ext([[(x-.30,y-.12) for x,y in a]],.08,P('ink'),.012,.18)); return join(L,'s2')
def s_auto():
    n=10; g=[]
    for i in range(n):
        for da,r in((-.5,.60),(-.28,.76),(.28,.76),(.5,.60)): a=2*math.pi*(i+da*.62)/n; g.append((r*math.cos(a),r*math.sin(a)))
    G=ext([g,circ(.36,40)],.2,P('ink'),.03,-.24); b=bubble(); b.data.transform(Matrix.Scale(.72,4)); move(b,(.18,-.12,-.18)); return join([G,b],'s3')
def s_clap():
    L=[ext([rrect(1.5,.92,.05,5,0,-.2)],.16,P('ink'),.02,-.08)]
    st=[]
    for k,(y,a,c) in enumerate(((.33,0,1),(.53,.28,1))):
        A=[ext([rrect(1.5,.17,.02,3)],.17,P('ink'),.015,-.085)]
        for i in range(4): x=-.62+i*.36; A.append(ext([[(x,-.085),(x+.17,-.085),(x+.26,.085),(x+.09,.085)]],.19,P('bone'),.004,-.095))
        for o in A:
            if a: move(o,(.75,0,0)); move(o,rot=(0,-a,0)); move(o,(-.75,0,0))
            move(o,(0,0,y))
        L+=A
    L.append(ext([[(-.15,-.42),(.26,-.18),(-.15,.06)]],.05,P('coral'),.012,.078)); return join(L,'s4')
def s_reel():
    holes=[circ(.17,28,.40*math.cos(a),.40*math.sin(a)) for a in [2*math.pi*i/5+.3 for i in range(5)]]
    L=[ext([circ(.78,72)]+holes+[circ(.07,20)],.05,P('steel'),.012,.12),ext([circ(.78,72)]+holes+[circ(.07,20)],.05,P('steel'),.012,-.17),ext([circ(.66,64),circ(.20,32)],.24,P('ink'),.01,-.12)]
    f=[(.0,-.66),(.4,-.70),(.7,-.80),(.95,-.78),(1.1,-.66)]; V=[];F=[]
    for x,y in f: V+=[(x,-.1,y),(x,.1,y)]
    for i in range(4): F.append((2*i,2*i+1,2*i+3,2*i+2))
    me=bpy.data.meshes.new('f'); me.from_pydata(V,[],F); o=link(bpy.data.objects.new('f',me)); m=o.modifiers.new('s','SUBSURF'); m.levels=3; m=o.modifiers.new('t','SOLIDIFY'); m.thickness=.02; o=setm(tomesh(o),P('coral')); L.append(smooth(o,60)); return join(L,'s5')
def s_qr(): return qr()
def s_pad(): return pad()
def s_3d():
    # a cloche, half finished steel, half still wire
    r=.72; pr=[(r*math.sin(a),r*.9*math.cos(a)) for a in [math.pi/2*i/8 for i in range(9)]]
    a=lathe(pr,P('steel'),24); b=lathe(pr,P('coral'),24)
    import bmesh
    for o,s in((a,-1),(b,1)):
        bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.calc_center_median().x*s<0],context='FACES'); bm.to_mesh(o.data); bm.free()
    m=b.modifiers.new('w','WIREFRAME'); m.thickness=.028; m.use_even_offset=False; b=setm(tomesh(b),P('coral'))
    m=a.modifiers.new('s','SOLIDIFY'); m.thickness=.03; a=setm(tomesh(a),P('steel')); smooth(a,50)
    L=[a,b,sphere(.09,P('steel'),(0,0,.76),seg=24),lathe([(0,-.09),(.8,-.09),(.93,-.04),(.94,-.01),(.8,-.03),(0,-.03)],P('ink'),64)]; o=join(L,'s8'); move(o,(0,0,-.32)); return o
FTS=[("266.954,385.0 673.198,385.0 639.683,443.867 543.819,443.867 481.202,695.0 422.304,695.0 484.919,443.867 311.318,443.867 294.298,512.133 396.591,512.133 369.52,571.0 279.619,571.0 248.702,695.0 189.817,695.0",0),("722.799,385.0 781.698,385.0 605.205,695.0 546.307,695.0",1),("831.299,385.0 890.198,385.0 713.705,695.0 654.806,695.0",2)]
def ftpoly(k,s): return [((float(a.split(',')[0])-540)*s,-(float(a.split(',')[1])-540)*s) for a in FTS[k][0].split()]
def ft(d=.3,s=1/330,name='ft'):
    st=brushed('steelft','#d3d5d8',.24,(2,2,70))
    cm=mat('cm',CORAL,.28,.35,coat=.5); gm=mat('gm','#0a8a5f',.28,.35,coat=.5)
    return join([ext([ftpoly(k,s)],d,[st,cm,gm][k],.016,-d/2,4) for k in range(3)],name)
def s_brand():
    # rubber stamp above its own print
    L=[]; b=ext([rrect(1.24,.66,.06,5)],.12,P('ink'),.02); 
    move(b,(0,0,0),(-math.pi/2,0,0)); move(b,(0,0,-.32)); L.append(b)
    L.append(lathe([(0,.0),(.30,.0),(.30,.06),(.15,.16),(.11,.32),(.13,.46),(.21,.60),(.22,.74),(.13,.86),(0,.89)][::-1],P('coral'),40)); move(L[-1],(0,0,-.32))
    pl=ext([rrect(1.7,1.5,.04,4)],.02,P('bone'),.004); move(pl,rot=(-math.pi/2,0,0)); move(pl,(0,0,-.62)); L.append(pl)
    for k in range(3):
        q=ext([ftpoly(k,1/560)],.006,P(['ink','coral','green'][k]),.001); move(q,rot=(-math.pi/2,0,0)); move(q,(.0,-.36,-.597)); L.append(q)
    return join(L,'s9')
SERV=[s_apps,s_web,s_auto,s_clap,s_reel,s_qr,s_pad,s_3d,s_brand]
