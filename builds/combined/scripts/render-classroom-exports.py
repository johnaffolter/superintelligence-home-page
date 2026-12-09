"""Regenerate the eight classroom slides with python-pptx and reportlab."""
import argparse
import json
from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.util import Pt
from reportlab import rl_config
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parents[1]
WIDTH, HEIGHT = 960, 540
PAPER, INK, TEAL, RULE = 'F1F5F5', '162839', '12675F', 'A3B7C4'


def wrap(value, font, size, width):
    line = ''
    for word in value.split():
        candidate = f'{line} {word}'.strip()
        if line and pdfmetrics.stringWidth(candidate, font, size) > width:
            yield line
            line = word
        else:
            line = candidate
    if line:
        yield line


def render(font_dir, output):
    rl_config.useA85 = 0
    for font, weight in [('Body', 'Regular'), ('Strong', 'Bold')]:
        pdfmetrics.registerFont(TTFont(font, str(font_dir / f'Geist-{weight}.ttf')))
    content = ROOT / 'app/presentation'
    slides = json.loads((content / 'slides.json').read_text())
    companion = json.loads((content / 'companion.json').read_text())
    media = ROOT / 'public/presentation-media'
    deck = Presentation()
    deck.slide_width, deck.slide_height = Pt(WIDTH), Pt(HEIGHT)
    deck.core_properties.title = 'Team 7 · Superintelligence Research Index'
    deck.core_properties.author = 'John Affolter and Matt Baxter'
    pdf = Canvas(str(output / 'team-7-presentation.pdf'), pagesize=(WIDTH, HEIGHT), invariant=True)
    pdf.setTitle(deck.core_properties.title)
    pdf.setAuthor(deck.core_properties.author)

    for i, note in enumerate(companion, 1):
        exhibit_id = note['id']
        data = slides[exhibit_id - 1]
        slide = deck.slides.add_slide(deck.slide_layouts[6])
        slide.background.fill.solid()
        slide.background.fill.fore_color.rgb = RGBColor.from_string(PAPER)
        pdf.setFillColor(HexColor(f'#{PAPER}'))
        pdf.rect(0, 0, WIDTH, HEIGHT, fill=1, stroke=0)

        def text(value, x, top, width, size, color=INK, bold=False):
            font = 'Strong' if bold else 'Body'
            lines = list(wrap(value, font, size, width - 4))
            step = size * 1.23
            box = slide.shapes.add_textbox(Pt(x), Pt(top), Pt(width), Pt(step * len(lines) + 2))
            frame = box.text_frame
            frame.word_wrap = False
            frame.margin_left = frame.margin_right = frame.margin_top = frame.margin_bottom = 0
            for row, line in enumerate(lines):
                p = frame.paragraphs[0] if row == 0 else frame.add_paragraph()
                p.line_spacing = Pt(step)
                p.space_before = p.space_after = Pt(0)
                run = p.add_run()
                run.text = line
                run.font.name = 'Geist'
                run.font.size = Pt(size)
                run.font.bold = bold
                run.font.color.rgb = RGBColor.from_string(color)
                pdf.setFont(font, size)
                pdf.setFillColor(HexColor(f'#{color}'))
                pdf.drawString(x, HEIGHT - (top + row * step + size), line)
            return top + step * len(lines)

        text('TEAM 7 / SUPERINTELLIGENCE RESEARCH INDEX', 42, 22, 760, 13, bold=True)
        text(f'{i:02d} / {len(slides):02d}', 845, 22, 72, 13, color=TEAL, bold=True)
        text(data['section'], 42, 71, 875, 15, color=TEAL, bold=True)
        title_bottom = text(data['title'], 42, 101, 875, 40, bold=True)
        top = max(title_bottom + 22, 172)
        two_column = exhibit_id in (1, 4)
        for label, body in data['blocks']:
            width = 380 if two_column else 870
            top = text(label, 42, top, width, 15, color=TEAL, bold=True) + 4
            top = text(body, 42, top, width, 19 if two_column else 21) + 13
        assert top < 474, f'Slide {i}: blocks overlap footer'

        if two_column:
            path = media / ('walkthrough-story.jpg' if exhibit_id == 4 else 'story.png')
            x, y, w, h = 440, 175, 475, 267
            pdf.drawImage(str(path), x, HEIGHT - y - h, width=w, height=h, preserveAspectRatio=True, anchor='c', mask='auto')
            if exhibit_id == 4:
                slide.shapes.add_movie(str(media / 'walkthrough-story.mp4'), Pt(x), Pt(y), Pt(w), Pt(h), poster_frame_image=str(path), mime_type='video/mp4')
            else:
                picture = slide.shapes.add_picture(str(path), Pt(520), Pt(y), height=Pt(h))
                picture._element.nvPicPr.cNvPr.set('descr', 'Recorded index card for story 340')

        pdf.setStrokeColor(HexColor(f'#{RULE}'))
        pdf.line(42, HEIGHT - 478, 918, HEIGHT - 478)
        text(note['cue'], 42, 490, 262, 14, bold=True)
        assert text(data['source'], 312, 490, 606, 14) < HEIGHT
        slide.notes_slide.notes_text_frame.text = '\n\n'.join([
            note['cue'], note['note'], note['footnote'],
            f"{note['reference']['label']}: {note['reference']['href']}",
        ])
        pdf.showPage()

    deck.save(output / 'team-7-presentation.pptx')
    pdf.save()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--font-dir', type=Path, required=True, help='Directory with Geist-Regular.ttf and Geist-Bold.ttf')
    parser.add_argument('--output', type=Path, default=ROOT / 'public')
    args = parser.parse_args()
    render(args.font_dir, args.output)
