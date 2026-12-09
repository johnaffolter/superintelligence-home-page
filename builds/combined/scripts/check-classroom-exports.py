"""Validate the shipped files, including media relationships inside PowerPoint."""
import hashlib
import json
import posixpath
import re
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / 'public'
NS = {'a': 'http://schemas.openxmlformats.org/drawingml/2006/main', 'p': 'http://schemas.openxmlformats.org/presentationml/2006/main'}

def words(value):
    return ' '.join(value.split())

def seconds(clock):
    m, s = map(int, clock.split(':'))
    assert 0 <= s < 60, clock
    return 60 * m + s

slides = json.loads((ROOT / 'app/presentation/slides.json').read_text())
companion = json.loads((ROOT / 'app/presentation/companion.json').read_text())
assert sorted(item['id'] for item in companion) == list(range(1, len(slides) + 1))
demo_position = next(n for n, item in enumerate(companion, 1) if item['id'] == 4)
video = (PUBLIC / 'presentation-media/walkthrough-story.mp4').read_bytes()
assert video[4:8] == b'ftyp'
pdf = (PUBLIC / 'team-7-presentation.pdf').read_bytes()
assert pdf.startswith(b'%PDF-') and pdf.rstrip().endswith(b'%%EOF')
assert len(re.findall(rb'/Type\s*/Page\b', pdf)) == len(slides), 'PDF page count differs'
end = 0
with ZipFile(PUBLIC / 'team-7-presentation.pptx') as deck:
    assert deck.testzip() is None
    assert len(ET.fromstring(deck.read('ppt/presentation.xml')).findall('.//p:sldId', NS)) == len(slides) == 8
    for n, note in enumerate(companion, 1):
        slide = slides[note['id'] - 1]
        document = ET.fromstring(deck.read(f'ppt/slides/slide{n}.xml'))
        text = words(' '.join(node.text or '' for node in document.findall('.//a:t', NS)))
        for key, value in {'title': slide['title'], 'cue': note['cue'], 'source': slide['source']}.items():
            assert words(value) in text, f'Slide {n}: stale {key}'
        start, stop = note['cue'].split('·')[-1].strip().split('–')
        assert seconds(start) == end < seconds(stop), f'Slide {n}: timing gap'
        end = seconds(stop)
        notes = ET.fromstring(deck.read(f'ppt/notesSlides/notesSlide{n}.xml'))
        assert any(len(node.text or '') > 40 for node in notes.findall('.//a:t', NS)), f'Slide {n}: missing notes'
    movie_rels = ET.fromstring(deck.read(f'ppt/slides/_rels/slide{demo_position}.xml.rels'))
    targets = [r.attrib['Target'] for r in movie_rels if r.attrib['Type'].endswith('/video') and r.get('TargetMode') != 'External']
    assert len(targets) == 1, 'Demo must be embedded on the same slide as the web edition'
    embedded = deck.read(posixpath.normpath(posixpath.join('ppt/slides', targets[0])))
    assert hashlib.sha256(embedded).digest() == hashlib.sha256(video).digest(), 'Demo versions differ'
assert end <= 480, 'Talk exceeds eight minutes'
print(f'{len(slides)} slides, notes, source lines, embedded demo, PDF pages and {end // 60}:{end % 60:02} schedule verified.')
