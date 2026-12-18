# %% [markdown]
# # Nightlight Atelier | Five-input spotlight · grouped nested CV
# Evaluate new single-animal profiles using only recorded adoption labels.
# Hold out each rescuer once. Fit blend weights inside each development split.
# No generated labels, external services, IDs as predictors, photos or text.
# %%
from pathlib import Path
import hashlib, json, os, platform
from importlib.metadata import version
import numpy as np
import pandas as pd
from scipy.optimize import minimize
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.preprocessing import OneHotEncoder
from sklearn.metrics import brier_score_loss, roc_auc_score, log_loss
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import ExtraTreesClassifier
from threadpoolctl import threadpool_limits

SEED = 1729
COLS = ['Type','Age','Gender','MaturitySize','FurLength']
LABEL = 'AdoptionSpeed'
REQ = COLS + [LABEL,'PetID','RescuerID','Quantity']
EDGES = [1,2,3,4,6,9,12,18,24,36,60,96,120]
NAMES = ['logistic','extra','cat','lgb','xgb']

def read_inputs():
    root = Path(os.getenv('NIGHTLIGHT_INPUT','/kaggle/input'))
    roots = [root, root/'competitions'/'petfinder-ai-fur-good', root/'petfinder-ai-fur-good']
    files = sorted({base/part/rel for base in roots
                    for part in ['petfinder-adoption-prediction','petfinder-pawpularity-score','']
                    for rel in ['train.csv','train/train.csv'] if (base/part/rel).is_file()})
    tables = {}
    for path in files:
        cols = set(pd.read_csv(path,nrows=0).columns)
        if set(REQ) <= cols:
            key = 'adoption'
        elif {'Id','Pawpularity'} <= cols:
            key = 'photo'
        else:
            continue
        if key in tables:
            raise ValueError('Attach only one copy of each dataset')
        tables[key] = path
    if 'adoption' not in tables:
        raise ValueError('Official adoption train.csv required. No substitute labels.')
    if 'photo' in tables:
        p = pd.read_csv(tables['photo'])
        assert p.Id.is_unique and p.Id.notna().all()
        assert p.Pawpularity.between(1,100).all()
        flags = p.drop(columns=['Id','Pawpularity'])
        assert flags.isin([0,1]).all().all()
        print('PHOTO ONLY',len(p),len(flags.columns),p.Pawpularity.describe().round(2).to_dict())
    a = pd.read_csv(tables['adoption'],usecols=REQ)
    print('ADOPTION CSV SHA256',hashlib.sha256(tables['adoption'].read_bytes()).hexdigest())
    assert a.PetID.is_unique and not a[REQ].isna().any().any()
    assert a[LABEL].isin(range(5)).all() and (a.Age>=0).all() and (a.Quantity>=1).all()
    print('ALL',len(a),a[LABEL].value_counts().sort_index().to_dict())
    d = a.loc[a.Quantity.eq(1)].copy().reset_index(drop=True)
    d['band'] = np.searchsorted(EDGES,d.Age)
    d['Age'] = d['band']
    valid = d.Type.isin([1,2]) & d.Gender.isin([1,2]) & d.MaturitySize.between(1,4) & d.FurLength.between(1,3)
    print('EXCLUDED unsupported',int((~valid).sum()))
    d = d[valid].reset_index(drop=True)
    print('SINGLE',len(d),'RESCUERS',d.RescuerID.nunique(),'LABELS',d[LABEL].value_counts().sort_index().to_dict())
    return d

def grouped_splits(y, groups, k, seed):
    cv = StratifiedGroupKFold(n_splits=k,shuffle=True,random_state=seed)
    for tr,te in cv.split(np.zeros(len(y)),y,groups):
        assert not set(groups[tr]).intersection(groups[te])
        assert len(np.unique(y[te]))==len(np.unique(y[tr]))==2
        yield tr,te

def blend_weights(oof, y):
    m = oof.shape[1]
    prior = np.full(m,1/m)
    def objective(w):
        return np.mean((oof @ w-y)**2) + 0.0005*np.sum((w-prior)**2)
    res = minimize(objective,prior,method='SLSQP',bounds=[(0,1)]*m,
                   constraints={'type':'eq','fun':lambda w:w.sum()-1},
                   options={'ftol':1e-11,'maxiter':500})
    if not res.success:
        raise RuntimeError(res.message)
    w = res.x.clip(0,1)
    return w/w.sum()

def baseline(d,tr,te,y):
    base = y[tr].mean()
    cell = d.iloc[tr].assign(z=y[tr]).groupby(['Type','band']).z.agg(['sum','size'])
    lookup = ((cell['sum']+20*base)/(cell['size']+20)).to_dict()
    return np.array([lookup.get(row,base) for row in d.iloc[te][['Type','band']].itertuples(index=False,name=None)])

# %% [markdown]
# Compare category-aware and one-hot tree learners with regularized linear probabilities.
# We fit every transformer on the training partition. CPU only.
# %%
def fit_predict(d,y,tr,te):
    from catboost import CatBoostClassifier
    from lightgbm import LGBMClassifier
    from xgboost import XGBClassifier
    from scipy.sparse import hstack
    cat = [c for c in COLS if c!='Age']+['band']
    enc = OneHotEncoder(handle_unknown='ignore',dtype=np.float32)
    enc.fit(d.iloc[tr][cat])
    def features(ix):
        rows = d.iloc[ix]
        return hstack([enc.transform(rows[cat]),np.log1p(rows[['Age']].to_numpy(dtype=float))],format='csr').astype('float32')
    A,B = features(tr),features(te)
    common = dict(random_state=SEED,n_jobs=2)
    models = [
        LogisticRegression(C=.25,max_iter=500),
        ExtraTreesClassifier(n_estimators=100,min_samples_leaf=4,max_features=.4,**common),
        CatBoostClassifier(iterations=140,learning_rate=.045,depth=6,l2_leaf_reg=6,
                           random_seed=SEED,verbose=False,thread_count=2,allow_writing_files=False),
        LGBMClassifier(n_estimators=100,num_leaves=15,min_child_samples=35,learning_rate=.04,
                       reg_lambda=3,verbosity=-1,deterministic=True,force_col_wise=True,**common),
        XGBClassifier(n_estimators=115,max_depth=5,min_child_weight=5,learning_rate=.045,
                      reg_lambda=4,subsample=.9,colsample_bytree=.85,tree_method='hist',**common)]
    prob = []
    numeric = d[COLS+['band']].astype(int)
    for key,model in zip(NAMES,models):
        if key=='cat':
            model.fit(numeric.iloc[tr],y[tr],cat_features=cat)
            p = model.predict_proba(numeric.iloc[te])[:,1]
        else:
            model.fit(A,y[tr])
            p = model.predict_proba(B)[:,1]
        prob.append(p)
    out = np.column_stack(prob)
    assert np.isfinite(out).all() and ((0<=out)&(out<=1)).all()
    return out

def select(p,seed):
    rng = np.random.default_rng(seed)
    perm = rng.permutation(len(p))
    n = len(p)//5
    k = n//4
    pool = perm[k:]
    picked = pool[np.argsort(-p[pool],kind='stable')[:n-k]]
    return np.r_[perm[:k],picked]

# %% [markdown]
# ## Evaluate only on held-out rescuers, then refit and export all allowed inputs
# Age is transformed into an ordinal band and its categorical form before learning.
# The serving table encodes model predictions, never training profiles.
# %%
from itertools import product
import base64

def learn(d,y,g,idx,seed):
    oof = np.full((len(idx),len(NAMES)),np.nan)
    for it,iv in grouped_splits(y[idx],g[idx],3,seed):
        oof[iv]=fit_predict(d,y,idx[it],idx[iv])
    assert np.isfinite(oof).all()
    return blend_weights(oof,y[idx])

def run_edge():
    d=read_inputs()
    y=(d[LABEL]>=3).astype(int).to_numpy()
    g=d.RescuerID.to_numpy()
    allp=np.full((len(y),8),np.nan)
    draws=[]
    for f,(tr,te) in enumerate(grouped_splits(y,g,5,SEED)):
        w=learn(d,y,g,tr,SEED+1+f)
        test=fit_predict(d,y,tr,te)
        a=np.column_stack([np.full(len(te),y[tr].mean()),baseline(d,tr,te,y),test,test@w])
        allp[te]=a
        draws.append([[y[te][select(p,SEED+i)].mean() for p in a.T] for i in range(100)])
        print('OUTER',f,len(te),len(set(g[te])),round(float(y[te].mean()),4),flush=True)
    assert np.isfinite(allp).all()
    print('OOF n,groups,positive',len(y),len(set(g)),sum(map(int,y)))
    for i,name in enumerate(['constant','table']+NAMES+['blend']):
        p=allp[:,i]
        print('SCORE',name,*(round(float(v),6) for v in [brier_score_loss(y,p),roc_auc_score(y,p),log_loss(y,p),np.mean(np.asarray(draws)[:,:,i])]))
    for species in (1,2):
        m=d.Type.to_numpy()==species
        print('SPECIES',species,int(m.sum()),round(y[m].mean(),5),round(allp[m,-1].mean(),5))
    ids=np.arange(len(y))
    w=learn(d,y,g,ids,SEED+7)
    grid=pd.DataFrame(product([1,2],range(len(EDGES)+1),[1,2],range(1,5),range(1,4)),columns=COLS)
    grid['band']=grid.Age
    full=pd.concat([d,grid],ignore_index=True)
    p=fit_predict(full,y,ids,len(d)+np.arange(len(grid)))@w
    u=np.round(p*65535).astype('<u2')
    assert np.max(abs(p-u/65535))<.000008
    result=dict(version='edge-1',bounds=EDGES,weights=dict(zip(NAMES,w.tolist())),p16=base64.b64encode(u.tobytes()).decode())
    data=json.dumps(result,separators=(',',':'))
    Path('spotlight.json').write_text(data)
    print('MODELSTART'+data+'MODELEND')
    print('SHASUM',hashlib.sha256(data.encode()).hexdigest(),'PARITY',u[[0,17,321,410,-1]].tolist())

if __name__=='__main__':
    with threadpool_limits(limits=2):
        run_edge()
