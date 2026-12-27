# The three click clips: only the moving part was rendered; it's set back into the finished picture. python clips.py KEY...
import sys; KS=sys.argv[1:]; sys.path.insert(0,'/home/user/w/b'); sys.argv=['x','none']
import cv2,numpy as np,glob,subprocess,os
from comp4 import grade,w8,R
REG=dict(salon=(.66,1,.16,.50),cooks=(.74,1,.18,.86),ganga=(.24,.66,.16,.80))
for k in KS:
    full=grade(cv2.resize(cv2.imread(f'/home/user/w/fr/cs2/{k}.png'),(1280,720),interpolation=cv2.INTER_AREA)); x0,x1,y0,y1=REG[k]; Y0,Y1=1-y1,1-y0
    m=np.zeros((720,1280),np.float32); d=14; e=2; a,b=round(x0*1280)+e,round(x1*1280)-e; c,g=round(Y0*720)+e,round(Y1*720)-e
    ax=np.clip((np.arange(1280)-a)/d,0,1)*(1 if x1==1 else np.clip((b-np.arange(1280))/d,0,1)); ay=np.clip((np.arange(720)-c)/d,0,1)*np.clip((g-np.arange(720))/d,0,1)
    if x1==1: ax=np.where(np.arange(1280)>1277,1,ax)
    m=np.outer(ay,ax)[...,None].astype(np.float32); F=[]
    for p in sorted(glob.glob(f'/home/user/w/fr/clk/{k}/*.png')): F.append((full*(1-m)+grade(cv2.imread(p)[:,:,:3])*m).clip(0,255).astype(np.uint8))
    d0=np.abs(F[0].astype(float)-full).mean(); F=F+[F[-1]]*5
    q=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r','24','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','slow','-crf','20','-g','12','-movflags','+faststart',R+f'media/c-{k}.mp4'],stdin=subprocess.PIPE)
    for f in F: q.stdin.write(f[...,::-1].tobytes())
    q.stdin.close(); q.wait(); print(k,len(F),'diff at start',round(d0,2),os.path.getsize(R+f'media/c-{k}.mp4')//1000,'KB')
    w8(f'media/o-{k}.webp',F[-1],86); n=len(F)-6; cv2.imwrite(f'/home/user/w/st/c-{k}.jpg',np.hstack([cv2.resize(F[i],(640,360)) for i in (0,n//2,n)]))
