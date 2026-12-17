import re, json, sys
L = open(sys.argv[1], encoding='utf-8').read().split('\n')
# body starts at first "ARTÍCULO 1.-"
start = next(i for i,l in enumerate(L) if re.match(r'ARTÍCULO 1\.-', l))  # en mayúsculas: el Art. 1 del reglamento, no el del decreto
# go back to include headings before art 1
start = max(0, start-15)
clean = []
seen423=False
skip_hdr = re.compile(r'^(COMPAÑÍA MINERA ARES|REGLAMENTO DE SEGURIDAD Y SALUD OCUPACIONAL EN MINERÍA$|@@PAGE|\d{1,3}$|ARTÍCULO$)')
for l in L[start:]:
    s = l.strip()
    if s == 'ANEXOS' and seen423: break
    if re.match(r'ART[ÍI]CULO 423\.-', s): seen423=True
    if not s or skip_hdr.match(s): continue
    clean.append(s)
ROM = r'[IVXLC]+'
arts = {}; cur = None; tit = cap = sub = ''; mode=None
i = 0
def title(s):
    small = {'de','del','la','las','el','los','y','e','o','u','en','para','por','a','con','al'}
    w = s.lower().split()
    return ' '.join(x if (k and x in small) else x[:1].upper()+x[1:] for k,x in enumerate(w))
while i < len(clean):
    s = clean[i]
    m = re.match(r'^ART[ÍI]CULO (\d+)\.?-\s*(.*)$', s, re.I)
    if re.match(r'^TÍTULO (PRIMERO|SEGUNDO|TERCERO|CUARTO|QUINTO|SEXTO)$', s):
        j=i+1; nm=[]
        while j<len(clean) and clean[j].isupper() and not clean[j].startswith('CAPÍTULO'): nm.append(clean[j]); j+=1
        tit = title(' '.join(nm)); cap = sub = ''; cur=None; i=j; continue
    if re.match(r'^CAPÍTULO '+ROM+'$', s):
        j=i+1; nm=[]
        while j<len(clean) and clean[j].isupper() and not re.match(r'^(ART[ÍI]CULO|SUBCAP)', clean[j], re.I): nm.append(clean[j]); j+=1
        cap = s.split()[1] + ' · ' + title(' '.join(nm)); sub=''; cur=None; i=j; continue
    if re.match(r'^Subcapítulo '+ROM+'$', s):
        sub = s.split()[1] + ' · ' + clean[i+1]; cur=None; i+=2; continue
    if m:
        n = int(m.group(1)); cur = n
        if n in arts: cur=None; i+=1; continue  # keep first
        arts[n] = {'n': n, 'tit': tit, 'cap': cap, 'sub': sub, 'lines': [m.group(2)]}
        i+=1; continue
    if cur: arts[cur]['lines'].append(s)
    i+=1
def join(lines):
    out=''
    for s in lines:
        if not out: out=s; continue
        if out.endswith('-') and s[:1].islower(): out = out[:-1]+s
        elif re.search(r'(^|\s)(\d+|[a-z])[.)]$', out): out += ' '+s
        else: out += ' '+s
    return re.sub(r'\s+',' ',out).strip()
for a in arts.values(): a['txt'] = join(a.pop('lines'))
json.dump(arts, open(sys.argv[2],'w',encoding='utf-8'), ensure_ascii=False, indent=0)
print(len(arts), min(arts), max(arts), [k for k in range(1,424) if k not in arts])
