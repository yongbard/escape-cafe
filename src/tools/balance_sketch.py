import re,random,math,sys,statistics as st
t=open(sys.argv[1],encoding='utf-8').read()
def table(h):
    b=t[t.index('| '+h+' |'):].split('\n\n')[0].split('\n')
    return [[c.strip() for c in r.strip('|').split('|')] for r in b[2:]]
TH={r[0]:(set(r[1].split(', ')),int(r[2]),int(r[3])) for r in table('테마')}
D={r[0]:dict(k=r[1],d=int(r[2]),m=int(r[3]),f=int(r[4]),t=set(r[5].split(', ')),c=int(r[6]),b=int(r[7]),r=int(r[8])) for r in table('장치')}
G=[(r[0],int(r[1]),r[2],int(r[3]),int(r[4])) for r in table('손님')]
M={r[1]:{r[2],r[3]} for r in table('이름 | 테마 ')} if 0 else {}
b=t[t.index('| 이름 | 테마 |'):].split('\n\n')[0].split('\n')[2:]
for r in b:
    c=[x.strip() for x in r.strip('|').split('|')]; M[c[1]]={c[2],c[3]}; assert c[1] in TH and M[c[1]]<=set(D),c
print(len(TH),len(D),len(M),'research total',sum(v[1] for v in TH.values())+sum(v['r'] for v in D.values()))
def play(theme,ds,g,comp,shop=5):
    _,a,fav,n,_=g; T=0;h=0;fail=None
    for i,x in enumerate(ds):
        d=D[x]; T+=2 if i else 0
        q=d['m']*min(2.5,max(.4,1.2**(d['d']-a-(1.5 if d['k']==fav else 0))))*random.uniform(.8,1.2)
        lim=1.5*d['m']
        if q>lim: q=lim+(q-lim)/2; h+=1
        T+=q
        if T>60: fail=i; break
    left=60-T
    ten=(20 if fail==len(ds)-1 else 0) if fail is not None else 35 if left<=5 else 28 if left<=12 else 16 if left<=20 else 4
    solved=ds if fail is None else ds[:fail]
    s=1.5*sum(D[x]['f'] for x in solved)/len(ds)+comp*.15+st.mean([0,6,10][len(D[x]['t']&TH[theme][0])] for x in ds)
    ks=[D[x]['k'] for x in ds]; dd=[D[x]['d'] for x in ds]
    s+=5*(len(set(ks))>=3)+5*(dd[-1]==max(dd))+5*all(p!=q for p,q in zip(ks,ks[1:]))
    s+=ten+shop-3*max(0,h-1)+8*(M.get(theme,{'x'})<=set(ds))
    return max(0,min(100,s)),fail is None,min(T,60)
def show(n,th,ds,comp,shop=5):
    print('\n'+n)
    for g in G:
        R=[play(th,ds,g,comp,shop) for _ in range(2000)]
        print('  ',g[0],'만족 %.0f 성공 %.0f%% 시간 %.0f'%(st.mean(r[0] for r in R),100*st.mean(r[1] for r in R),st.mean(r[2] for r in R)))
random.seed(1);TEAM=int(sys.argv[2])
show('첫 방','할머니 댁',['자물쇠 서랍','숫자 자물쇠','찢어진 편지'],50)
show('중간','폐병원',['자물쇠 서랍','거울 글씨','둘이 당기는 줄','인체 모형'],55,7)
show('최고가 6','시간 여행 정거장',['멈춘 시간의 방','홀로그램 증언','가라앉는 바닥','말하는 초상화','거꾸로 가는 시계','로봇 팔 조종'],95,10)
show('후반 명작 5','시간 여행 정거장',['별자리 천장','거꾸로 가는 시계','레이저 피하기','홀로그램 증언','멈춘 시간의 방'],95,10)
# 10년 단순 봇
SZ={3:(6,250,200),4:(7,500,500),5:(8,1000,1200),6:(9,2000,3000)}
def best(th,own,n,g,comp,budget):
    b=None
    for _ in range(150):
        ds=random.sample(own,n); ds.sort(key=lambda x:D[x]['d'])
        if sum(D[x]['c'] for x in ds)>budget: continue
        s=st.mean(play(th,ds,g,comp)[0] for _ in range(4))
        if b is None or s>b[0]: b=(s,ds)
    return b
def game(seed):
    random.seed(seed); money=1500;pop=0;rp=0;floor=0;staff=32;pay=80;rooms=[];build=None;mn=money;done=None;out=[];spent=0
    themes=[k for k,v in TH.items() if v[1]==0];devs=[k for k,v in D.items() if v['r']==0]
    acc=0
    for w in range(480):
        pop*=.99
        if w%4==0: money-=[120,470,1270][floor]+pay
        g=max((x for x in G if x[4]<=pop),key=lambda x:x[4])
        cap=[2,5,9][floor]; n=[3,4,5][floor]+(floor==2 and money>9000)
        if floor<2 and pop>=[100,350][floor] and money>[3500,7000][floor]: money-=[2000,5000][floor];floor+=1
        if staff<[60,200,900][floor] and money>1500+pay*6 : staff*=1.12;money-=pay;pay=min([200,700,1500][floor],pay*1.1); rp=max(0,rp-5)
        L=sorted([(v[1],k,0) for k,v in TH.items() if k not in themes]+[(v['r'],k,1) for k,v in D.items() if k not in devs])
        if L and rp>=L[0][0]: rp-=L[0][0];(devs if L[0][2] else themes).append(L[0][1]); done=w if len(L)==1 else done
        old=[r for r in rooms if r['f']<30]
        if build is None and (len(rooms)<cap or old):
            wk,tg,co=SZ[n]; comp=100*(1-math.exp(-staff*wk/tg)); th=random.choice(themes[-5:])
            bud=money-co-TH[th][2]-(250 if w<20 else 3*pay+300*floor)
            if bud>30:
                z=best(th,devs,n,random.choice([x for x in G if x[4]<=pop]),comp,bud)
                if z:
                    if len(rooms)>=cap: rooms.remove(min(old,key=lambda r:r['f']))
                    money-=co+TH[th][2]+sum(D[x]['c'] for x in z[1]); build=(w+wk,dict(th=th,ds=z[1],comp=comp,f=100))
        if build and w>=build[0]: rooms.append(build[1]);build=None
        acc+=min(.6+math.sqrt(pop)/5,len(rooms)*.667)
        sat=[]
        while acc>=1 and rooms:
            acc-=1; r=random.choices(rooms,[1 if r['f']>=30 else .5 if r['f']>0 else .01 for r in rooms])[0]
            g=random.choice([x for x in G if x[4]<=pop]); s,_,_=play(r['th'],r['ds'],g,r['comp'],5+2*floor)
            money+=2*g[3]*TEAM+[3,15,40][floor]*(w>24); pop=max(0,pop+(s-50)/10); rp+=s/10; r['f']-=2; sat.append(s)
        out+=sat; mn=min(mn,money)
        if w%48==47: print(w//48+1,'년 돈%6.0f 인기%5.0f 방%d 층%d 만족%3.0f 연구%d/38'%(money,pop,len(rooms),floor,st.mean(out or [0]),len(themes)+len(devs)-12)); out=[]
    print('최저 돈 %.0f'%mn,'연구 끝',done and done/48)
for s in range(2,5): print('\nseed',s); game(s)
print('\n대회')
J=[('초보',2,'관찰',3,0),('마니아',7,'추리',3,0),('평론가',6,'없음',1,0)]
for nm,n,c,sh,maxr,g in [('예선 작은방',3,55,6,60,J),('본선 큰방',5,75,9,250,J),('황금 특대',6,95,10,999,J),('황금 큰방',5,95,10,999,J),('노을',6,95,10,999,[('노을',10,'없음',1,0)]),('노을5',5,95,10,999,[('노을',10,'없음',1,0)])]:
    own=[k for k,v in D.items() if v['r']<=maxr]; ths=[k for k,v in TH.items() if v[1]<=maxr]; R=[]
    for _ in range(15000):
        th=random.choice(ths);ds=random.sample(own,n)
        R.append((st.mean(play(th,ds,x,c,sh)[0] for x in g),th,ds))
    R.sort(key=lambda r:-r[0]); T=sorted(((st.mean(play(r[1],r[2],x,c,sh)[0] for x in g for _ in range(300)),r[1],r[2]) for r in R[:60]),key=lambda r:-r[0])
    print(nm,'보통 %.0f'%R[7500][0],'상위10%% %.0f'%R[1500][0],'최고 %.0f'%T[0][0],T[0][1:])
