"""Structured-feature challenger; official adoption outcomes only.
Compare the original five inputs to enhanced intake fields on identical rescuer-held-out folds.
Do not claim these predictions represent donations or clinical urgency.
"""
import argparse,json
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.metrics import roc_auc_score,brier_score_loss,log_loss
from edge import COLS, REQ, LABEL, EDGES, SEED, grouped_splits, baseline, fit_predict, blend_weights, select, NAMES

CATEGORIES=['Type','Gender','MaturitySize','FurLength','Breed1','Breed2','Color1','Color2','Color3','Vaccinated','Dewormed','Sterilized','Health']
NUMERICS=['Age','Fee','PhotoAmt','VideoAmt']
MODELS=['expanded_catboost','expanded_lightgbm','expanded_xgboost']

def load_structured(csv):
    raw=pd.read_csv(csv)
    required=set(REQ+CATEGORIES+NUMERICS)
    if not required<=set(raw):raise ValueError(f'Missing official columns: {required-set(raw)}')
    if not raw.PetID.is_unique or raw[REQ].isna().any().any() or not raw[LABEL].isin(range(5)).all():raise ValueError('Invalid adoption table')
    d=raw.loc[raw.Quantity.eq(1)].copy()
    d=d[d.Type.isin([1,2]) & d.Gender.isin([1,2]) & d.MaturitySize.between(1,4) & d.FurLength.between(1,3) & d.Age.ge(0)].reset_index(drop=True)
    # No State (location), RescuerID, names, descriptions, or outcome-derived inputs.
    expanded=d[CATEGORIES+NUMERICS].copy()
    for c in CATEGORIES:expanded[c]=expanded[c].fillna(-1).astype(int).astype(str)
    for c in NUMERICS:expanded[c]=pd.to_numeric(expanded[c],errors='coerce')
    d['band']=np.searchsorted(EDGES,d.Age);d['Age']=d.band
    return d,expanded

def extended_predict(x,y,tr,te):
    from catboost import CatBoostClassifier
    from lightgbm import LGBMClassifier
    from xgboost import XGBClassifier
    from sklearn.preprocessing import OneHotEncoder
    from scipy.sparse import hstack
    cat=CatBoostClassifier(iterations=350,depth=6,learning_rate=.045,l2_leaf_reg=6,random_seed=SEED,verbose=False,thread_count=2,allow_writing_files=False)
    cat.fit(x.iloc[tr],y[tr],cat_features=CATEGORIES)
    enc=OneHotEncoder(handle_unknown='ignore',dtype=np.float32).fit(x.iloc[tr][CATEGORIES])
    def feature(ix):
        rows=x.iloc[ix]
        return hstack([enc.transform(rows[CATEGORIES]),rows[NUMERICS].fillna(-1).to_numpy(np.float32)],format='csr')
    a,b=feature(tr),feature(te)
    lgb=LGBMClassifier(n_estimators=240,num_leaves=23,min_child_samples=35,learning_rate=.04,reg_lambda=4,verbosity=-1,deterministic=True,force_col_wise=True,random_state=SEED,n_jobs=2)
    xgb=XGBClassifier(n_estimators=240,max_depth=5,min_child_weight=5,learning_rate=.045,reg_lambda=4,subsample=.9,colsample_bytree=.85,tree_method='hist',random_state=SEED,n_jobs=2)
    lgb.fit(a,y[tr]);xgb.fit(a,y[tr])
    return np.column_stack([cat.predict_proba(x.iloc[te])[:,1],lgb.predict_proba(b)[:,1],xgb.predict_proba(b)[:,1]])

def run_structured(csv,out):
    d,x=load_structured(csv);y=(d[LABEL]>=3).astype(int).to_numpy();g=d.RescuerID.to_numpy()
    names=['age_species','edge_blend',*MODELS,'expanded_blend','combined_blend']
    oof=np.full((len(d),len(names)),np.nan); draws=[]
    def predict(tr,te):return np.column_stack([fit_predict(d,y,tr,te),extended_predict(x,y,tr,te)])
    for f,(tr,te) in enumerate(grouped_splits(y,g,5,SEED)):
        z=np.full((len(tr),len(NAMES)+len(MODELS)),np.nan)
        for it,iv in grouped_splits(y[tr],g[tr],3,SEED+1+f):z[iv]=predict(tr[it],tr[iv])
        assert np.isfinite(z).all()
        w1=blend_weights(z[:,:len(NAMES)],y[tr]);w2=blend_weights(z[:,len(NAMES):],y[tr]);w3=blend_weights(z,y[tr])
        p=predict(tr,te)
        a=np.column_stack([baseline(d,tr,te,y),p[:,:len(NAMES)]@w1,p[:,len(NAMES):],p[:,len(NAMES):]@w2,p@w3])
        oof[te]=a
        draws.append([[y[te][select(v,SEED+i)].mean() for v in a.T] for i in range(100)])
        print('OUTER',f,'held-out rescuers',len(set(g[te])),flush=True)
    assert np.isfinite(oof).all()
    results={name:dict(auc=float(roc_auc_score(y,oof[:,i])),brier=float(brier_score_loss(y,oof[:,i])),log_loss=float(log_loss(y,oof[:,i])),featured_share=float(np.mean(np.asarray(draws)[:,:,i]))) for i,name in enumerate(names)}
    result=dict(records=len(d),rescuer_groups=len(set(g)),positive=int(y.sum()),models=results,status='research-only; no promotion or deployment',predictors=CATEGORIES+NUMERICS)
    Path(out).write_text(json.dumps(result,indent=2));print(json.dumps(result,indent=2))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--csv',required=True);p.add_argument('--out',default='structured-metrics.json');a=p.parse_args()
    run_structured(a.csv,a.out)
