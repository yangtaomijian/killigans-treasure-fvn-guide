"""Only send the current article's address table, not the whole registry."""
from pathlib import Path
from functools import lru_cache
import json

HERE=Path(__file__).parent
@lru_cache
def data(name,mtime):
    return json.loads(name.read_text())

def registry(name):
    p=HERE/name
    return data(p,p.stat().st_mtime_ns) if p.exists() else {}

def address(site,page):
    records=registry('sections.json').get(site,{})
    if page not in records:return ''
    current=records[page]
    en=page.startswith('en/')
    other=page[3:] if en else 'en/'+page
    peer=records.get(other,{})
    foreign={v:k for k,v in peer.items()}
    to={k:foreign.get(v) for k,v in current.items()}
    local={v:k for k,v in current.items()}
    # Translate only a known foreign heading or a reviewed historical key.
    history=registry('previous.json').get(site,{})
    old=history.get(page,{})
    # Only recorded renames are needed to resolve a library entry on other pages.
    moves={}
    for file,entries in history.items():
        if file.startswith('en/')!=en:continue
        table={v:k for k,v in records[file].items()}
        moves['/'+file]={k:table[v] for k,v in entries.items()}
    aliases={k:local[v] for k,v in peer.items() if k not in current and v in local}
    aliases.update({k:local[v] for k,v in old.items()})
    aliases.update(local)
    payload=json.dumps([site,('/'+other) if other in records else None,aliases,to if site!='jd' else {},moves],
                       ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
    return '''<script>
(() => {
 const [site,destination,aliases,to,moves]=PAYLOAD;
 const ids=new Map(),seeds=new Map();
 for(const [key,id] of Object.entries(aliases))if(key.startsWith('sec-'))ids.set(id,key);
 for(const [old,id] of Object.entries(moves[location.pathname]||{}))if(!seeds.has(id))seeds.set(id,old);
 const state=window.guideAddress9={site,destination,aliases,to,moves,
   stable:id=>ids.get(id)||id, seed:id=>seeds.get(id)||id,
   resolve:id=>Object.hasOwn(aliases,id)?aliases[id]:id
 };
 let id;
 try {id=decodeURIComponent(location.hash.slice(1))} catch {return}
 if(Object.hasOwn(aliases,id)){
   state.converted=aliases[id];
   history.replaceState(history.state,'',location.pathname+location.search+'#'+encodeURIComponent(aliases[id]));
 } else if((location.pathname==='/' || location.pathname==='/en/') && location.hash.startsWith('#guideFind=')){
   state.find=id.slice(10).trim().slice(0,128);
   history.replaceState(history.state,'',location.pathname+location.search);
 }
})();
</script>'''.replace('PAYLOAD',payload)
