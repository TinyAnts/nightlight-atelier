"""Optional frozen DINOv2 feature extraction from authorized local adoption images.
Use a locally downloaded, pinned model snapshot; no internet access is attempted.
Only the first listing photo (<PetID>-1.jpg) is used. Cache never belongs in Git.
"""
import argparse
from pathlib import Path
import numpy as np
import pandas as pd

def extract(csv,images,model,out,batch_size):
    import torch
    from PIL import Image
    from transformers import AutoImageProcessor, AutoModel
    processor=AutoImageProcessor.from_pretrained(model,local_files_only=True)
    encoder=AutoModel.from_pretrained(model,local_files_only=True).eval()
    device='cuda' if torch.cuda.is_available() else 'cpu'
    encoder=encoder.to(device)
    ids=pd.read_csv(csv,usecols=['PetID']).PetID.astype(str)
    if not ids.is_unique: raise ValueError('Pet IDs must be unique')
    files=[(k,Path(images)/(k+'-1.jpg')) for k in ids if k.isalnum() and (Path(images)/(k+'-1.jpg')).is_file()]
    if not files: raise ValueError('No matching official listing images')
    result=[]; matched=[]
    for start in range(0,len(files),batch_size):
        batch=files[start:start+batch_size]; photos=[]
        for k,f in batch:
            with Image.open(f) as im: photos.append(im.convert('RGB'))
        inputs=processor(images=photos,return_tensors='pt').to(device)
        with torch.inference_mode():
            vec=encoder(**inputs).last_hidden_state[:,0]
            vec=torch.nn.functional.normalize(vec,dim=1).cpu().numpy()
        result.append(vec.astype(np.float32));matched.extend(k for k,_ in batch)
    np.savez_compressed(out,ids=np.asarray(matched,dtype=str),features=np.concatenate(result))
    print('Extracted',len(matched),'authorized photos; keep cache private')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--csv',required=True);p.add_argument('--images',required=True);p.add_argument('--model',required=True);p.add_argument('--out',required=True);p.add_argument('--batch-size',type=int,default=16);a=p.parse_args()
    if a.batch_size<1: p.error('Positive batch size required')
    extract(a.csv,a.images,a.model,a.out,a.batch_size)
