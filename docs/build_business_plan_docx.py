# -*- coding: utf-8 -*-
import os
import shutil
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

DOCS_DIR = r'c:\가비지\docs'
IMG_DIR = os.path.join(DOCS_DIR, 'images')
os.makedirs(DOCS_DIR, exist_ok=True)


def set_cell_bg(cell, hex_color):
    shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>')
    cell._tc.get_or_add_tcPr().append(shading)


def set_cell_margins(cell, top=100, bottom=100, left=140, right=140):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement('w:tcMar')
    for m, val in [('top', top), ('bottom', bottom), ('left', left), ('right', right)]:
        node = OxmlElement(f'w:{m}')
        node.set(qn('w:w'), str(val))
        node.set(qn('w:type'), 'dxa')
        tcMar.append(node)
    tcPr.append(tcMar)


def set_table_borders(table, color="333333", sz="6", val="single"):
    tblPr = table._tbl.tblPr
    borders = parse_xml(f'''
        <w:tblBorders {nsdecls("w")}>
            <w:top w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>
            <w:bottom w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>
            <w:left w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>
            <w:right w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>
            <w:insideH w:val="{val}" w:sz="4" w:space="0" w:color="{color}"/>
            <w:insideV w:val="{val}" w:sz="4" w:space="0" w:color="{color}"/>
        </w:tblBorders>
    ''')
    tblPr.append(borders)


def format_run(run, font_name='맑은 고딕', size_pt=10.0, bold=False, color_rgb=None):
    run.font.name = font_name
    run._element.rPr.rFonts.set(qn('w:eastAsia'), font_name)
    run.font.size = Pt(size_pt)
    run.font.bold = bold
    if color_rgb:
        run.font.color.rgb = RGBColor(*color_rgb)


def add_p(container, text="", size_pt=10.0, bold=False, align=WD_ALIGN_PARAGRAPH.LEFT,
          space_before=2, space_after=3, line_spacing=1.3, color_rgb=(20, 20, 20)):
    p = container.add_paragraph() if hasattr(container, 'add_paragraph') else container
    p.alignment = align
    pf = p.paragraph_format
    pf.space_before = Pt(space_before)
    pf.space_after = Pt(space_after)
    pf.line_spacing = line_spacing
    if text:
        r = p.add_run(text)
        format_run(r, size_pt=size_pt, bold=bold, color_rgb=color_rgb)
    return p


def add_labeled_bullet(container, prefix, body, size_pt=10.0):
    p = container.add_paragraph()
    pf = p.paragraph_format
    pf.space_before = Pt(1.5)
    pf.space_after = Pt(2.5)
    pf.line_spacing = 1.28
    pf.left_indent = Cm(0.35)
    pf.first_line_indent = Cm(-0.35)
    r1 = p.add_run(prefix)
    format_run(r1, size_pt=size_pt, bold=True, color_rgb=(15, 23, 42))
    r2 = p.add_run(body)
    format_run(r2, size_pt=size_pt, bold=False, color_rgb=(30, 41, 59))
    return p


def add_template_section_box(doc, sub_title, guide_line, items_list, image_path=None, image_caption=None):
    tbl = doc.add_table(rows=2, cols=2)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(tbl, color="222222", sz="6")

    c00 = tbl.cell(0, 0)
    c01 = tbl.cell(0, 1)
    c00.width = Cm(6.5)
    c01.width = Cm(10.0)
    set_cell_bg(c00, "F1F5F9")
    set_cell_margins(c00, top=70, bottom=70, left=120, right=120)
    p_tab = c00.paragraphs[0]
    p_tab.paragraph_format.space_before = Pt(1)
    p_tab.paragraph_format.space_after = Pt(1)
    r_tab = p_tab.add_run(sub_title)
    format_run(r_tab, size_pt=10.5, bold=True, color_rgb=(15, 23, 42))

    tcPr01 = c01._tc.get_or_add_tcPr()
    tcPr01.append(parse_xml(f'''
        <w:tcBorders {nsdecls("w")}>
            <w:top w:val="nil"/>
            <w:left w:val="single" w:sz="6" w:color="222222"/>
            <w:right w:val="nil"/>
            <w:bottom w:val="single" w:sz="6" w:color="222222"/>
        </w:tcBorders>
    '''))

    body_cell = tbl.cell(1, 0).merge(tbl.cell(1, 1))
    set_cell_margins(body_cell, top=130, bottom=140, left=160, right=160)

    p0 = body_cell.paragraphs[0]
    p0.paragraph_format.space_before = Pt(2)
    p0.paragraph_format.space_after = Pt(6)
    r_guide = p0.add_run(f"- {guide_line}")
    format_run(r_guide, size_pt=9.5, bold=True, color_rgb=(100, 116, 139))

    for item in items_list:
        if isinstance(item, tuple):
            head_txt, body_txt = item
            add_labeled_bullet(body_cell, head_txt, body_txt, size_pt=10.0)
        else:
            add_p(body_cell, item, size_pt=10.0, bold=True, space_before=5, space_after=2, color_rgb=(234, 88, 12))

    if image_path and os.path.exists(image_path):
        p_img = body_cell.add_paragraph()
        p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_img.paragraph_format.space_before = Pt(6)
        p_img.paragraph_format.space_after = Pt(2)
        run_img = p_img.add_run()
        run_img.add_picture(image_path, width=Cm(15.0))
        if image_caption:
            add_p(body_cell, image_caption, size_pt=8.5, bold=True,
                  align=WD_ALIGN_PARAGRAPH.CENTER, space_before=1, space_after=3, color_rgb=(71, 85, 105))

    add_p(doc, "", size_pt=6, space_before=1, space_after=2)


def build_docx():
    doc = Document()

    for section in doc.sections:
        section.page_width = Cm(21.0)
        section.page_height = Cm(29.7)
        section.top_margin = Cm(1.8)
        section.bottom_margin = Cm(1.8)
        section.left_margin = Cm(2.0)
        section.right_margin = Cm(2.0)

    # =========================================================================
    # [PAGE 1] 표지
    # =========================================================================
    for _ in range(4):
        add_p(doc, "", size_pt=10)

    cover_box = doc.add_table(rows=1, cols=1)
    cover_box.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(cover_box, color="000000", sz="12")
    cc = cover_box.cell(0, 0)
    cc.width = Cm(14.0)
    set_cell_margins(cc, top=360, bottom=360, left=200, right=200)
    cp = cc.paragraphs[0]
    cp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cr = cp.add_run("사 업 계 획 서")
    format_run(cr, size_pt=24.0, bold=True, color_rgb=(0, 0, 0))

    for _ in range(3):
        add_p(doc, "", size_pt=10)

    add_p(doc, "(사업아이템명 : 아마추어 농구 매칭 및 개인 기록 웹서비스 '가비지타임')",
          size_pt=10.5, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=6, space_after=6)

    for _ in range(7):
        add_p(doc, "", size_pt=10)

    add_p(doc, "2026. 11.", size_pt=10.5, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=6, space_after=12)

    for _ in range(5):
        add_p(doc, "", size_pt=10)

    add_p(doc, "성  명 :                                (인)",
          size_pt=10.5, bold=True, align=WD_ALIGN_PARAGRAPH.RIGHT, space_before=6, space_after=6)

    doc.add_page_break()

    # =========================================================================
    # [PAGE 2] 사업계획 요약서
    # =========================================================================
    p_sum_title = add_p(doc, "사업계획 요약서", size_pt=11.0, bold=True,
                        align=WD_ALIGN_PARAGRAPH.CENTER, space_before=2, space_after=8)
    p_sum_title.runs[0].underline = True

    sum_tbl = doc.add_table(rows=6, cols=2)
    sum_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(sum_tbl, color="222222", sz="6")

    summary_rows = [
        ("아이템명", [
            ("• 아이템명 : ", "아마추어 농구 소셜 매칭 및 개인 기록·티어 관리 웹서비스 「가비지타임 (Garbage Time)」")
        ]),
        ("적용분야", [
            ("• 적용분야 : ", "생활체육(농구) 매칭 웹서비스 / 스포츠 기록 관리 플랫폼")
        ]),
        ("사업개요", [
            ("○ 창업동기 및 사업의 기대효과\n",
             "  - [창업동기] 대학생들이 농구를 하고 싶어도 10명을 모으기 힘들고, 오픈채팅으로 게스트를 구하면 실력 차이가 너무 심해 경기가 재미없어지는 문제를 직접 겪음. 풋살의 '플랩풋볼'처럼 농구도 혼자 쉽게 신청하고 내 실력(티어)과 기록을 관리할 수 있는 웹서비스를 만들고자 시작함.\n"
             "  - [기대효과] 고정된 동호회가 없는 대학생·직장인도 원하는 시간에 비슷한 실력의 사람들과 재미있게 농구를 즐길 수 있고, 내 경기 기록이 남는 재미를 통해 꾸준한 운동 참여를 유도함."),
            ("○ 사업내용 및 특성\n",
             "  - [참가자용 웹페이지] 스마트폰으로 접속해 시간·장소(카카오맵 연동)·모집 인원을 보고 간편하게 매치를 신청하며, 경기 후 마이페이지에서 내 티어 점수와 오각형 그래프를 확인함.\n"
             "  - [매니저용 웹페이지] 현장에 나간 대학생 매니저가 참가자들의 티어 점수를 바탕으로 양 팀을 비슷하게 나누고, 경기 중 태블릿으로 득점·리바운드·어시스트 등을 터치해 기록함.")
        ]),
        ("보유기술", [
            ("○ 보유기술의 수준 (웹 프로토타입 직접 구현 및 무료 클라우드 배포 완료)\n",
             "  - 학부 수준에서 다룰 수 있는 웹 기술(HTML, CSS, React)과 파이썬(Python) 서버를 이용해 실제 스마트폰으로 접속 가능한 프로토타입 웹사이트를 직접 제작함.\n"
             "  - 득점뿐만 아니라 리바운드, 어시스트, 스틸, 블록을 종합해 개인 활약도(ABEi)를 계산하고, 루키부터 마스터까지 5단계 티어를 나누는 자체 점수 계산식을 적용함."),
            ("○ 기술의 파급효과\n",
             "  - 그동안 '중하', '하'처럼 애매하게 말하던 농구 실력을 객관적인 티어 점수로 보여줄 수 있으며, 추후 교내 동아리 리그전이나 다른 구기 종목(배드민턴, 족구 등)에도 쉽게 응용할 수 있음.")
        ]),
        ("시장분석", [
            ("○ 목표시장 규모 및 전망\n",
             "  - 최근 슬램덩크 영화 흥행과 프로농구(KBL) 인기 회복으로 2030 세대의 농구 관심도가 높아졌고, 날씨에 구애받지 않는 실내 농구장 대관 수요가 꾸준히 증가하고 있음.\n"
             "  - 1차 목표 시장은 창업팀 주변인 세종·대전 지역 대학생 및 2030 농구 동호인이며, 점차 인근 지역으로 넓혀갈 계획임."),
            ("○ 사업화 가능성 및 마케팅 전략\n",
             "  - [초기 운영] 고려대 세종캠퍼스 주변 및 세종·대전 실내체육관을 중심으로 주 2~3회 저녁 매치를 열어 실제 수요를 검증함.\n"
             "  - [홍보 전략] 대학교 에브리타임 홍보, 교내 농구 동아리 제휴, 경기 후 '내 오각형 기록 카드'를 인스타그램 스토리에 올리면 참가비를 할인해 주는 이벤트 진행.")
        ]),
        ("사업화\n추진계획", [
            ("○ 생산과 시설확보 계획\n",
             "  - 큰돈이 드는 체육관 직접 임대 대신, 학교 체육관이나 동네 실내체육관의 비어 있는 시간대를 2시간 단위로 빌려서 진행하며, 농구 규칙을 잘 아는 대학생을 파트타임 매니저로 채용함."),
            ("○ 사업화 추진일정\n",
             "  - 1단계(현재): 웹 프로토타입 제작 및 지인 테스트 완료 → 2단계(1차년도 전반기): 세종·대전 지역 주 2~3회 시범 매치 운영 → 3단계(1차년도 후반기~2차년도): 정기 매치 확대 및 대학생 아마추어 대회 개최."),
            ("○ 사업계획 차질시 대처방안\n",
             "  - [인원 미달 시] 5대5(10명)가 안 모이면 3대3 반코트 경기로 유연하게 전환하여 취소 없이 진행 / [대관 문제 시] 이미 코트를 빌린 기존 농구 동호회에 우리 웹으로 게스트를 구해주고 기록을 측정해 주는 방식으로 협력.")
        ])
    ]

    for row_idx, (label, content_tuples) in enumerate(summary_rows):
        c_left = sum_tbl.cell(row_idx, 0)
        c_right = sum_tbl.cell(row_idx, 1)
        c_left.width = Cm(2.8)
        c_right.width = Cm(13.7)
        c_left.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        c_right.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        set_cell_bg(c_left, "F8FAFC")
        set_cell_margins(c_left, top=80, bottom=80, left=80, right=80)
        set_cell_margins(c_right, top=80, bottom=80, left=120, right=120)

        p_l = c_left.paragraphs[0]
        p_l.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r_l = p_l.add_run(label)
        format_run(r_l, size_pt=10.0, bold=True, color_rgb=(15, 23, 42))

        for idx, (head_t, body_t) in enumerate(content_tuples):
            p_r = c_right.paragraphs[0] if idx == 0 else c_right.add_paragraph()
            p_r.paragraph_format.space_before = Pt(2)
            p_r.paragraph_format.space_after = Pt(3)
            p_r.paragraph_format.line_spacing = 1.24
            r_h = p_r.add_run(head_t)
            format_run(r_h, size_pt=9.5, bold=True, color_rgb=(15, 23, 42))
            r_b = p_r.add_run(body_t)
            format_run(r_b, size_pt=9.5, bold=False, color_rgb=(30, 41, 59))

    doc.add_page_break()

    # =========================================================================
    # [SECTION 1] 1. 창업사업개요
    # =========================================================================
    add_p(doc, "1. 창업사업개요", size_pt=11.0, bold=True, space_before=2, space_after=6)

    add_template_section_box(
        doc,
        sub_title="1-1. 창업동기",
        guide_line="창업 목적 및 배경, 사업의지, 아이템 선정 동기 등",
        items_list=[
            "■ 1. 평소 농구를 하면서 직접 겪은 불편함 (창업 배경)",
            ("① 혼자서는 농구하러 가기가 너무 어려움 : ",
             "농구 한 경기를 하려면 최소 10명(5대5)이 모여야 하는데, 대학생들이 시험 기간이나 알바 때문에 시간을 맞추기 어렵다 보니 정작 농구를 하고 싶어도 인원을 모으지 못해 포기하는 경우가 많았음."),
            ("② 오픈채팅 게스트 모집의 불편함과 심각한 실력 차이 : ",
             "지금은 다음 카페나 카카오톡 오픈채팅방에서 수기로 게스트를 구하고 계좌이체를 일일이 확인하고 있음. 특히 자기 실력을 주관적으로 '중하', '하'라고 적고 모이다 보니, 막상 가보면 너무 잘하는 사람들과 초보자가 섞여 한쪽이 일방적으로 이기는 재미없는 경기가 자주 발생함."),
            ("③ 열심히 뛰어도 남는 기록이 없음 : ",
             "풋살은 '플랩풋볼' 같은 서비스가 잘 되어 있지만, 농구는 내가 오늘 몇 점을 넣었는지, 리바운드를 몇 개 잡았는지 기록해 주는 곳이 없어 경기가 끝나면 아쉬움이 남았음."),
            "■ 2. 아이템 선정 동기 및 프로젝트 추진 의지",
            ("• 왜 이름이 '가비지타임(Garbage Time)'인가? : ",
             "농구에서 점수 차가 너무 크게 벌어져 승패가 의미 없어진 경기 막판 시간을 '가비지타임'이라고 부름. 우리 서비스는 실력에 맞는 공정한 팀 배정과 꼼꼼한 기록을 통해 버려지는 시간 없이 모두가 끝까지 주인공처럼 재미있게 뛰게 만들자는 의미를 담았음."),
            ("• 직접 웹 프로토타입을 만들며 확인한 가능성 : ",
             "아이디어만 생각한 것이 아니라, 실제로 친구들과 함께 써볼 수 있는 웹사이트(참가자용 화면, 매니저용 기록 화면)를 직접 코딩해 만들고 무료 서버(Render)에 올려서 스마트폰으로 접속 및 매치 신청 테스트까지 마쳤음.")
        ]
    )

    add_template_section_box(
        doc,
        sub_title="1-2. 사업내용 및 특성 (린 캔버스 요약)",
        guide_line="서비스 주요 기능, 진행 방식 및 한눈에 보는 린 캔버스(Lean Canvas)",
        items_list=[
            "■ '가비지타임' 서비스 이용 순서 (4단계)",
            ("① 간편 프로필 등록 (온보딩) : ",
             "처음 로그인하면 이름, 나이, 키/몸무게, 주로 뛰는 지역, 선호 포지션(가드/포워드/센터)을 입력하고 기본 티어 점수(1,000점)를 받음."),
            ("② 매치 확인 및 1초 참가 신청 : ",
             "로비 화면에서 언제(시간), 어디서(체육관 위치 카카오맵 연동), 몇 명이 모였는지 크게 확인하고 버튼 하나로 신청함."),
            ("③ 현장 매니저의 자동 팀 배정 및 태블릿 기록 : ",
             "경기장에 모이면 대학생 매니저가 참가자들의 티어 점수를 기준으로 A팀과 B팀 실력이 비슷하게 자동 배정해주고, 경기 중 태블릿 화면을 터치해 득점·리바운드·어시스트·스틸·블록·파울을 실시간으로 기록함."),
            ("④ 경기 종료 후 내 티어 변화 및 오각형 차트 확인 : ",
             "경기가 끝나면 내 활약도에 따라 티어 점수가 오르거나 내리고, 마이페이지에서 내 플레이 스타일(오각형 그래프)과 칭호 뱃지를 바로 확인할 수 있음.")
        ],
        image_path=os.path.join(IMG_DIR, 'lean_canvas.png'),
        image_caption="[그림 1] 가비지타임 프로젝트 린 캔버스 (Lean Canvas) 한 장 요약"
    )

    doc.add_page_break()

    # =========================================================================
    # [SECTION 2] 2. 보유기술 및 프로토타입(MVP) 구현 현황
    # =========================================================================
    add_p(doc, "2. 보유기술 및 프로토타입(MVP) 구현 현황", size_pt=11.0, bold=True, space_before=2, space_after=6)

    add_template_section_box(
        doc,
        sub_title="2-1. 보유기술의 수준 및 직접 구현한 화면",
        guide_line="현재까지 직접 개발 완료한 웹서비스 구성 및 작동 화면",
        items_list=[
            "■ 학부 수준에서 직접 구현 완료한 3가지 핵심 요소",
            ("① 참가자용 모바일 웹페이지 (index.html) : ",
             "별도로 앱스토어에서 무거운 앱을 설치할 필요 없이, 카카오톡 등으로 받은 인터넷 링크만 누르면 스마트폰 화면 비율에 딱 맞게 열리는 반응형 웹페이지로 구현함. 다크모드/화이트모드 전환과 처음 온 사람을 위한 사용설명서 팝업도 넣었음."),
            ("② 매니저 전용 관리 및 기록 페이지 (admin.html) : ",
             "일반 참가자가 자기 기록을 마음대로 조작하지 못하도록 비밀번호(PIN 번호)를 아는 매니저만 들어갈 수 있는 관리자 페이지를 분리함. 여기서 새로운 매치 방을 개설하고, 참가자 명단 확인 및 경기 중 점수판·스탯 입력을 터치로 쉽게 할 수 있음."),
            ("③ 여러 명이 함께 쓰는 파이썬(Python) 서버 및 클라우드 배포 (server.py) : ",
             "내 컴퓨터에서만 도는 것이 아니라 무료 클라우드(Render.com)에 서버를 올려서, 실제로 친구들이 각자 스마트폰으로 동시에 매치 참가 버튼을 누르고 매니저가 기록을 마감하면 모든 친구의 폰에 결과가 똑같이 반영되도록 연동함.")
        ],
        image_path=os.path.join(IMG_DIR, 'mvp_ui_mockup.png'),
        image_caption="[그림 2] 실제 구현 완료한 가비지타임 웹 화면 (① 참가자 매칭 로비 → ② 매니저 기록 패드 → ③ 마이페이지)"
    )

    add_template_section_box(
        doc,
        sub_title="2-2. 자체 점수 계산 방식(ABEi) 및 기대효과",
        guide_line="농구 포지션별 특성을 반영한 공정한 점수 계산식과 파급효과",
        items_list=[
            "■ 득점만 보지 않고 리바운드·수비까지 인정해 주는 '활약도 점수(ABEi)'",
            ("• 활약도 계산 공식 : ",
             "내 활약도(ABEi) = 득점 + (1.5 × 리바운드) + (2.0 × 어시스트) + (2.0 × 스틸) + (2.0 × 블록) - (2.0 × 턴오버) - (1.0 × 파울)"),
            ("• 공식을 이렇게 만든 이유 : ",
             "동네 농구에서 혼자 공을 독점하며 슛만 던지는 플레이를 줄이고, 리바운드나 패스(어시스트), 수비(스틸·블록)처럼 팀을 위해 궂은일을 한 학생들에게 더 높은 점수를 주기 위해서임."),
            "■ 팀이 져도 내가 열심히 뛰면 점수를 지켜주는 시스템",
            ("• 승패 점수 반영 방식 : ",
             "우리 팀 평균 활약도와 내 활약도를 비교해서, 팀이 졌더라도 내가 팀 내에서 열심히 활약했다면 점수 감점을 최소화(-20점 대신 -13점만 차감)해 억울함을 줄이고 끝까지 열심히 뛰도록 만듦."),
            ("• 5단계 티어와 재미있는 칭호 부여 : ",
             "점수에 따라 [루키 → 비기너 → 아마추어 → 프로 → 마스터] 5단계 등급이 부여되고, 어시스트가 많으면 '코트 위의 지휘자', 리바운드가 많으면 '골밑의 지배자' 같은 칭호 뱃지가 자동으로 달림.")
        ],
        image_path=os.path.join(IMG_DIR, 'abei_algorithm.png'),
        image_caption="[그림 3] 활약도에 따른 경기 후 점수 변화 원리(좌) 및 마이페이지 오각형 능력치 차트(우)"
    )

    doc.add_page_break()

    # =========================================================================
    # [SECTION 3] 3. 시장분석 및 제품 경쟁력
    # =========================================================================
    add_p(doc, "3. 시장분석 및 제품 경쟁력", size_pt=11.0, bold=True, space_before=2, space_after=6)

    add_template_section_box(
        doc,
        sub_title="3-1. 목표시장 규모 및 전망",
        guide_line="대학생 및 2030 아마추어 농구 게스트 시장 현황과 홍보 전략",
        items_list=[
            "■ 목표 시장 현황 및 타겟 고객",
            ("• 늘어나는 2030 실내 농구 및 소셜 매칭 수요 : ",
             "농구 영화 흥행과 프로농구 인기로 농구를 즐기는 20대 대학생과 직장인이 많아졌으며, 최근에는 미세먼지나 날씨 때문에 야외 코트보다 돈을 내고 쾌적한 실내체육관에서 뛰려는 수요가 계속 늘고 있음."),
            ("• 우리의 1차 핵심 타겟 : ",
             "세종시(고려대 세종캠퍼스, 홍익대 세종캠퍼스 및 보람동·나성동 일대)와 인근 대전(유성구 대학가)에서 농구는 하고 싶지만 고정 팀이 없거나 평일 저녁·주말에 가볍게 한 경기 뛰고 싶은 2030 남녀 대학생 및 직장인."),
            "■ 대학생 팀에 맞는 현실적인 홍보 및 마케팅 전략 (3-2)",
            ("① 대학교 에브리타임 및 농구 동아리 네트워크 활용 : ",
             "초기 광고비를 크게 쓰지 않고도 타겟이 모여 있는 대학교 에브리타임 홍보 게시판, 교내 농구 동아리 및 체육대학 학생들을 통해 첫 참가자들을 빠르게 모집함."),
            ("② 인스타그램 스토리 '내 오각형 스탯 카드' 공유 이벤트 : ",
             "20대 대학생들이 자신의 운동 기록을 SNS에 인증하는 것을 좋아하는 점에 착안하여, 경기 후 마이페이지에 나온 내 티어와 오각형 그래프 화면을 캡처해 인스타 스토리에 올리면 다음 경기 참가비를 2,000원 할인해 주는 바이럴 이벤트를 진행함.")
        ]
    )

    add_template_section_box(
        doc,
        sub_title="3-3. 제품경쟁력",
        guide_line="경쟁사 대비 가격 및 품질경쟁력",
        items_list=[
            "■ 1. 가격 경쟁력 : 대학생이 부담 없이 낼 수 있는 1회 10,000원",
            ("• 커피 두 잔 값으로 즐기는 2시간 실내 농구 + 공식 기록 : ",
             "기존 오픈채팅에서 게스트비를 내고 가면 코트만 빌려주고 끝이지만, 가비지타임은 1회 10,000원(3대3 반코트는 8,000원)에 ① 쾌적한 실내 코트, ② 매니저의 경기 진행 및 팀 조끼 대여, ③ 내 개인 스탯 기록과 티어 관리까지 모두 제공하여 가격 대비 만족도가 매우 높음."),
            "■ 2. 품질 경쟁력 : 기존 오픈채팅 및 타 플랫폼과의 차별점",
            ("① 축구 위주인 기존 플랫폼(플랩풋볼 등)과 달리 '농구'에 완전 특화 : ",
             "농구만의 포지션(가드·포워드·센터)과 7가지 세부 기록(득점·리바운드·어시스트·스틸·블록·턴오버·파울)을 그대로 반영한 맞춤형 웹서비스임."),
            ("② 눈치 보지 않는 공정한 팀 나누기 : ",
             "현장에서 가위바위보나 친분으로 팀을 나누지 않고, 웹에 쌓인 티어 점수를 기준으로 매니저 프로그램이 양 팀 평균 실력을 50대50으로 자동 배정해 주어 초보자도 소외되지 않고 재미있게 뛸 수 있음."),
            ("③ 앱 설치가 필요 없는 편리한 웹 방식 : ",
             "복잡한 회원가입이나 앱 다운로드 없이 스마트폰 인터넷 창에서 바로 켜지고, 카카오맵으로 체육관 위치를 바로 찾을 수 있어 사용이 매우 간편함.")
        ]
    )

    add_template_section_box(
        doc,
        sub_title="3-4. 성장가능성",
        guide_line="개발 제품군의 수명주기 및 지속성장전략 / 위험요소 분석 및 사업화 차질 시 대응전략",
        items_list=[
            "■ 단계별 지속 성장 전략",
            ("• 1단계 (초기 안착) — 세종·대전 대학가 정기 매치 정착 : ",
             "매주 금요일 저녁·주말에 고정 매치를 열어 단골 참가자 100~200명을 확보하고 티어 점수 데이터를 쌓음."),
            ("• 2단계 (확장기) — 티어별 소규모 대학생 농구대회 개최 : ",
             "비슷한 티어(예: 루키~비기너 컵, 아마추어 컵)끼리만 맞붙는 주말 원데이 토너먼트를 열어, 초보자들도 대회에 나가 우승해 보는 색다른 경험을 제공하고 참가비 수익을 창출함."),
            ("• 3단계 (장기 발전) — 동네 농구 동호회에 기록 프로그램 빌려주기 : ",
             "우리가 직접 매치를 열지 않는 다른 지역 동호회에도 우리 매니저 기록 패드(admin.html)를 쓸 수 있게 해주고 소액의 이용료를 받는 방식으로 확장 가능함."),
            "■ 예상되는 위험요소(Risk) 및 현실적인 대처 방안",
            ("① 신청 인원이 10명보다 적게 모였을 때 : ",
             "경기를 취소하면 신청자들이 실망하므로, 6~9명이 모였을 때는 현장에서 즉시 '3대3 반코트 토너먼트 매치'로 방식을 바꾸어 진행하고 차액(2,000원)을 돌려주어 경기 취소 일을 없앰."),
            ("② 경기 중 부상이나 다툼이 생길 위험 : ",
             "매치 시작 전 매니저가 간단한 준비운동과 안전 수칙을 안내하고, 기록 패드에서 개인 파울이 5개가 되면 화면이 빨갛게 깜빡이며 알려주는 기능(5파울 경고)을 통해 거친 플레이를 미리 방지함."),
            ("③ 인기 있는 시간대에 체육관 빌리기가 힘들 때 : ",
             "대관이 비교적 쉬운 대학교 내 체육관이나 평일 늦은 저녁(20~22시), 주말 오전 시간대를 우선 공략하고, 이미 체육관을 빌려둔 기존 동호회와 협력해 빈자리를 채워주는 공동 매치를 진행함.")
        ]
    )

    doc.add_page_break()

    # =========================================================================
    # [SECTION 4] 4. 시설확보 및 재무계획
    # =========================================================================
    add_p(doc, "4. 시설확보 및 재무계획", size_pt=11.0, bold=True, space_before=2, space_after=6)

    add_template_section_box(
        doc,
        sub_title="4-1. 생산과 시설 확보 계획",
        guide_line="조직 및 인력구성 / 기술개발, 총무, 영업, 생산인력 등 / 시설투자 및 설비 계획",
        items_list=[
            "■ 1. 대학생 창업팀 조직 및 역할 분담 (소규모 핵심 인력 운영)",
            ("• 팀장 (기획 및 웹 개발 담당, 1명) : ",
             "가비지타임 웹사이트(참가자용·매니저용) 기능 보완, 서버 관리 및 전체 매치 일정 총괄."),
            ("• 운영 및 총무 담당 (체육관 대관·정산 담당, 1명) : ",
             "세종·대전 지역 실내체육관 및 학교 체육관 대관 예약, 참가비 정산, 농구공·팀 조끼 등 비품 관리."),
            ("• 홍보 및 매니저 관리 담당 (SNS·현장 운영 담당, 1명) : ",
             "에브리타임·인스타그램 홍보 카드뉴스 제작, 경기 사진 촬영 및 현장 파트타임 매니저 스케줄 관리."),
            ("• 현장 매니저 (생산/진행 인력 — 대학생 파트타임 알바 3~5명) : ",
             "고정 월급을 주는 직원이 아니라, 경기가 열리는 날에만 현장에 나가 2시간 동안 출석 체크·팀 조끼 배분·태블릿 스탯 기록을 담당하고 경기당 알바비(30,000원)를 받는 대학생 매니저를 활용하여 인건비 부담을 줄임."),
            "■ 2. 시설 및 필요 장비 확보 계획 (초기 비용 최소화 전략)",
            ("• 별도 사무실 및 전용 체육관 임대 불필요 (무점포 운영) : ",
             "대학생 창업 특성상 비싼 월세가 나가는 사무실은 학교 내 창업보육실이나 스터디룸을 활용하고, 체육관은 매치가 있는 날에만 2시간 단위로 대관(회당 50,000~60,000원)하여 고정비를 아낌."),
            ("• 현장 진행용 기본 장비 구비 : ",
             "현장 스탯 입력용 보급형/중고 태블릿 PC 2대, A팀/B팀 구분용 번호 조끼 2세트(각 12벌), 시합용 농구공 4개, 호루라기, 간단한 응급 파스·밴드 구급함만 있으면 바로 매치 운영이 가능함.")
        ]
    )

    add_template_section_box(
        doc,
        sub_title="4-2. 재무계획",
        guide_line="소요자금, 자금 조달 방법 / 수익전망 / 손익분기점 분석, 추정손익계산서 등",
        items_list=[
            "■ 1. 초기 소요자금 및 조달 계획 : 총 5,000천원 (500만 원)",
            ("• 현실적인 초기 시작 비용 : ",
             "이미 웹사이트는 직접 만들어 두었기 때문에 외주 개발비가 들지 않음. 초기 체육관 대관 보증금 및 선납금(1,000천원), 기록용 태블릿 및 서버 도메인 비용(800천원), 에브리타임·SNS 홍보비(700천원), 조끼·농구공 등 소모품 구입(500천원), 초기 시범 경기 매니저 알바비 및 예비비(2,000천원)를 합쳐 총 500만 원이면 충분히 시작할 수 있음."),
            ("• 자금 조달 방법 : ",
             "창업팀원들이 모은 자기자금 2,000천원(200만 원)과 대학교 내 창업동아리 지원금(또는 LINC 3.0 학생 창업 지원금) 3,000천원(300만 원)을 합쳐 대출 없이 500만 원을 조달함."),
            "■ 2. 1경기당 수익 구조 및 손익분기점(BEP) 계산",
            ("• 1경기(5대5 풀코트, 2시간 기준) 수익 계산 : ",
             "참가자 12명 × 참가비 10,000원 = 경기당 매출 120,000원.\n"
             "여기서 체육관 2시간 대관료(60,000원) + 현장 매니저 알바비(30,000원) = 직접 비용 90,000원을 빼면, 1경기가 열릴 때마다 30,000원의 순수익이 남음."),
            ("• 손익분기점(BEP) 분석 : ",
             "웹 서버 유지비와 기본 홍보비, 소모품 교체비 등 한 달 고정 비용이 약 180,000원 정도이므로, 한 달에 딱 6경기(주 1.5경기)만 열어도 적자가 나지 않는 손익분기점을 넘기게 됨. 주 3~4경기씩 꾸준히 운영하면 첫해부터 안정적인 흑자 운영이 가능함.")
        ]
    )

    doc.add_page_break()

    # =========================================================================
    # [SECTION 5] 5. 재무계획 세부 표 (5-1, 5-2) — 대학생 실습 수준(총 500만 원)
    # =========================================================================
    add_p(doc, "5. 재무계획", size_pt=11.0, bold=True, space_before=2, space_after=6)

    p51 = doc.add_paragraph()
    p51.paragraph_format.space_before = Pt(2)
    p51.paragraph_format.space_after = Pt(3)
    r51_l = p51.add_run("5-1. 소요 자금(투자 자금) 계획")
    format_run(r51_l, size_pt=10.5, bold=True)
    r51_r = p51.add_run("                                                                                    (단위 : 천원)")
    format_run(r51_r, size_pt=9.0, bold=False, color_rgb=(71, 85, 105))

    t51 = doc.add_table(rows=8, cols=4)
    t51.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(t51, color="222222", sz="6")

    headers_51 = ["구  분", "항  목", "금  액", "비  고"]
    widths_51 = [Cm(3.2), Cm(4.2), Cm(3.0), Cm(6.1)]
    for col_i, h_text in enumerate(headers_51):
        c = t51.cell(0, col_i)
        c.width = widths_51[col_i]
        set_cell_bg(c, "E2E8F0")
        set_cell_margins(c, top=70, bottom=70, left=100, right=100)
        p = c.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        format_run(p.add_run(h_text), size_pt=9.5, bold=True)

    rows_51 = [
        ("임 대", "권리금", "0", "별도 매장 없음 (대학교 창업동아리실 활용)"),
        ("임 대", "보증금 (초기 대관 선납)", "1,000", "세종·대전 실내체육관 초기 대관 예약 선납금 (100만 원)"),
        ("시 설", "컴퓨터, 기기 (태블릿·서버)", "800", "현장 스탯 기록용 태블릿 2대 및 웹 도메인/서버 호스팅"),
        ("인테리어", "가구, 책상", "0", "무점포 웹서비스로 인테리어 비용 없음"),
        ("홍보마케팅", "SNS, 홈페이지 홍보", "700", "에브리타임·인스타그램 홍보 및 첫 오픈 이벤트 경품"),
        ("소모품", "조끼, 볼, 휘슬 등", "500", "팀 구분 번호 조끼 2세트, 시합용 농구공 4개, 호루라기·구급함"),
        ("인건비", "현장 매니저 수당", "2,000", "초기 시범 운영 기간 대학생 매니저 파트타임 수당 예비비"),
    ]

    for r_i, (gubun, hangmok, amt, bigo) in enumerate(rows_51, start=1):
        vals = [gubun, hangmok, amt, bigo]
        for c_i, val in enumerate(vals):
            cell = t51.cell(r_i, c_i)
            cell.width = widths_51[c_i]
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            set_cell_margins(cell, top=65, bottom=65, left=100, right=100)
            p = cell.paragraphs[0]
            if c_i in (0, 1):
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            elif c_i == 2:
                p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
            else:
                p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            format_run(p.add_run(val), size_pt=9.5, bold=False)

    # Add Total Row to t51
    tot_row = t51.add_row()
    for c_i, val in enumerate(["합   계", "", "5,000", "총 초기 필요 자금 500만 원"]):
        cell = tot_row.cells[c_i]
        cell.width = widths_51[c_i]
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        set_cell_bg(cell, "F8FAFC")
        set_cell_margins(cell, top=65, bottom=65, left=100, right=100)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.RIGHT if c_i == 2 else (WD_ALIGN_PARAGRAPH.LEFT if c_i == 3 else WD_ALIGN_PARAGRAPH.CENTER)
        format_run(p.add_run(val), size_pt=9.5, bold=True)

    t51.cell(1, 0).merge(t51.cell(2, 0))
    t51.cell(1, 0).paragraphs[0].text = "임   대"
    format_run(t51.cell(1, 0).paragraphs[0].runs[0], size_pt=9.5, bold=False)
    t51.cell(1, 0).paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER

    t51.cell(8, 0).merge(t51.cell(8, 1))
    t51.cell(8, 0).paragraphs[0].text = "합     계"
    format_run(t51.cell(8, 0).paragraphs[0].runs[0], size_pt=9.5, bold=True)
    t51.cell(8, 0).paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER

    add_p(doc, "*구분과 항목은 대학생 소규모 웹 창업(가비지타임) 실정에 맞게 작성함",
          size_pt=8.5, color_rgb=(100, 116, 139), space_before=2, space_after=10)

    # 5-2 Header
    p52 = doc.add_paragraph()
    p52.paragraph_format.space_before = Pt(6)
    p52.paragraph_format.space_after = Pt(3)
    r52_l = p52.add_run("5-2. 자금 조달 방법")
    format_run(r52_l, size_pt=10.5, bold=True)
    r52_r = p52.add_run("                                                                                                (단위 : 천원)")
    format_run(r52_r, size_pt=9.0, bold=False, color_rgb=(71, 85, 105))

    t52 = doc.add_table(rows=6, cols=4)
    t52.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(t52, color="222222", sz="6")

    for col_i, h_text in enumerate(headers_51):
        c = t52.cell(0, col_i)
        c.width = widths_51[col_i]
        set_cell_bg(c, "E2E8F0")
        set_cell_margins(c, top=70, bottom=70, left=100, right=100)
        p = c.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        format_run(p.add_run(h_text), size_pt=9.5, bold=True)

    rows_52 = [
        ("자기 자금", "창업팀원 공동 출자", "2,000", "대학생 창업팀원 자체 마련 자금 (200만 원)"),
        ("금융 차입", "대출 없음", "0", "대학생 창업으로 은행 대출 없이 안전하게 시작"),
        ("정부지원자금", "교내 창업동아리 지원금", "3,000", "대학교 창업지원단 / LINC 3.0 학생 창업 지원금 (300만 원)"),
        ("기     타", "해당 없음", "0", "-"),
        ("합     계", "", "5,000", "총 조달 자금 500만 원")
    ]

    for r_i, (gubun, hangmok, amt, bigo) in enumerate(rows_52, start=1):
        vals = [gubun, hangmok, amt, bigo]
        is_total = (r_i == len(rows_52))
        for c_i, val in enumerate(vals):
            cell = t52.cell(r_i, c_i)
            cell.width = widths_51[c_i]
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            if is_total:
                set_cell_bg(cell, "F8FAFC")
            set_cell_margins(cell, top=65, bottom=65, left=100, right=100)
            p = cell.paragraphs[0]
            if c_i in (0, 1):
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            elif c_i == 2:
                p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
            else:
                p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            format_run(p.add_run(val), size_pt=9.5, bold=is_total)

    t52.cell(5, 0).merge(t52.cell(5, 1))
    t52.cell(5, 0).paragraphs[0].text = "합     계"
    format_run(t52.cell(5, 0).paragraphs[0].runs[0], size_pt=9.5, bold=True)
    t52.cell(5, 0).paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER

    doc.add_page_break()

    # =========================================================================
    # [SECTION 5-3 & 6] 5-3. 추정손익계산서 & 6. 사업화 세부 추진 일정
    # =========================================================================
    p53 = doc.add_paragraph()
    p53.paragraph_format.space_before = Pt(2)
    p53.paragraph_format.space_after = Pt(4)
    r53_l = p53.add_run("5-3. 추정손익계산서")
    format_run(r53_l, size_pt=10.5, bold=True)
    r53_r = p53.add_run("                                                                                                (단위 : 천원)")
    format_run(r53_r, size_pt=9.0, bold=False, color_rgb=(71, 85, 105))

    t53 = doc.add_table(rows=10, cols=7)
    t53.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(t53, color="222222", sz="6")

    headers_53 = ["구      분", "2027년도 (1차)", "%", "2028년도 (2차)", "%", "2029년도 (3차)", "%"]
    widths_53 = [Cm(3.7), Cm(2.8), Cm(1.5), Cm(2.8), Cm(1.5), Cm(2.8), Cm(1.4)]

    for col_i, h_text in enumerate(headers_53):
        c = t53.cell(0, col_i)
        c.width = widths_53[col_i]
        set_cell_bg(c, "E2E8F0")
        set_cell_margins(c, top=70, bottom=70, left=70, right=70)
        p = c.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        format_run(p.add_run(h_text), size_pt=9.2, bold=True)

    # 대학생 소규모 창업에 맞춘 현실적인 3개년 추정 손익
    # 1차년도: 주 3경기(연 150경기 × 12만원 = 1,800만원 매출, 원가 1,350만원, 판관비 140만원, 순이익 310만원)
    # 2차년도: 주 6~7경기(연 330경기 + 소규모 대회 = 4,200만원 매출, 원가 2,850만원, 판관비 400만원, 순이익 950만원)
    # 3차년도: 충청권 대학가 정착(연 580경기 + 대회/멤버십 = 7,500만원 매출, 원가 4,800만원, 판관비 700만원, 순이익 1,900만원)
    rows_53 = [
        ("매    출    액", "18,000", "100.0%", "42,000", "100.0%", "75,000", "100.0%", True),
        ("매 출 원 가 (-)", "13,500", "75.0%", "28,500", "67.9%", "48,000", "64.0%", False),
        ("판 매 관 리 비 (-)", "1,400", "7.8%", "4,000", "9.5%", "7,000", "9.3%", False),
        ("영  업  이  익", "3,100", "17.2%", "9,500", "22.6%", "20,000", "26.7%", True),
        ("영업외손익 (+,-)", "0", "0.0%", "0", "0.0%", "0", "0.0%", False),
        ("경  상  이  익", "3,100", "17.2%", "9,500", "22.6%", "20,000", "26.7%", False),
        ("특 별 손 익 (+,-)", "0", "0.0%", "0", "0.0%", "0", "0.0%", False),
        ("법 인 세 등 (-)", "0", "0.0%", "0", "0.0%", "1,000", "1.3%", False),
        ("당 기 순 이 익", "3,100", "17.2%", "9,500", "22.6%", "19,000", "25.3%", True),
    ]

    for r_i, row_data in enumerate(rows_53, start=1):
        vals = row_data[:7]
        is_highlight = row_data[7]
        for c_i, val in enumerate(vals):
            cell = t53.cell(r_i, c_i)
            cell.width = widths_53[c_i]
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            if is_highlight:
                set_cell_bg(cell, "F1F5F9")
            set_cell_margins(cell, top=60, bottom=60, left=70, right=70)
            p = cell.paragraphs[0]
            if c_i == 0:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            else:
                p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
            format_run(p.add_run(val), size_pt=9.2, bold=is_highlight)

    add_p(doc, "*산출 근거: [1차년도] 세종·대전 주 3경기(연 150경기 × 12만원 = 1,800만원) / [2차년도] 주 6~7경기(연 330경기) 및 방학 대학생 토너먼트 개최(4,200만원) / [3차년도] 인근 대학가 확장 연 580경기 및 소액 멤버십 포함(7,500만원). 매출원가는 체육관 대관료(회당 6만원) + 매니저 알바비(회당 3만원) 기준.",
          size_pt=8.3, color_rgb=(71, 85, 105), space_before=3, space_after=12)

    # 6. 사업화 세부 추진 일정
    add_p(doc, "6. 사업화 세부 추진 일정", size_pt=10.5, bold=True, space_before=6, space_after=4)

    t6 = doc.add_table(rows=9, cols=10)
    t6.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(t6, color="222222", sz="6")

    w6 = [Cm(4.5), Cm(1.1), Cm(1.1), Cm(1.1), Cm(1.1), Cm(1.1), Cm(1.1), Cm(1.1), Cm(1.1), Cm(3.2)]

    t6.cell(0, 0).merge(t6.cell(1, 0))
    t6.cell(0, 1).merge(t6.cell(0, 4))
    t6.cell(0, 5).merge(t6.cell(0, 8))
    t6.cell(0, 9).merge(t6.cell(1, 9))

    header_cells_info = [
        (t6.cell(0, 0), "내      용"),
        (t6.cell(0, 1), "2027 년도 (1차년도)"),
        (t6.cell(0, 5), "2028 년도 (2차년도)"),
        (t6.cell(0, 9), "비  고"),
    ]
    for cell_obj, text_val in header_cells_info:
        set_cell_bg(cell_obj, "E2E8F0")
        cell_obj.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        p = cell_obj.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        format_run(p.add_run(text_val), size_pt=9.2, bold=True)

    quarters = ["1/4", "2/4", "3/4", "4/4", "1/4", "2/4", "3/4", "4/4"]
    for idx, q_txt in enumerate(quarters, start=1):
        c = t6.cell(1, idx)
        c.width = Cm(1.1)
        set_cell_bg(c, "F1F5F9")
        c.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        p = c.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        format_run(p.add_run(q_txt), size_pt=8.8, bold=True)

    schedule_rows = [
        ("1. 웹 프로토타입(MVP) 제작 및 친구 테스트", [1, 0, 0, 0, 0, 0, 0, 0], "현재 개발 및 배포 완료"),
        ("2. 학교 주변 실내체육관 대관 및 비품 준비", [1, 1, 0, 0, 0, 0, 0, 0], "조끼·공·태블릿 구비"),
        ("3. 에브리타임·농구 동아리 홍보 및 모집", [1, 1, 1, 1, 0, 0, 0, 0], "인스타 기록 인증 이벤트"),
        ("4. 세종·대전 주 2~3회 정기 매치 운영", [0, 1, 1, 1, 1, 1, 1, 1], "티어 점수 데이터 누적"),
        ("5. 대학생 매니저 알바 채용 및 매치 확대", [0, 0, 1, 1, 1, 1, 1, 1], "주 6~7경기로 확대"),
        ("6. 방학 시즌 대학생 아마추어 토너먼트 개최", [0, 0, 1, 0, 1, 0, 1, 0], "루키/아마추어 티어 대회"),
        ("7. 인근 지역(청주·천안 등) 대학가 확장", [0, 0, 0, 0, 0, 1, 1, 1], "타 대학 동아리 제휴"),
    ]

    for r_offset, (task_name, q_flags, note_txt) in enumerate(schedule_rows, start=2):
        c_task = t6.cell(r_offset, 0)
        c_task.width = w6[0]
        c_task.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        set_cell_margins(c_task, top=55, bottom=55, left=80, right=80)
        p_t = c_task.paragraphs[0]
        format_run(p_t.add_run(task_name), size_pt=9.0, bold=True)

        for q_i, flag in enumerate(q_flags, start=1):
            c_q = t6.cell(r_offset, q_i)
            c_q.width = Cm(1.1)
            c_q.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            p_q = c_q.paragraphs[0]
            p_q.alignment = WD_ALIGN_PARAGRAPH.CENTER
            if flag:
                set_cell_bg(c_q, "FED7AA")
                format_run(p_q.add_run("■"), size_pt=9.5, bold=True, color_rgb=(234, 88, 12))
            else:
                format_run(p_q.add_run(""), size_pt=9.0)

        c_note = t6.cell(r_offset, 9)
        c_note.width = w6[9]
        c_note.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        set_cell_margins(c_note, top=55, bottom=55, left=70, right=70)
        p_n = c_note.paragraphs[0]
        p_n.alignment = WD_ALIGN_PARAGRAPH.CENTER
        format_run(p_n.add_run(note_txt), size_pt=8.5, color_rgb=(51, 65, 85))

    out_docx_docs = os.path.join(DOCS_DIR, '가비지타임_사업계획서.docx')
    out_docx_root = r'c:\가비지\가비지타임_사업계획서.docx'
    doc.save(out_docx_docs)
    shutil.copyfile(out_docx_docs, out_docx_root)
    print("Updated DOCX in-place:", out_docx_docs)
    print("Updated root DOCX copy:", out_docx_root)


if __name__ == '__main__':
    build_docx()
