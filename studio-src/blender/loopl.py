# The looping pan on beige, for the light side of the site: same toss, same camera, daylight. python loopl.py CLIP a b step w h spp out
import sys,os
exec(open('/home/user/w/b/loopr.py').read().split("if __name__=='__main__':")[0])
def light(clip,w,h,spp):
    s=setup(clip,w,h,spp); world('studio',.62,rot=.6,fill=.55)
    for o in list(s.objects):
        if o.type=='LIGHT': o.data.energy*=0 if o.name=='wash' else .62; o.light_linking.receiver_collection=None
        if o.type=='MESH' and o.data.materials and o.data.materials[0] and o.data.materials[0].name in('wet','bk'):
            if o.data.materials[0].name=='bk': bpy.data.objects.remove(o)
            else:
                # one sweep of warm paper, floor into wall
                bpy.data.objects.remove(o)
    pts=[(-9,0)]+[(5+3.2*math.sin(a),3.2-3.2*math.cos(a)) for a in [i/24*math.pi/2 for i in range(25)]]+[(8.2,22)]
    m=newm('paperb','#d6c8ad',.66); q=bsdf(m); co=coords(m); L(m,bump(m,noise(m,co,60,4),.05,.004),q.inputs['Normal'])
    o=grid(lambda u,v:(-24+48*u,)+tuple(np_i(pts,v)),2,120,m); 
    s.view_settings.exposure=float(os.environ.get('EX','-0.12')); return s
def np_i(P,v):
    x=v*(len(P)-1); i=min(int(x),len(P)-2); f=x-i; return (P[i][0]*(1-f)+P[i+1][0]*f,P[i][1]*(1-f)+P[i+1][1]*f)
if __name__=='__main__':
    clip=ARGS[0]; a,b,st,w,h,spp=map(int,ARGS[1:7]); out=W+ARGS[7]; os.makedirs(out,exist_ok=True); s=light(clip,w,h,spp); s.render.use_border=w<2000 and not os.environ.get('FULL'); s.render.use_crop_to_border=False; s.render.border_min_x,s.render.border_max_x,s.render.border_min_y,s.render.border_max_y=.42,1,0,1; s.render.use_motion_blur=True; s.render.motion_blur_shutter=.9
    for f in range(a,min(b,LEN),st):
        q=f'{out}/{clip}{f:03d}.png'
        if os.path.exists(q): continue
        s.frame_set(f); t=time.time(); shot(q); print(clip,f,round(time.time()-t,1),flush=True)
