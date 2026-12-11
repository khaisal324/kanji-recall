import pymupdf,glob,re,json
out=[]
for p in glob.glob('../uploads/*.pdf'):
 day=int(re.search(r'-(\d+)',p)[1]); lines=pymupdf.open(p)[0].get_text().splitlines(); lines=lines[lines.index('意味')+1:]
 # remove repeated column headings
 
 if lines[:4] == ['No.','漢字','ひらがな','意味']: lines=lines[4:]
 groups=[]; cur=None
 for x in lines:
  if re.fullmatch(r'\d+',x):
   if cur: groups.append(cur)
   cur=[int(x),[]]
  elif cur: cur[1].append(x)
 if cur:groups.append(cur)
 for no,vals in groups:
  if day==5 and no==20: vals=vals[:3]
  if day==5 and no==21: continue
  if day==18 and no==20: vals=vals[:3]
  if day==18 and no==21: continue
  if len(vals)<3: print('BAD',day,no,vals);continue
  out.append(dict(day=day,no=no,kanji=vals[0],reading=vals[1],meaning=' '.join(vals[2:])))
 if day==5:
  for k,m in [('暑い','panas (suhu udara)'),('熱い','panas (benda)')]:out.append(dict(day=5,no=21,kanji=k,reading='あつい',meaning=m))
 if day==18:
  for k,r in [('お祝いします','おいわいします'),('祝います','いわいします')]:out.append(dict(day=18,no=21,kanji=k,reading=r,meaning='merayakan'))
out.sort(key=lambda a:(a['day'],a['no']))
json.dump(out,open('data.json','w'),ensure_ascii=False,indent=2)
from collections import Counter
print(len(out),sorted(Counter(x['day'] for x in out).items()))
