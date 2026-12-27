# The things in the pan, built the way the real ones are built.
from real import *
from objs import ftpoly, FTS
import random
RF=W+'tex/rupee.ttf'; HK=W+'tex/hk.ttf'
def bone(): return plastic('bonep','#e9e4d8',.5,.10)
def chrome(): return steel('chrome','#d6d3cd',.16,(6,6,30),.10,.03)
def inkm(): return paperm('inkp','#1b1916',dirt=.02,rough=.6)
def grid(fx,nu,nv,m,uvn=None,uv=lambda u,v:(u,v)):
    V=[fx(i/nu,j/nv) for j in range(nv+1) for i in range(nu+1)]; F=[(j*(nu+1)+i,j*(nu+1)+i+1,(j+1)*(nu+1)+i+1,(j+1)*(nu+1)+i) for j in range(nv) for i in range(nu)]
    me=bpy.data.meshes.new('g'); me.from_pydata(V,[],F); u=me.uv_layers.new(name='img')
    for l in me.loops: k=l.vertex_index; u.data[l.index].uv=uv((k%(nu+1))/nu,(k//(nu+1))/nv)
    o=link(bpy.data.objects.new('g',me)); setm(o,m); return smooth(o,60)
def loft(sts,m,close=True):
    n=len(sts[0]); V=[p for s in sts for p in s]; F=[(i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k) for i in range(len(sts)-1) for k in range(n)]
    if close: F+=[tuple(range(n))[::-1],tuple((len(sts)-1)*n+k for k in range(n))]
    me=bpy.data.meshes.new('lo'); me.from_pydata(V,[],F); o=link(bpy.data.objects.new('lo',me)); act(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); setm(o,m); return smooth(o,42)
def cat(P,n):
    Q=[P[0]]+list(P)+[P[-1]]; out=[]
    for i in range(1,len(Q)-2):
        a,b,c,d=Q[i-1:i+3]
        for j in range(n):
            t=j/n; out.append(tuple(.5*(2*b[k]+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(-a[k]+3*b[k]-3*c[k]+d[k])*t**3) for k in range(len(a))))
    return out+[tuple(P[-1])]
def box(w,d,h,m,loc=(0,0,0),bev=.01,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1); o=C().active_object; o.scale=(w,d,h); C().view_layer.update(); bake_xf(o); b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3; o=tomesh(o); setm(o,m); move(o,loc,rot); return smooth(o)
def flat(o): move(o,rot=(-math.pi/2,0,0)); return o   # lay a facing thing on the table, face up
# ------------------------------------------------------------------ the pan
def pan():
    inside=steel('panin','#8f8982',.28,bmp=.10,fing=.24,tint=heat,radial=True); out=steel('panout','#b9b4ab',.26,bmp=.09,fing=.24,radial=True)
    I=[(0,.004),(.55,.0),(.76,.004),(.84,.02),(.90,.06),(1.09,.285),(1.125,.318),(1.15,.322)]; O=[(1.15,.322),(1.158,.312),(1.145,.298),(1.115,.27),(.935,.035),(.87,-.028),(.80,-.045),(0,-.045)]
    a=lathe(cat(I,6),inside,160); b=lathe(cat(O,6),out,160)
    if a.data.polygons[0].normal.z<0: a.data.flip_normals()
    if b.data.polygons[-1].normal.z>0: b.data.flip_normals()
    st=cat([(1.03,.215,.165),(1.12,.232,.15),(1.3,.262,.112),(1.6,.335,.092),(2.0,.425,.10),(2.4,.485,.125),(2.62,.50,.138),(2.74,.502,.115),(2.79,.50,.06)],7); t=.026
    def sec(x,z,w): return [(x,-w,z-t*.6),(x,-w,z+t*.8),(x,-w*.82,z+t*1.15),(x,-w*.45,z+t*.55),(x,0,z+t*.35),(x,w*.45,z+t*.55),(x,w*.82,z+t*1.15),(x,w,z+t*.8),(x,w,z-t*.6),(x,w*.5,z-t),(x,0,z-t*1.05),(x,-w*.5,z-t)]
    h=loft([sec(*s) for s in st],steel('handle','#bdb8b0',.27,(1.5,120,40),.14,.10,.26))
    hole=[(2.60+.052*math.cos(q)*1.5,.052*math.sin(q)) for q in [2*math.pi*i/28 for i in range(28)]]
    dk=newm('hole','#0d0c0b',.8); hl=grid(lambda u,v:(2.60+.085*v*math.cos(2*math.pi*u),.05*v*math.sin(2*math.pi*u),.5285),28,1,dk); rim=stroke([(0,0),(0,0)],.001,dk) if 0 else None
    r=[]
    cu=bpy.data.curves.new('w','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.008; s=cu.splines.new('POLY'); s.points.add(27)
    for p,(x,y) in zip(s.points,[(2.60+.087*math.cos(2*math.pi*i/28),.052*math.sin(2*math.pi*i/28)) for i in range(28)]): p.co=(x,y,.5285,1)
    s.use_cyclic_u=True; rim=tomesh(link(bpy.data.objects.new('rim',cu))); setm(rim,M['handle'])
    for x,y in((1.085,.085),(1.085,-.085),(1.0,0)): r.append(sphere(.036,chrome(),(x-.055,y,.262 if x>1.05 else .2),(1,1,.55),20))
    return join([a,b,h,hl,rim]+r,'pan')
# ------------------------------------------------------------------ the ten
def bubble():
    r=rrect(1.5,1.0,.25,14); i=[k for k,p in enumerate(r) if p[0]>.5 and p[1]<0]; k0=i[0]; body=r[:k0]+[(.55,-.5),(.66,-.52),(.80,-.60),(.93,-.66),(.86,-.55),(.79,-.40),(.75,-.24)]
    g=enamel('eg','#0b6b49'); w=enamel('ew','#efeadd'); s=chrome(); inn=[(x*.925+.004,y*.895) for x,y in body]
    P=[ext([body],.10,s,.03,-.05),ext([body,inn],.05,s,.016,.045),ext([inn],.02,g,.006,.052)]
    for y,ww in((.20,.98),(-.02,.72)):
        P+=[ext([rrect(ww+.05,.145,.07,8,-.55+ww/2,y),rrect(ww,.095,.047,8,-.55+ww/2,y)],.03,s,.007,.062),ext([rrect(ww,.095,.047,8,-.55+ww/2,y)],.018,w,.004,.064)]
    for dx in(0,.13): P.append(stroke([(.24+dx,-.27),(.32+dx,-.35),(.50+dx,-.17)],.026,s,.078,res=5))
    return join(P,'bubble')
def coin():
    ni=coinm('nickel','#bdb9b1','#4a4540'); br=coinm('brass','#c79a4a','#4f3412')
    n=150; mil=[((.62+(.006 if (k%2) else -.004))*math.cos(2*math.pi*k/(2*n)),(.62+(.006 if (k%2) else -.004))*math.sin(2*math.pi*k/(2*n))) for k in range(2*n)]
    P=[ext([mil],.10,ni,.012,-.05)]
    for s in(1,-1):
        A=[ext([circ(.612,120),circ(.565,120)],.03,ni,.010,.040),ext([circ(.425,96)],.020,br,.007,.042),ext([circ(.425,96),circ(.402,96)],.018,br,.006,.054),text('₹',RF,.60,.030,br,.050,.011,0,.02)]
        for k in range(60): a=2*math.pi*k/60; A.append(sphere(.0095,ni,(.538*math.cos(a),-.052,.538*math.sin(a)),(1,.7,1),8))
        for k in range(5): a=2*math.pi*k/5+.31; A.append(ext([[(.495*math.cos(a)+.022*math.cos(b)*(1 if j%2 else .45),.495*math.sin(a)+.022*math.sin(b)*(1 if j%2 else .45)) for j,b in enumerate([math.pi*q/5 for q in range(10)])]],.014,ni,.003,.048))
        if s<0: move(A,rot=(0,0,math.pi))
        P+=A
    return join(P,'coin')
def qr():
    wd=wood('walnut','#7a5030','#3d2414',(9,1.3,1.3)); pp=paperm('qrcard','#f0ebdf',dirt=.06)
    c=[ext([rrect(1.02,1.34,.05,8)],.028,pp,.005,-.014),plane_img(.86,.86,paperm('qrp',None,img=W+'tex/qr.png',dirt=.03),.0155,0,.12),text('SCAN FOR THE MENU',HK,.082,.002,inkm(),.0135,.0004,0,-.43),ext([rrect(.86,.006,.002,2,0,-.36)],.002,inkm(),.0004,.0135)]
    move(c,rot=(-.10,0,0)); move(c,(0,.0,.0)); b=box(1.16,.36,.20,wd,(0,0,-.66),.018); sl=box(1.05,.045,.012,newm('slot','#0a0705',1),(0,-.0,-.5605),.002)
    return join(c+[b,sl],'qr')
def page():
    cov=paperm('cloth','#1c4b38',dirt=.2,rough=.92); p=bsdf(cov); pp=paperm('leafs','#e6dcc6',dirt=.12); pg=paperm('pg',None,img=W+'tex/page.jpg',dirt=.08)
    ln=newm('block','#dccfb4',.9); lb=bsdf(ln); st=noise(ln,coords(ln,(.6,150,.6)),3,3); L(ln,mix(ln,rng(ln,st,.42,.6,0,.75),'#e9dfca','#8e7d5e'),lb.inputs['Base Color']); L(ln,bump(ln,st,.5,.01),lb.inputs['Normal'])
    W2,H2=.80,1.10; hh=lambda u:.035+.105*(math.sin(math.pi*min(1,.10+u*.92)**.62)**.8)*(1-.42*u); P=[]
    for s in(-1,1):
        P.append(ext([rrect(W2+.05,H2+.08,.02,4,s*(W2+.05)/2+s*.045,0)],.034,cov,.009,-.034))
        P.append(grid(lambda u,v:(s*(.012+u*W2),-hh(u),(v-.5)*H2),28,2,pg,uv=lambda u,v:((u if s>0 else 1-u),v)))
        P.append(grid(lambda u,v:(s*(.012+W2+.02*(1-v)),-hh(1)*v,(u-.5)*H2),2,8,ln))
        for e in(-.5,.5): P.append(grid(lambda u,v:(s*(.012+u*W2),-hh(u)*v,e*H2),28,8,ln))
    P.append(ext([rrect(.13,H2+.08,.02,4)],.03,cov,.012,-.045))
    P.append(grid(lambda u,v:(.012+math.sin(u*1.05)*.79,-(.10+.36*u**1.7+.03*math.sin(u*5)),(v-.5)*H2*.995),24,2,pg,uv=lambda u,v:(u,v)))
    rb=paperm('ribbon','#c04a28',dirt=.1,rough=.55); P.append(grid(lambda u,v:(-.05-.02*math.sin(u*7)+.03*v,-(.150-.05*u*u-.02*math.sin(u*9)),.5-u*1.28),30,1,rb))
    return join(P,'page')
def painting():
    w,h=.90,1.10; f=.15; oh=wood('oakh','#a67444','#6d4423',(9,1.4,1.4),.42); ov=wood('oakv','#a67444','#6d4423',(1.4,1.4,9),.42); a,b=w/2+f,h/2+f; P=[]
    T=[([(-a,b),(a,b),(w/2,h/2),(-w/2,h/2)],oh),([(-a,-b),(-w/2,-h/2),(w/2,-h/2),(a,-b)],oh),([(-a,-b),(-a,b),(-w/2,h/2),(-w/2,-h/2)],ov),([(a,b),(a,-b),(w/2,-h/2),(w/2,h/2)],ov)]
    for q,m in T: P.append(ext([q],.13,m,.010,-.05))
    mt=paperm('mat','#ece5d6',dirt=.03); P.append(ext([rrect(w+.02,h+.02,.002,2),rrect(w-.20,h-.24,.002,2)],.02,mt,.006,.0)); P.append(plane_img(w-.18,h-.22,paperm('art',None,img=W+'tex/painting.png',dirt=.04,rough=.7),.002)); P.append(ext([rrect(w+.2,h+.2,.01,2)],.02,card('backing','#8a6a48'),.003,-.045))
    g=newm('glass','#ffffff',.02); nt=g.node_tree; nt.nodes.clear(); o=nt.nodes.new('ShaderNodeOutputMaterial'); mx=nt.nodes.new('ShaderNodeMixShader'); fr=nt.nodes.new('ShaderNodeFresnel'); fr.inputs[0].default_value=1.45; tr=nt.nodes.new('ShaderNodeBsdfTransparent'); gl=nt.nodes.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.02
    for x,y in((fr.outputs[0],mx.inputs[0]),(tr.outputs[0],mx.inputs[1]),(gl.outputs[0],mx.inputs[2]),(mx.outputs[0],o.inputs[0])): nt.links.new(x,y)
    P.append(plane_img(w,h,g,.036)); return join(P,'painting')
def shoebox():
    k=card(); ki=card('kraftin','#b58c5f'); w,d,h,t=1.36,.86,.46,.022; P=[box(w,d,t,k,(0,0,0),.004)]
    for s in(-1,1): P+=[box(w,t,h,k,(0,s*(d/2-t/2),h/2),.005),box(t,d-2*t,h,k,(s*(w/2-t/2),0,h/2),.005)]
    import glob
    im=['shoebox-m','folio-m','momentum-m','trident-m','ganga-m','taxtray-m','cooks-m']; random.seed(4)
    for i in range(16):
        img=im[i%7]; m=paperm('ph'+img,None,img=W+'tex/s_'+img+'.png',dirt=.02,rough=.35); a=random.uniform(-.05,.05); ww=.40; hh=.76; o=[plane_img(ww,hh,m,.006),ext([rrect(ww+.05,hh+.05,.012,3)],.008,paperm('white','#efe9dd',dirt=.05),.002,-.003)]
        x=random.choice((-.42,-.02,.40))+random.uniform(-.05,.05); move(o,(x,.33-i*.041,.415+random.uniform(-.02,.13)),(random.uniform(-.13,-.03),a,random.uniform(-.05,.05))); P+=o
    ld=[box(w+.05,d+.05,t,k,(0,0,.15),.005)]+[box(w+.05,t,.16,k,(0,s*(d/2+.015),.075),.005) for s in(-1,1)]+[box(t,d+.05,.16,k,(s*(w/2+.015),0,.075),.005) for s in(-1,1)]
    move(ld,rot=(1.30,0,0)); move(ld,(0,.62,.14)); P+=ld
    o=join(P,'shoebox'); return move(o,(0,0,-.35))
def salon():
    st=steel('shear','#cbc8c2',.15,(1.4,1.4,90),.10,.03,.10); P=[]
    for k in(-1,1):
        bl=[(-.075,-.02),(-.055,.10),(-.012,.92),(.012,.945),(.03,.90),(.088,.10),(.085,-.05),(.02,-.10)]; q=cat(bl+[bl[0]],5)[:-1]
        b=ext([[(k*x,y) for x,y in q]],.045,st,.012,.0); sh=cat([(k*.02,-.02,.0),(-k*.05,-.20,.0),(-k*.12,-.42,.0),(-k*.155,-.58,.0)],6); s=stroke(sh,.052,st,.022,res=6)
        r=stroke([(-k*.27+.155*math.cos(a)*.86+k*.03,-.735+.175*math.sin(a)) for a in [2*math.pi*i/48 for i in range(48)]],.036,st,.022,True,8); A=[b,s,r]
        if k>0: A.append(stroke([(-.27-.10,-.88),(-.40,-.98),(-.46,-1.02)],.024,st,.022,res=6))
        move(A,rot=(0,k*.21,0)); move(A,(0,-.024*k-.024,0)); P+=A
    sc=cyl(.062,.05,coinm('brass','#c79a4a','#4f3412'),(0,-.07,0),(math.pi/2,0,0),.010,40); sl=box(.10,.01,.013,newm('hole','#0d0c0b',.8),(0,-.094,0),.001,(0,.5,0)); return move(join(P+[sc,sl],'salon'),(0,0,.05))
def cloche(R=.62,items=False):
    s=steel('clo','#cfccc6',.13,(1.5,1.5,70),.09,.025,.16); pr=[(R*math.sin(a),R*.86*math.cos(a)) for a in [math.pi/2*i/36 for i in range(37)]]+[(R+.012,-.004),(R+.030,-.012),(R+.032,-.024),(R+.014,-.030),(R-.01,-.026)]
    d=lathe(pr,s,140); kn=lathe(cat([(0,.18),(.045,.172),(.062,.135),(.045,.095),(.022,.07),(.020,.03),(.05,.008),(.055,0)],5),s,48); move(kn,(0,0,R*.86-.006)); return [d,kn]
def cooks():
    s=steel('plt','#c4c0b9',.2,radial=True); t=lathe(cat([(0,-.03),(.5,-.03),(.66,-.028),(.78,.0),(.84,.018),(.85,.010),(.79,-.022),(.6,-.055),(0,-.055)],4),s,140); return move(join(cloche()+[t],'cooks'),(0,0,-.26))
def ganga():
    cv=paperm('cover',None,img=W+'tex/menu.png',dirt=.10,rough=.62); bk=paperm('coverb','#6d1420',dirt=.12,rough=.62); lf=paperm('leaf2','#eee6d6',dirt=.06); w,h=.92,1.307; P=[]
    P.append(ext([rrect(w,h,.012,3)],.012,bk,.002,-.03))
    for i in range(9): P.append(grid(lambda u,v:((u-.5)*w-.004*i*u,.014-.0065*i-.010*i*u**1.5*.55-.004*math.sin(u*3+i),(v-.5)*(h-.012)),16,1,lf))
    f=lambda u:-.05-.23*u**1.7+.010*math.sin(u*3.1)
    P+=[grid(lambda u,v:((u**1.02-.5)*w-.05*u*u,f(u),(v-.5)*h),26,2,cv),grid(lambda u,v:((u**1.02-.5)*w-.05*u*u,f(u)+.011,(v-.5)*h),26,2,lf)]
    for z in(-.36,.36): P.append(stroke([(-w/2-.004,z-.045),(-w/2-.004,z+.045)],.006,chrome(),.02))
    return join(P,'ganga')
def pad():
    half=[(0,.40),(.30,.41),(.52,.44),(.72,.38),(.86,.20),(.97,-.10),(1.02,-.38),(.93,-.56),(.78,-.55),(.62,-.38),(.45,-.21),(.25,-.17),(0,-.17)]; full=half+[(-x,y) for x,y in half[-2:0:-1]]; q=cat(full+[full[0]],8)[:-1]
    b=plastic('padb','#d9d3c6',.55,.16); d=plastic('padd','#26241f',.5,.16); g=plastic('padg','#3a3732',.62,.3); P=[ext([q],.185,b,.115,.004,10),ext([q],.185,b,.115,-.186,10),ext([[(x*.988,(y+.05)*.986-.05) for x,y in q]],.05,newm('seam','#15130f',.9),.004,-.022)]
    f=.178; dp=[(x-.52,y+.13) for x,y in [(-.055,-.17),(.055,-.17),(.055,-.055),(.17,-.055),(.17,.055),(.055,.055),(.055,.17),(-.055,.17),(-.055,.055),(-.17,.055),(-.17,-.055),(-.055,-.055)]]
    P+=[ext([circ(.215,64,-.52,.13)],.012,d,.004,f-.004),ext([dp],.05,d,.014,f+.004)]
    for a in range(4): t=math.pi/2*a; P.append(ext([[(-.52+.118*math.cos(t)+.018*math.cos(t+z),.13+.118*math.sin(t)+.018*math.sin(t+z)) for z in(0,2.2,-2.2)]],.004,b,.001,f+.0535))
    P.append(ext([circ(.215,64,.52,.13)],.012,d,.004,f-.004))
    for dx,dy,c,ch in((0,.115,'#2f7d5c','Y'),(.115,0,'#c0502f','B'),(0,-.115,'#d9d3c6','A'),(-.115,0,'#5b7fa0','X')):
        P+=[cyl(.056,.075,d,(.52+dx,-f-.022,.13+dy),(math.pi/2,0,0),.018,40),text(ch,HK,.066,.003,paperm('lg'+ch,c,dirt=0),f+.0585,.0004,.52+dx,.13+dy)]
    for x in(-.25,.25):
        P+=[ext([circ(.15,64,x,-.06),circ(.112,64,x,-.06)],.03,d,.010,f-.012),cyl(.05,.14,g,(x,-f-.04,-.06),(math.pi/2,0,0),.004,32)]; tp=lathe([(0,.0),(.055,.002),(.080,.016),(.094,.022),(.102,.012),(.102,-.018),(.088,-.03)],g,60); move(tp,rot=(math.pi/2,0,0)); move(tp,(x,-f-.12,-.06)); P.append(tp)
        for k in range(30): a=2*math.pi*k/30; P.append(box(.006,.022,.012,g,(x+.102*math.cos(a),-f-.115,-.06+.102*math.sin(a)),.002,(0,-a,0)))
    for x,t in((-.115,'SELECT'),(.115,'START')): P+=[ext([rrect(.10,.036,.018,5,x,.225)],.022,d,.006,f-.002),text(t,HK,.034,.002,paperm('lgt','#6f695d',dirt=0),f+.0005,.0002,x,.168)]
    P+=[ext([ftpoly(k,1/2300)],.004,[d,plastic('cp','#d9512f'),plastic('gp','#0b6b49')][k],.0006,f-.0005) for k in range(3)] if 0 else []
    for o in [ext([ftpoly(k,1/2600)],.004,[d,plastic('cp','#d9512f'),plastic('gp','#0b6b49')][k],.0006,f-.001) for k in range(3)]: move(o,(0,0,.325)); P.append(o)
    for s in(-1,1): P+=[ext([rrect(.38,.10,.045,6,s*.56,.425)],.13,d,.035,-.02),ext([rrect(.30,.14,.05,6,s*.57,.41)],.14,g,.04,-.19)]
    for x,y in((-.80,-.30),(.80,-.30)): P.append(cyl(.018,.01,newm('screw','#55514a',.4,1),(x,-f+.02,y),(math.pi/2,0,0),.002,16))
    return join(P,'pad')
TEN=[bubble,qr,coin,page,painting,shoebox,salon,cooks,ganga,pad]
