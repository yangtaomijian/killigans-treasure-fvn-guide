"""Render the world map with per-language, content-addressed assets."""
from hashlib import sha256
from pathlib import Path
import json
import re

HERE = Path(__file__).resolve().parent

LABELS = {
    'lang': ('zh-CN', 'en'),
    'title': ('大陆地图', 'World Map'),
    'desc': ('查看 Canavar 大陆的城镇、遗址和三块巨石，沿藏宝图上的光迹查阅各地记载。', 'Explore the towns and ruins of Canavar, locate the three dreadstones, and follow the trail on Killigan’s treasure map.'),
    'home': ('攻略首页', 'Guide home'),
    'guide': ('世界志', 'World Guide'),
    'layers': ('图层', 'Map layers'),
    'places': ('地名', 'Places'),
    'stones': ('巨石', 'Dreadstones'),
    'trail': ('藏宝图', 'Treasure map'),
    'find': ('查找地点', 'Find a place'),
    'map': ('Canavar 大陆地图', 'Map of Canavar'),
    'out': ('缩小', 'Zoom out'),
    'in': ('放大', 'Zoom in'),
    'reset': ('还原全图', 'Show the full map'),
    'fit': ('全图', 'Fit'),
    'close': ('关闭', 'Close'),
    'query': ('地名或别称', 'Name or alias'),
}

def build(lang, folder, faces):
    if lang not in ('zh', 'en'):
        raise ValueError(lang)
    folder = Path(folder)
    english = lang == 'en'
    assets = (folder.parent if english else folder) / 'assets' / 'world'
    assets.mkdir(parents=True, exist_ok=True)
    def asset(content, ext):
        filename = 'atlas.' + sha256(content.encode()).hexdigest()[:12] + '.' + ext
        (assets / filename).write_text(content, encoding='utf-8')
        return '/assets/world/' + filename

    data = json.loads((HERE / 'atlas.json').read_text(encoding='utf-8'))
    locations = [*data['places'].values(), *data['rocks'].values(), *data['stages']]
    if english:
        strings = json.loads((HERE / 'atlas-en.json').read_text(encoding='utf-8'))
        data['names'] = strings['names']
        for item in locations:
            title, kind, description = strings['locations'][item['id']]
            item.update(name=title, type=kind, desc=description, en=item.get('en') if item['id']=='ruins' else '')
    entries = json.loads((HERE / f'{lang}.json').read_text(encoding='utf-8'))
    for key in data['names']:
        if key in entries:
            data['names'][key] = entries[key]['title']
    data['names'].update({key: row['name'] for key, row in data['places'].items()})
    people = {person.lower() for entry in locations for person in entry['who']}
    data['art'] = {'faces': {key: faces[key] for key in sorted(people)}}
    for image in sorted((HERE/'images/atlas').glob('*')):
        if image.suffix in ('.png', '.jpg'):
            data['art'][image.stem] = '/assets/world/atlas/' + image.name
    if len(data['art']) != 19:
        raise ValueError('Incomplete atlas images')
    payload = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    js = 'const {art,places,rocks,stages,main,names}=' + payload + ';\n'
    labels = {k: pair[english] for k,pair in LABELS.items()}
    labels['css'] = asset((HERE/'atlas.css').read_text(encoding='utf-8'), 'css')
    labels['script'] = asset(js + (HERE/'atlas.js').read_text(encoding='utf-8'), 'js')
    page = re.sub(r'@([a-z]+)', lambda m: labels[m[1]], (HERE/'atlas.tpl').read_text(encoding='utf-8'))
    target = folder / 'guide/atlas.html'
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(page, encoding='utf-8')
