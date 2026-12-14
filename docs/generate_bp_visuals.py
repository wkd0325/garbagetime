# -*- coding: utf-8 -*-
import os
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch

plt.rcParams['font.family'] = 'Malgun Gothic'
plt.rcParams['axes.unicode_minus'] = False

OUT_DIR = r'c:\가비지\docs\images'
os.makedirs(OUT_DIR, exist_ok=True)


def make_lean_canvas():
    """1. 대학생 실습 수준에 맞춘 쉽고 직관적인 린 캔버스 (Lean Canvas)"""
    fig, ax = plt.subplots(figsize=(13.5, 7.8), dpi=220)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')
    fig.patch.set_facecolor('#FFFFFF')

    # Header bar
    header = FancyBboxPatch((1, 91), 98, 7.2, boxstyle="round,pad=0.3,rounding_size=1.0",
                            facecolor='#1E293B', edgecolor='#FF5500', linewidth=1.8)
    ax.add_patch(header)
    ax.text(3, 94.6, "가비지타임 (Garbage Time) — 린 캔버스 (Lean Canvas)",
            fontsize=13, fontweight='bold', color='#FFFFFF', va='center')
    ax.text(97, 94.6, "아마추어 농구 게스트 매칭 & 개인 기록 웹서비스",
            fontsize=9.5, fontweight='bold', color='#FF9E66', va='center', ha='right')

    def draw_box(x, y, w, h, num, title, bullets, accent='#334155', bg='#F8FAFC'):
        rect = FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.2,rounding_size=0.8",
                              facecolor=bg, edgecolor='#CBD5E1', linewidth=1.2)
        ax.add_patch(rect)
        top_bar = FancyBboxPatch((x, y + h - 4.2), w, 4.2, boxstyle="round,pad=0.1,rounding_size=0.6",
                                 facecolor=accent, edgecolor='none')
        ax.add_patch(top_bar)
        ax.text(x + 1.2, y + h - 2.1, f"{num}. {title}", fontsize=9.2, fontweight='bold', color='#FFFFFF', va='center')

        ty = y + h - 6.4
        for b in bullets:
            ax.text(x + 1.2, ty, b, fontsize=8.0, color='#1E293B', va='top', linespacing=1.35)
            n_lines = b.count('\n') + 1
            ty -= (n_lines * 3.2 + 1.8)

    # Top row
    draw_box(1, 29, 19.2, 60.5, "1", "문제 (Problem)", [
        "• 혼자서는 농구하기 어려움\n  - 농구는 최소 10명이 필요한데\n    주변에서 인원 모으기가 힘듦",
        "• 실력 차이가 너무 심함\n  - 오픈채팅으로 게스트를 구하면\n    고수·선출과 초보자가 섞여\n    한쪽만 일방적으로 이김",
        "• 내 경기 기록이 남지 않음\n  - 열심히 뛰어도 득점이나\n    리바운드 기록이 전혀 안 남음"
    ], accent='#334155')

    draw_box(20.7, 59.5, 19.2, 30.0, "4", "해결책 (Solution)", [
        "• 웹에서 간편한 1인 매치 신청\n  - 시간·장소 보고 바로 신청",
        "• 티어(실력) 기반 팀 자동 배정\n  - 양 팀 실력이 비슷하게 분배",
        "• 매니저의 태블릿 기록 입력\n  - 득점·리바운드·어시스트 기록"
    ], accent='#EA580C', bg='#FFF7ED')

    draw_box(20.7, 29, 19.2, 29.5, "8", "핵심지표 (Key Metrics)", [
        "• 주간 매치 개설 및 성사 횟수",
        "• 웹사이트 가입자 및 참여자 수",
        "• 한 번 온 사람의 재참가율",
        "• 양 팀 최종 점수 차이\n  (밸런스가 잘 맞는지 확인)"
    ], accent='#475569')

    draw_box(40.4, 29, 19.2, 60.5, "3", "고유 가치 제안 (UVP)", [
        "★ 핵심 컨셉:\n  \"혼자 와도 실력이 맞는\n   사람들과 재미있게 뛰고,\n   내 농구 기록까지 남기는 웹\"",
        "• 공정한 5단계 티어 시스템\n  - 루키 ~ 마스터까지 내 실력을\n    점수로 한눈에 확인",
        "• 져도 억울하지 않은 점수 계산\n  - 팀이 져도 내가 리바운드·수비를\n    열심히 하면 점수 하락 방어",
        "• 나만의 육각형 그래프 제공"
    ], accent='#FF5500', bg='#FFFBEB')

    draw_box(60.1, 59.5, 19.2, 30.0, "9", "경쟁우위 (Advantage)", [
        "• 이미 직접 만들어서 작동하는\n  유저용·매니저용 웹 프로토타입",
        "• 농구 기록(득점·리바운드·어시 등)\n  기반의 자체 점수 계산식",
        "• 별도 앱 설치 없이 링크만으로\n  스마트폰에서 바로 접속 가능"
    ], accent='#0D9488', bg='#F0FDFA')

    draw_box(60.1, 29, 19.2, 29.5, "5", "채널 (Channels)", [
        "• 대학교 에브리타임 홍보글",
        "• 교내 및 인근 대학 농구 동아리",
        "• 인스타그램에 '내 경기 기록\n  화면' 캡처 공유 이벤트",
        "• 지역 농구 카카오톡 오픈채팅방"
    ], accent='#475569')

    draw_box(79.8, 29, 19.2, 60.5, "2", "고객군 (Segments)", [
        "• [주요 타겟] 농구를 좋아하지만\n  고정 팀이 없는 20대 대학생\n  및 사회초년생",
        "• [초기 타겟] 세종·대전 지역\n  대학교 재학생 및 근처 실내\n  체육관 이용자",
        "• [현장 매니저] 농구 규칙을 잘\n  아는 대학생 파트타임 알바"
    ], accent='#334155')

    # Bottom row
    draw_box(1, 1.5, 48.5, 26.0, "7", "비용 구조 (Cost Structure)", [
        "• [경기당 변동비] 체육관 2시간 대관료(약 5~6만 원) + 대학생 매니저 알바비(경기당 3만 원)",
        "• [초기 준비비] 기록용 태블릿(중고), 팀 조끼·농구공·호루라기 구매, 에브리타임·SNS 홍보비",
        "• [서버 유지비] 무료/저가형 클라우드 웹 호스팅 활용으로 초기 서버비 최소화"
    ], accent='#475569', bg='#F8FAFC')

    draw_box(50.5, 1.5, 48.5, 26.0, "6", "수익원 (Revenue Streams)", [
        "• [기본 수익] 매치 참가비 (1인당 10,000원 × 12명 = 경기당 12만 원 → 대관료·알바비 제외 약 3만 원 순수익)",
        "• [부가 수익] 학기별/방학 시즌 대학생 아마추어 3vs3·5vs5 소규모 대회 개최 참가비",
        "• [장기 수익] 기록 분석을 더 자세히 볼 수 있는 월 소액 멤버십(월 2,900~3,900원) 및 동네 체육관 제휴"
    ], accent='#15803D', bg='#F0FDF4')

    plt.tight_layout()
    path = os.path.join(OUT_DIR, 'lean_canvas.png')
    plt.savefig(path, dpi=220, bbox_inches='tight')
    plt.close()
    print("Saved:", path)


def make_mvp_ui_mockup():
    """2. 직접 구현한 웹 프로토타입(MVP) 3단계 화면 설명도"""
    fig, ax = plt.subplots(figsize=(13.5, 6.4), dpi=220)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')
    fig.patch.set_facecolor('#FFFFFF')

    ax.text(50, 95.5, "가비지타임 (Garbage Time) — 직접 구현한 웹 프로토타입(MVP) 주요 화면",
            fontsize=13, fontweight='bold', color='#0F172A', ha='center', va='center')
    ax.text(50, 91.2, "스마트폰 웹(index.html)과 매니저 화면(admin.html)을 파이썬 서버(server.py)로 연결해 실제 작동 구현",
            fontsize=9, color='#475569', ha='center', va='center')

    # Screen 1: Mobile Match Lobby
    s1 = FancyBboxPatch((2, 6), 30, 81, boxstyle="round,pad=0.3,rounding_size=1.8",
                        facecolor='#18181B', edgecolor='#334155', linewidth=2)
    ax.add_patch(s1)
    ax.text(17, 83.5, "① 참가자 화면 : 매치 목록 & 신청", fontsize=9.5, fontweight='bold', color='#FF5500', ha='center')
    ax.text(17, 80.0, "시간·장소·모집인원 확인 후 바로 신청", fontsize=7.5, color='#94A3B8', ha='center')

    cards = [
        ("20:00", "오늘(금)", "[세종] 금요 나이트 풀코트 매치", "고려대 세종캠퍼스 체육관 (지도보기)", "10/12명 신청중", "10,000원", "#FF5500"),
        ("19:00", "내일(토)", "[대전] 유성 주말 밸런스 매치", "대전 유성구 국민체육센터", "8/12명 신청중", "10,000원", "#00FF66"),
        ("21:30", "내일(토)", "[세종] 주말 저녁 3vs3 반코트", "세종 보람동 실내체육관", "6/8명 신청중", "8,000원", "#38BDF8"),
    ]
    cy = 55
    for tm, dy, title, court, cap, fee, acc in cards:
        mc = FancyBboxPatch((3.8, cy), 26.4, 18, boxstyle="round,pad=0.2,rounding_size=1.0",
                            facecolor='#27272A', edgecolor='#3F3F46', linewidth=1)
        ax.add_patch(mc)
        tb = FancyBboxPatch((4.6, cy + 2), 6.8, 14, boxstyle="round,pad=0.1,rounding_size=0.8",
                            facecolor='#18181B', edgecolor=acc, linewidth=1.2)
        ax.add_patch(tb)
        ax.text(8.0, cy + 10.5, tm, fontsize=9.2, fontweight='bold', color='#FFFFFF', ha='center', va='center')
        ax.text(8.0, cy + 5.2, dy, fontsize=7.0, color=acc, ha='center', va='center', fontweight='bold')

        ax.text(12.4, cy + 13.8, title, fontsize=7.8, fontweight='bold', color='#FFFFFF', va='center')
        ax.text(12.4, cy + 9.2, court, fontsize=6.8, color='#A1A1AA', va='center')
        ax.text(12.4, cy + 4.2, f"{cap}  |  {fee}", fontsize=7.2, fontweight='bold', color=acc, va='center')
        cy -= 20.5

    # Screen 2: Manager StatPad
    s2 = FancyBboxPatch((35, 6), 30, 81, boxstyle="round,pad=0.3,rounding_size=1.8",
                        facecolor='#18181B', edgecolor='#38BDF8', linewidth=2)
    ax.add_patch(s2)
    ax.text(50, 83.5, "② 매니저 화면 : 팀 배정 & 기록 패드", fontsize=9.5, fontweight='bold', color='#38BDF8', ha='center')
    ax.text(50, 80.0, "실력순 자동 팀 나누기 & 터치식 점수 기록", fontsize=7.5, color='#94A3B8', ha='center')

    sb = FancyBboxPatch((36.8, 64), 26.4, 14, boxstyle="round,pad=0.2,rounding_size=1.0",
                        facecolor='#27272A', edgecolor='#475569', linewidth=1.2)
    ax.add_patch(sb)
    ax.text(42.5, 72.5, "HOME (A팀)", fontsize=7.5, fontweight='bold', color='#FF5500', ha='center')
    ax.text(42.5, 67.2, "54", fontsize=15, fontweight='bold', color='#FF5500', ha='center')
    ax.text(50.0, 70.5, "4쿼터 진행중", fontsize=7.2, fontweight='bold', color='#00FF66', ha='center')
    ax.text(57.5, 72.5, "AWAY (B팀)", fontsize=7.5, fontweight='bold', color='#38BDF8', ha='center')
    ax.text(57.5, 67.2, "52", fontsize=15, fontweight='bold', color='#38BDF8', ha='center')

    players = [
        ("#7 김가비 (가드)", "18득점 · 4리바 · 6어시 (활약도 34점)", "#FF5500"),
        ("#23 박타임 (포워드)", "14득점 · 8리바 · 2블록 (활약도 28점)", "#00FF66"),
        ("#11 이농구 (센터)", "10득점 · 11리바 · 파울 4개 (활약도 24.5점)", "#FACC15"),
    ]
    py = 48
    for pname, pstat, pcol in players:
        pb = FancyBboxPatch((36.8, py), 26.4, 10.5, boxstyle="round,pad=0.1,rounding_size=0.8",
                            facecolor='#27272A', edgecolor=pcol, linewidth=1)
        ax.add_patch(pb)
        ax.text(38.0, py + 7.2, pname, fontsize=7.8, fontweight='bold', color='#FFFFFF', va='center')
        ax.text(38.0, py + 3.0, pstat, fontsize=6.8, color='#D4D4D8', va='center')
        py -= 12.2

    btns = [("+2점", "#FF5500"), ("+3점", "#FF5500"), ("리바운드", "#00FF66"), ("어시스트", "#38BDF8"), ("스틸/블록", "#A78BFA"), ("턴오버/파울", "#EF4444")]
    for idx, (blab, bcol) in enumerate(btns):
        bx = 36.8 + (idx % 3) * 9.0
        by = 17.5 if idx < 3 else 10.0
        bb = FancyBboxPatch((bx, by), 8.2, 5.8, boxstyle="round,pad=0.1,rounding_size=0.6",
                            facecolor=bcol, edgecolor='none')
        ax.add_patch(bb)
        ax.text(bx + 4.1, by + 2.9, blab, fontsize=7.5, fontweight='bold', color='#FFFFFF', ha='center', va='center')

    # Screen 3: MyPage
    s3 = FancyBboxPatch((68, 6), 30, 81, boxstyle="round,pad=0.3,rounding_size=1.8",
                        facecolor='#18181B', edgecolor='#00FF66', linewidth=2)
    ax.add_patch(s3)
    ax.text(83, 83.5, "③ 마이페이지 : 내 티어 & 육각형 기록", fontsize=9.5, fontweight='bold', color='#00FF66', ha='center')
    ax.text(83, 80.0, "경기 종료 후 내 점수 변화·칭호 바로 확인", fontsize=7.5, color='#94A3B8', ha='center')

    tc = FancyBboxPatch((69.8, 60), 26.4, 18, boxstyle="round,pad=0.2,rounding_size=1.0",
                        facecolor='#27272A', edgecolor='#FF5500', linewidth=1.3)
    ax.add_patch(tc)
    ax.text(71.5, 74.2, "현재 등급 : 아마추어 (AMATEUR)", fontsize=8.0, fontweight='bold', color='#00FF66')
    ax.text(71.5, 68.2, "1,185 점", fontsize=14, fontweight='bold', color='#FFFFFF')
    ax.text(85.5, 68.5, "▲ +28점 상승!", fontsize=7.8, fontweight='bold', color='#FF5500')
    ax.text(71.5, 62.5, "획득 칭호: [코트 위의 지휘자] [득점 기계]", fontsize=7.0, color='#38BDF8', fontweight='bold')

    sgrid = FancyBboxPatch((69.8, 36), 26.4, 21.5, boxstyle="round,pad=0.2,rounding_size=1.0",
                           facecolor='#27272A', edgecolor='#3F3F46', linewidth=1)
    ax.add_patch(sgrid)
    ax.text(83, 54, "나의 평균 기록 요약", fontsize=8.0, fontweight='bold', color='#FFFFFF', ha='center')
    metrics = [("평균 득점", "14.2 점"), ("평균 리바운드", "6.5 개"), ("평균 어시스트", "4.8 개"), ("내 활약도(ABEi)", "26.5 점")]
    for idx, (mlab, mval) in enumerate(metrics):
        mx = 71.2 + (idx % 2) * 13.0
        my = 46.5 if idx < 2 else 39.0
        ax.text(mx, my + 2.8, mlab, fontsize=6.8, color='#A1A1AA')
        ax.text(mx, my - 0.5, mval, fontsize=8.8, fontweight='bold', color='#00FF66')

    mbox = FancyBboxPatch((69.8, 10), 26.4, 23.5, boxstyle="round,pad=0.2,rounding_size=1.0",
                          facecolor='#27272A', edgecolor='#3F3F46', linewidth=1)
    ax.add_patch(mbox)
    ax.text(83, 30.5, "최근 6경기 내 티어 점수 변화 그래프", fontsize=7.8, fontweight='bold', color='#FFFFFF', ha='center')
    pts_x = np.linspace(72, 94, 6)
    pts_y = [13.5, 15.5, 15.0, 18.5, 21.0, 25.5]
    ax.plot(pts_x, pts_y, color='#FF5500', linewidth=2.2)
    ax.scatter(pts_x, pts_y, color='#00FF66', s=25, zorder=5)
    for px, py_v, r_val in zip(pts_x, pts_y, ["1080", "1105", "1095", "1130", "1157", "1185"]):
        ax.text(px, py_v + 1.5, r_val, fontsize=6.5, color='#E4E4E7', ha='center', fontweight='bold')

    plt.tight_layout()
    path = os.path.join(OUT_DIR, 'mvp_ui_mockup.png')
    plt.savefig(path, dpi=220, bbox_inches='tight')
    plt.close()
    print("Saved:", path)


def make_abei_algorithm():
    """3. 개인 활약도(ABEi) 점수 계산 원리 & 오각형 능력치 차트"""
    fig = plt.figure(figsize=(13.0, 5.2), dpi=220)
    fig.patch.set_facecolor('#FFFFFF')

    ax1 = fig.add_subplot(1, 2, 1)
    w = np.linspace(0.5, 1.5, 100)
    win_delta = 25 * w
    loss_delta = -20 / w

    ax1.plot(w, win_delta, color='#16A34A', linewidth=2.5, label='이긴 팀 점수 변화 (+25 × 내 활약비율)')
    ax1.plot(w, loss_delta, color='#DC2626', linewidth=2.5, label='진 팀 점수 변화 (-20 ÷ 내 활약비율)')
    ax1.axhline(0, color='#CBD5E1', linewidth=1)
    ax1.axvline(1.0, color='#94A3B8', linewidth=1, linestyle=':')

    ax1.scatter([1.5], [37.5], color='#16A34A', s=55, zorder=5)
    ax1.annotate('이긴 팀에서 맹활약 시\n(+38점 크게 상승)', xy=(1.5, 37.5), xytext=(1.18, 38),
                 fontsize=8.5, fontweight='bold', color='#15803D',
                 arrowprops=dict(arrowstyle='->', color='#16A34A'))

    ax1.scatter([1.5], [-13.3], color='#DC2626', s=55, zorder=5)
    ax1.annotate('팀은 졌지만 내가 잘했을 때\n(-13점만 깎여서 점수 방어!)', xy=(1.5, -13.3), xytext=(1.08, -4),
                 fontsize=8.5, fontweight='bold', color='#B91C1C',
                 arrowprops=dict(arrowstyle='->', color='#DC2626'))

    ax1.set_title("① 경기 승패와 내 활약도에 따른 티어 점수 변화", fontsize=10.5, fontweight='bold', pad=12)
    ax1.set_xlabel("팀 평균 대비 내 활약 비율 (1.0 = 팀 평균만큼 활약)", fontsize=8.8)
    ax1.set_ylabel("경기 후 변하는 점수 (PT)", fontsize=8.8)
    ax1.set_ylim(-45, 48)
    ax1.grid(True, linestyle='--', alpha=0.4)
    ax1.legend(loc='upper left', fontsize=8.2, frameon=True)

    ax2 = fig.add_subplot(1, 2, 2, polar=True)
    categories = ['득점력', '패스(어시스트)', '리바운드', '수비(스틸·블록)', '안정성\n(실책·파울 관리)']
    N = len(categories)
    angles = np.linspace(0, 2 * np.pi, N, endpoint=False).tolist()
    angles += angles[:1]

    my_stat = [82, 75, 68, 78, 85, 82]
    avg_stat = [50, 50, 50, 50, 50, 50]

    ax2.set_theta_offset(np.pi / 2)
    ax2.set_theta_direction(-1)
    ax2.set_xticks(angles[:-1])
    ax2.set_xticklabels(categories, fontsize=8.8, fontweight='bold', color='#1E293B')
    ax2.set_rlabel_position(0)
    ax2.set_yticks([20, 40, 60, 80, 100])
    ax2.set_yticklabels(['20', '40', '60', '80', '100'], fontsize=7.5, color='#64748B')
    ax2.set_ylim(0, 100)

    ax2.plot(angles, my_stat, color='#FF5500', linewidth=2.3, label='내 플레이 스타일 그래프')
    ax2.fill(angles, my_stat, color='#FF5500', alpha=0.25)
    ax2.plot(angles, avg_stat, color='#64748B', linewidth=1.5, linestyle='--', label='일반 참가자 평균(50점)')
    ax2.fill(angles, avg_stat, color='#64748B', alpha=0.08)

    ax2.set_title("② 마이페이지에 표시되는 내 플레이 오각형 그래프", fontsize=10.5, fontweight='bold', pad=18)
    ax2.legend(loc='upper right', bbox_to_anchor=(1.22, 1.12), fontsize=8.0)

    plt.tight_layout()
    path = os.path.join(OUT_DIR, 'abei_algorithm.png')
    plt.savefig(path, dpi=220, bbox_inches='tight')
    plt.close()
    print("Saved:", path)


if __name__ == '__main__':
    make_lean_canvas()
    make_mvp_ui_mockup()
    make_abei_algorithm()
    print("STUDENT-LEVEL VISUALS UPDATED.")
