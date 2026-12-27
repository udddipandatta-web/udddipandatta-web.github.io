# Where the mark is in every frame of its turn: its faces are projected through the same camera and filled. python ftmask.py
import sys,os; sys.path.insert(0,'/home/user/w/b'); src=open('/home/user/w/b/ft4.py').read().split("if __name__=='__main__':")[0]; sys.argv=['x']; exec(src)
import cv2,numpy as np
w,h=1296,594; S=2; s=scene(w,h,4); os.makedirs(W+'fr/ftm',exist_ok=True); o=[x for x in bpy.data.objects if x.type=='MESH' and x.name.startswith('ft')][0]; cam=s.camera
V=np.array([v.co[:] for v in o.data.vertices]); Fc=[list(p.vertices) for p in o.data.polygons]; dg=bpy.context.evaluated_depsgraph_get(); PM=np.array(cam.calc_matrix_camera(dg,x=w,y=h))@np.array(cam.matrix_world.inverted())
def fill(f):
    a=-2*math.pi*(1-ease(f/TURN)); c,q=math.cos(a),math.sin(a); X=V@np.array([[c,q,0],[-q,c,0],[0,0,1]]); P=np.c_[X,np.ones(len(X))]@PM.T; p=P[:,:2]/P[:,3:]; p=np.c_[(p[:,0]*.5+.5)*w*S,(.5-p[:,1]*.5)*h*S]; m=np.zeros((h*S,w*S),np.uint8); p=(p*16).round().astype(np.int32)
    for q_ in Fc: cv2.fillPoly(m,[p[q_]],255,cv2.LINE_8,4)
    return m
for f in range(182):
    m=np.mean([cv2.resize(fill(max(0,f+d)),(w,h),interpolation=cv2.INTER_AREA).astype(np.float32) for d in ((-.2,0,.2) if f<170 else (0,))],0); cv2.imwrite(W+f'fr/ftm/{f:03d}.png',m.astype(np.uint8))
