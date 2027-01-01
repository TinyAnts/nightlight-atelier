"""Research challenger; NOT the deployed model. Requires authorized adoption CSV.
Optional frozen visual embeddings must be produced by extract_visual.py.
No files containing row IDs, descriptions, images or per-pet scores are exported.
"""
import argparse, json
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score, brier_score_loss, log_loss
from sklearn.preprocessing import StandardScaler
from edge import COLS, REQ, LABEL, EDGES, SEED, grouped_splits, baseline, fit_predict, blend_weights, select, NAMES

def load(csv, embeddings=None):
    raw = pd.read_csv(csv)
    missing = set(REQ + ['Description']) - set(raw)
    if missing: raise ValueError(f'Official labels and fields required: {missing}')
    if not raw.PetID.is_unique or raw[REQ].isna().any().any() or not raw[LABEL].isin(range(5)).all():
        raise ValueError('Invalid adoption table')
    d = raw.loc[raw.Quantity.eq(1)].copy()
    d = d[d.Type.isin([1,2]) & d.Gender.isin([1,2]) & d.MaturitySize.between(1,4) & d.FurLength.between(1,3) & d.Age.ge(0)].reset_index(drop=True)
    d['band'] = np.searchsorted(EDGES,d.Age)
    d['Age'] = d.band
    # Raw text is local only; identity and contact tokens are redacted before training.
    desc = (d.Description.fillna('').astype(str)
            .str.replace(r'https?://\S+|\S+@\S+|(?:\+?\d[\s\-()]*){7,}', ' ', regex=True))
    z = None
    if embeddings:
        with np.load(embeddings,allow_pickle=False) as archive:
            ids, features = archive['ids'], archive['features']
            if len(set(ids))!=len(ids) or features.ndim!=2 or len(ids)!=len(features) or not np.isfinite(features).all():
                raise ValueError('Invalid frozen embeddings')
            idx = {str(k):i for i,k in enumerate(ids)}
            if not set(idx).issubset(set(raw.PetID.astype(str))): raise ValueError('Embeddings contain unknown adoption IDs')
            z = np.zeros((len(d),features.shape[1]+1),dtype=np.float32)
            for i,k in enumerate(d.PetID.astype(str)):
                if k in idx:
                    z[i,:-1] = features[idx[k]]
                    z[i,-1] = 1
        print('VISUAL_COVERAGE',float(z[:,-1].mean()))
    return d,desc,z

def extra_predictions(desc,z,y,tr,te):
    predictions=[]
    for analyzer,ngram in [('word',(1,2)),('char',(3,5))]:
        vec=TfidfVectorizer(analyzer=analyzer,ngram_range=ngram,min_df=3,max_features=40000,sublinear_tf=True)
        a=vec.fit_transform(desc.iloc[tr])
        m=LogisticRegression(C=.5,max_iter=500).fit(a,y[tr])
        predictions.append(m.predict_proba(vec.transform(desc.iloc[te]))[:,1])
    if z is not None:
        scaler=StandardScaler().fit(z[tr])
        m=LogisticRegression(C=.1,max_iter=500).fit(scaler.transform(z[tr]),y[tr])
        predictions.append(m.predict_proba(scaler.transform(z[te]))[:,1])
    return np.column_stack(predictions)

def run(csv,embeddings,out):
    d,desc,z=load(csv,embeddings)
    y=(d[LABEL]>=3).astype(int).to_numpy(); groups=d.RescuerID.to_numpy()
    extras=['word_tfidf','char_tfidf']+(['frozen_image'] if z is not None else [])
    names=['age_species','edge_blend',*extras,'challenger']
    oof=np.full((len(d),len(names)),np.nan); draws=[]
    def predict(tr,te):
        return np.column_stack((fit_predict(d,y,tr,te),extra_predictions(desc,z,y,tr,te)))
    for f,(tr,te) in enumerate(grouped_splits(y,groups,5,SEED)):
        inner=np.full((len(tr),len(NAMES)+len(extras)),np.nan)
        for it,iv in grouped_splits(y[tr],groups[tr],3,SEED+1+f):
            inner[iv]=predict(tr[it],tr[iv])
        assert np.isfinite(inner).all()
        edge_w=blend_weights(inner[:,:len(NAMES)],y[tr])
        challenger_w=blend_weights(inner,y[tr])
        p=predict(tr,te)
        a=np.column_stack((baseline(d,tr,te,y),p[:,:len(NAMES)]@edge_w,p[:,len(NAMES):],p@challenger_w))
        oof[te]=a
        draws.append([[y[te][select(p,SEED+i)].mean() for p in a.T] for i in range(100)])
        print('OUTER',f,'held-out rescuers',len(set(groups[te])),flush=True)
    assert np.isfinite(oof).all()
    results={name:dict(auc=float(roc_auc_score(y,oof[:,i])),brier=float(brier_score_loss(y,oof[:,i])),log_loss=float(log_loss(y,oof[:,i])),featured_share=float(np.mean(np.asarray(draws)[:,:,i]))) for i,name in enumerate(names)}
    result=dict(records=len(d),rescuer_groups=len(set(groups)),positive=int(y.sum()),image_coverage=float(z[:,-1].mean()) if z is not None else None,models=results,status='research-only; no promotion or deployment')
    Path(out).write_text(json.dumps(result,indent=2))
    print(json.dumps(result,indent=2))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--csv',required=True);p.add_argument('--visual');p.add_argument('--out',default='challenger-metrics.json');a=p.parse_args()
    run(a.csv,a.visual,a.out)
