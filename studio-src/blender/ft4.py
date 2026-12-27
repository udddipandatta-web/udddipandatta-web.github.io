# The mark in brushed steel: one slow full turn on wet black stone while a light passes over it, then it stands facing you. python ft4.py a b step w h spp out
from props import *
NF=182; TURN=170; SW=180   # frames, 30 a second: the turn ends at TURN, the light has left by SW
def ease(t):
    """slow away, long run out"""
    t=max(0,min(1,t)); a=.28; v=2; return v*t*t/(2*a) if t<a else 1-v*(1-t)**2/(2*(1-a))
def scene(w,h,spp):
    s=begin(spp,(w,h)); s.render.fps=30; world('studio',.34,rot=2.2,fill=.10); k=1/160
    st=steel('ftsteel','#c6c2bb',.20,(90,1.4,1.4),.12,.05,.14); cr=enamel('fc','#e24a26'); gr_=enamel('fg','#0b6b49'); P=[]
    for i,m in enumerate((st,cr,gr_)):
        q=[ftpoly(i,k)]; P.append(ext(q,.34,st,.018,-.17,4))
        if i: 
            xs=[p[0] for p in q[0]]; ys=[p[1] for p in q[0]]; cx,cy=sum(xs)/4,sum(ys)/4; xc=lambda y:cx+(y-cy)*(722.799-546.307)/310; P.append(ext([[(xc(y)+(x-xc(y))*.86,cy+(y-cy)*.975) for x,y in q[0]]],.014,m,.005,.170)); P.append(ext([[(xc(y)+(x-xc(y))*.86,cy+(y-cy)*.975) for x,y in q[0]]],.014,m,.005,-.184))
    o=join(P,'ft'); sd=steel('ftside','#b9b4ac',.34,(3,3,3),.05,.004,.06); o.data.materials.append(sd); n=len(o.data.materials)-1
    for p in o.data.polygons:
        if abs(p.normal.y)<.35 and o.data.materials[p.material_index].name==st.name: p.material_index=n
    z=min(v.co.z for v in o.data.vertices); o.data.transform(Matrix.Translation((0,0,-z)))
    fl=newm('dark','#0f0e0d',.22,coat=.4); nt=fl.node_tree; p=bsdf(fl); n=noise(fl,coords(fl),1.4,8); L(fl,rng(fl,n,.3,.7,.17,.36),p.inputs['Roughness'])
    g=box(24,14,.02,fl,(0,2,-.01),.001)
    out=nt.nodes['Material Output']; mx=N(fl,'ShaderNodeMixShader'); tr=N(fl,'ShaderNodeBsdfTransparent'); gt=N(fl,'ShaderNodeVectorMath'); gt.operation='LENGTH'; L(fl,coords(fl,(.19,.34,0)),gt.inputs[0]); L(fl,rng(fl,gt.outputs['Value'],.25,1.0,0,1),mx.inputs[0]); L(fl,p.outputs[0],mx.inputs[1]); L(fl,tr.outputs[0],mx.inputs[2]); L(fl,mx.outputs[0],out.inputs['Surface'])
    area((-3.5,3.2,4.0),(5,.6),160,(1,.95,.88)); area((-3.2,-5.5,3.6),(3,2.2),95,(1,.96,.9)); area((4.5,-1.5,3.2),(1.2,3),70,(.92,.96,1))
    area((6.5,2.2,1.4),(.8,3.4),150,(1,.97,.93)); area((-6.5,2.2,1.4),(.8,3.4),150,(1,.97,.93))
    area((-3.6,-9.4,2.0),(5.2,1.9),165,(1,.975,.94),(-1.2,0,.9))   # a card behind the camera that only the letters mirror
    for m in (cr,gr_): bsdf(m).inputs['Coat Weight'].default_value=.45
    sw=area((-7,-4.2,2.6),(.55,4.2),300,(1,.965,.90),(0,0,.9)) or bpy.context.scene.objects[-1]
    sw=[x for x in bpy.data.objects if x.type=='LIGHT'][-1]
    for f in range(NF+1):
        t=min(1,f/SW); e=t*t*(3-2*t); x=-7.5+19.5*e; sw.location=(x,-4.4,2.7); sw.rotation_euler=(Vector((x*.35,0,.95))-sw.location).to_track_quat('-Z','Y').to_euler(); sw.keyframe_insert('location',frame=f); sw.keyframe_insert('rotation_euler',frame=f)
        a=ease(f/TURN); o.rotation_euler=(0,0,-2*math.pi*(1-a)); o.keyframe_insert('rotation_euler',frame=f);
    camera((.0,-11.4,1.55),(0,0,1.0),62,5.6,(0,-.2,1)); s.render.use_motion_blur=True; return s
if __name__=='__main__':
    import os,time
    a,b,st,w,h,spp=map(int,sys.argv[1:7]); out=sys.argv[7]; os.makedirs(W+out,exist_ok=True); s=scene(w,h,spp)
    for f in range(a,min(b,SW+1),st):
        q=W+f'{out}/{f:03d}.png'
        if os.path.exists(q): continue
        s.frame_set(f); t=time.time(); shot(q); print(f,round(time.time()-t,1),flush=True)
