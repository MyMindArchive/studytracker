# cuts Noto Serif JP down to the characters on the signs, upright and with the measures for vertical lines
import json,os
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset,merge
R='../../node_modules/@fontsource-variable/noto-serif-jp/'
T='箪笥露地石庭玄関屏風棚京都名所之内一二三四五六七八九十条済小鍛冶川床花火祭円窓雪見池夜桜百鬼行'
u=json.load(open(R+'unicode.json'));def_=lambda s:[(int(a.split('-')[0],16),int(a.split('-')[-1],16)) for a in s.replace('U+','').split(',')]
by={}
for ch in T:
    for k,v in u.items():
        if any(a<=ord(ch)<=b for a,b in def_(v)):by.setdefault(k,[]).append(ch);break
    else:print('missing',ch)
out=[];os.makedirs('work',exist_ok=True)
for i,(k,cs) in enumerate(by.items()):
    p=R+f"files/noto-serif-jp-{k.strip('[]')}-wght-normal.woff2";f=TTFont(p);f.flavor=None
    f=instancer.instantiateVariableFont(f,{'wght':600});o=subset.Options();o.layout_features=[];o.hinting=False;o.name_IDs=[0,1,2,13,14];o.notdef_outline=False
    s=subset.Subsetter(o);s.populate(text=''.join(cs));s.subset(f);
    for t in('VORG','GSUB','GPOS','GDEF','BASE','STAT','DSIG','gasp','prep','fpgm','cvt '):
        if t in f:del f[t]
    q=f'work/k{i}.ttf';f.save(q);out.append(q)
merge.Merger().merge(out).save('work/kanji.ttf');m=TTFont('work/kanji.ttf');m.flavor='woff2';m.save('../../src/assets/kyoto/kanji.woff2')
