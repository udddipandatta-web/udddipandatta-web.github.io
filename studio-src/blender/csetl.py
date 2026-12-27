# Each project's scene again in daylight on beige paper, for the light side of the site. python csetl.py keys w h spp out
import sys,os,time
exec(open('/home/user/w/b/cset.py').read().split("if __name__=='__main__':")[0])
def paper():
    m=newm('paperb','#d6c8ad',.66); L(m,bump(m,noise(m,coords(m),60,4),.05,.004),bsdf(m).inputs['Normal']); return m
def sweep():
    P=[(-14,-.004)]+[(4.6+3.2*math.sin(a),3.196-3.2*math.cos(a)) for a in [i/24*math.pi/2 for i in range(25)]]+[(7.8,24)]
    def at(v): x=v*(len(P)-1); i=min(int(x),len(P)-2); f=x-i; return (P[i][0]*(1-f)+P[i+1][0]*f,P[i][1]*(1-f)+P[i+1][1]*f)
    return grid(lambda u,v:(-26+52*u,)+at(v),2,120,paper())
def lscene(k,size,spp,out):
    s=begin(spp,size,False); s.view_settings.view_transform='ACES 1.3'; s.view_settings.exposure=float(os.environ.get('EX','-.12')); s.cycles.max_bounces=6; s.cycles.adaptive_threshold=.05; world('studio',.62,rot=.6,fill=.55); sets.EMI=1.5
    sets.table=lambda kind:sweep()
    area((-4.4,2.4,3.8),(1.2,3.6),560,(1,.93,.84)); area((4.2,2.0,2.8),(.7,3.6),330,(.90,.95,1)); area((-.2,.6,6.2),(3.0,1.2),210,(1,.97,.92)); area((-3.2,-4.8,3.2),(2.4,1.8),130,(1,.95,.88))
    l,t,mm=getattr(sets,'S_'+k)(); big=k in('taxtray','cooks','salon','software','films'); l=Vector(l); t=Vector(t); l=t+(l-t)*.90; z,sh=FIX.get(k,(1,0)); o=camera(l,t,mm*(.56 if big else .625)*z,2.8,(t[0],-.05,.7)); o.data.shift_x=(-.215 if big else -.19)+sh; o.data.dof.aperture_blades=9; shot(W+out)
if __name__=='__main__':
    size=(int(sys.argv[2]),int(sys.argv[3]))
    for k in sys.argv[1].split(','):
        if os.path.exists(W+f'{sys.argv[5]}/{k}.png'): continue
        t=time.time(); lscene(k,size,int(sys.argv[4]),f'{sys.argv[5]}/{k}.png'); print(k,round(time.time()-t),flush=True)
