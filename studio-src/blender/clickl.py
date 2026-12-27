# The three click clips in daylight. python clickl.py key a b spp
import sys,os,time
A=sys.argv[1:]; src=open('/home/user/w/b/click.py').read().split("if __name__=='__main__':")[0]; exec(src)
CL={'__name__':'csetl'}; sys.argv=['x']; exec(open('/home/user/w/b/csetl.py').read(),CL)
key,a,b,spp=A[0],int(A[1]),int(A[2]),int(A[3]); H=[]; CL['shot']=lambda p:None; sets.shot=cset.shot=lambda p:None; _put=sets.put
def put(o,loc,rot=(0,0,0),k=1):
    if o.name.split('.')[0]==key: H.append((o,loc,rot,k))
    return _put(o,loc,rot,k)
sets.put=put; CL['lscene'](key,(1280,720),spp,'x'); o,loc,rot,k=H[0]; r=C().scene.render; r.use_border=True; r.use_crop_to_border=False; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=REG[key]
out=W+f'fr/clkl/{key}'; os.makedirs(out,exist_ok=True)
for i in range(a,min(b,NF_[key])):
    q=f'{out}/{i:03d}.png'
    if os.path.exists(q): continue
    t=time.time(); bpy.data.objects.remove(o); o=at(key,i); _put(o,loc,rot,k); props.shot(q); print(key,i,round(time.time()-t,1),flush=True)
