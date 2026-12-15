"""Validate the editorial cards against the reader's actual Word-derived verses."""
import hashlib
import json
import re


def add_topic_cards(root, catalogue, payloads):
    source = root / 'data' / 'topic-cards'
    if not source.is_dir():
        raise ValueError('Missing data/topic-cards')
    inventory = []
    for para in range(1, 31):
        name = f'para-{para:02}.json'
        data = json.loads((source / name).read_text(encoding='utf-8-sig'))
        cards = data.get('cards')
        if data.get('schemaVersion') != 1 or data.get('para') != para or not cards:
            raise ValueError(f'{name}: invalid card metadata')
        verses = [
            verse for item in catalogue['files'] if item['para'] == para
            for verse in payloads[item['url']]['verses']
        ]
        codes = [re.sub('–', '-', verse['code'].strip()) for verse in verses]
        positions = {code: i for i, code in enumerate(codes)}
        used = []
        for number, card in enumerate(cards, 1):
            if card.get('number') != number or not str(card.get('title', '')).strip():
                raise ValueError(f'{name}: invalid title or number on card {number}')
            first, last = card.get('from'), card.get('to')
            if first not in positions or last not in positions or positions[first] > positions[last]:
                raise ValueError(f'{name} card {number}: invalid range {first} → {last}')
            used.extend(codes[positions[first]:positions[last] + 1])
        if used != codes:
            mismatch = next((i for i,(a,b) in enumerate(zip(used,codes)) if a!=b), min(len(used),len(codes)))
            raise ValueError(f'{name}: cards must cover the Para exactly once in order, first mismatch at position {mismatch+1}')
        content = {'cards':cards, 'verses':[dict(v,code=c) for v,c in zip(verses,codes)]}
        digest = hashlib.sha256(json.dumps(content,ensure_ascii=False).encode()).hexdigest()[:16]
        url = f'documents/topics-{para:02}-{digest}.json'
        inventory.append({'para':para,'count':len(cards),'url':url})
        payloads[url] = content
    digest = hashlib.sha256(json.dumps(inventory).encode()).hexdigest()[:16]
    catalogue['topicCards'] = f'documents/topic-cards-{digest}.json'
    payloads[catalogue['topicCards']] = inventory
