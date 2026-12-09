"""Validate the shipped files, including media relationships inside PowerPoint."""
import hashlib
import json
import posixpath
import subprocess

import pymupdf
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
media = PUBLIC / 'presentation-media'
video_file = media / 'walkthrough-story.mp4'
video = video_file.read_bytes()
poster = (media / 'walkthrough-story.jpg').read_bytes()
assert video[4:8] == b'ftyp'
assert video != (media / 'research-index-walkthrough.mp4').read_bytes(), 'Story cut and full walkthrough must be distinct'
assert hashlib.sha256((PUBLIC / 'team-7-matt-original.pptx').read_bytes()).hexdigest() == '1aeae80a6952f2dbc43cef3c54b176f9c8d286742bebc17244cb138e7d071840', 'Original PowerPoint changed'
assert all(not ({'speaker', 'cue', 'notes'} & slide.keys()) for slide in slides), 'Schedule and notes belong in companion.json'
assert [item['id'] for item in companion] == [1, 3, 2, 5, 6, 7, 8, 4], 'Original classroom order changed'
assert [item['cue'].split(' · ')[0] for item in companion] == ['Matt', 'Matt', 'Matt', 'John', 'John', 'Matt', 'Matt + John', 'John'], 'Presenter changed'
duration = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', str(video_file)], text=True))
assert 29.9 <= duration <= 30.1, 'The classroom story cut should be 30 seconds'
pdf = pymupdf.open(PUBLIC / 'team-7-presentation.pdf')
assert len(pdf) == len(slides), 'PDF page count differs'
end = 0
with ZipFile(PUBLIC / 'team-7-presentation.pptx') as deck:
    assert deck.testzip() is None
    assert len(ET.fromstring(deck.read('ppt/presentation.xml')).findall('.//p:sldId', NS)) == len(slides) == 8
    for n, note in enumerate(companion, 1):
        slide = slides[note['id'] - 1]
        document = ET.fromstring(deck.read(f'ppt/slides/slide{n}.xml'))
        text = words(' '.join(node.text or '' for node in document.findall('.//a:t', NS)))
        pdf_page = pdf[n - 1]
        pdf_text = words(pdf_page.get_text())
        for value in [slide['title'], slide['section'], note['cue'], slide['source'], *(part for block in slide['blocks'] for part in block)]:
            assert words(value) in text and words(value) in pdf_text, f'Slide {n}: stale text {value!r}'
        for block in pdf_page.get_text('blocks'):
            x0, y0, x1, y1, *_ = block
            assert 0 <= x0 < x1 <= pdf_page.rect.width and 0 <= y0 < y1 <= pdf_page.rect.height, f'Slide {n}: text outside page'
            assert not (y0 < 478 < y1), f'Slide {n}: text overlaps footer'
        start, stop = note['cue'].split('·')[-1].strip().split('–')
        assert seconds(start) == end < seconds(stop), f'Slide {n}: timing gap'
        end = seconds(stop)
        notes = ET.fromstring(deck.read(f'ppt/notesSlides/notesSlide{n}.xml'))
        notes_text = words(' '.join(node.text or '' for node in notes.findall('.//a:t', NS)))
        for value in [note['cue'], note['note'], note['footnote'], note['reference']['label'], note['reference']['href']]:
            assert words(value) in notes_text, f'Slide {n}: stale presenter notes'
    movie_rels = ET.fromstring(deck.read(f'ppt/slides/_rels/slide{demo_position}.xml.rels'))
    targets = [r.attrib['Target'] for r in movie_rels if r.attrib['Type'].endswith('/video') and r.get('TargetMode') != 'External']
    assert len(targets) == 1, 'Demo must be embedded on the same slide as the web edition'
    embedded = deck.read(posixpath.normpath(posixpath.join('ppt/slides', targets[0])))
    assert hashlib.sha256(embedded).digest() == hashlib.sha256(video).digest(), 'Demo versions differ'
    images = [r.attrib['Target'] for r in movie_rels if r.attrib['Type'].endswith('/image')]
    assert any(deck.read(posixpath.normpath(posixpath.join('ppt/slides', target))) == poster for target in images), 'Demo poster versions differ'
    assert any(pdf.extract_image(image[0])['image'] == poster for image in pdf[demo_position - 1].get_images()), 'PDF poster versions differ'
assert end == 435, 'Finish should be 7:15 with 45 seconds in reserve'
print(f'{len(slides)} slides, PDF/PPTX content, exact notes, original deck, media and {end // 60}:{end % 60:02} schedule verified.')
