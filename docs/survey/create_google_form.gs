/**
 * ============================================================================
 * [아마추어 스포츠 개인 기록·평가 서비스 수요 조사] 구글 폼 자동 생성 스크립트
 * ============================================================================
 * [사용 방법 - 1분 완성]
 * 1. 크롬에서 본인의 구글 계정으로 로그인한 뒤 https://script.google.com 에 접속합니다.
 * 2. 좌측 상단 [+ 새 프로젝트]를 클릭합니다.
 * 3. 기존에 적혀있는 코드를 모두 지우고, 이 파일의 코드를 전체 복사하여 붙여넣습니다.
 * 4. 상단 저장 아이콘(💾, Ctrl+S)을 누르고 [실행] 버튼을 클릭합니다.
 *    (처음 실행 시 '권한 검토'가 뜨면: 본인 계정 선택 -> 고급 -> '프로젝트(안전하지 않음)로 이동' -> 허용 클릭)
 * 5. 하단 [실행 로그] 창에 출력되는
 *    - ✏️ [수정용 관리자 링크] (문항 자유 수정/추가 가능)
 *    - 🔗 [배포용 설문 참여 링크] (단톡방/에브리타임 공유용)
 *    두 가지를 바로 복사해서 사용하시면 됩니다! (내 구글 드라이브에도 자동 저장됩니다)
 * ============================================================================
 */

function createAmateurSportsSurveyForm() {
  // 1. 설문지 제목 및 첫 화면 안내문 (8주차 슬라이드 Ⅵ장 '윤리와 동의 6요소' 완벽 반영)
  var formTitle = '아마추어 스포츠 개인 기록·평가 서비스 수요 조사';
  var formDescription =
    '안녕하세요. 고려대학교 세종캠퍼스 「생성형 AI를 활용한 데이터 분석」 수업의 팀 과제로 아마추어 운동인을 위한 개인 기록 및 객관적 실력 평가 서비스 수요를 조사하고 있습니다.\n\n' +
    '• 소요 시간 : 약 2분 내외 (총 13문항)\n' +
    '• 익명 보장 : 이름, 연락처 등 개인을 식별할 수 있는 정보는 일절 묻지 않습니다.\n' +
    '• 참여 철회 : 응답 도중 언제든 원하실 때 그만두실 수 있습니다.\n' +
    '• 사용 범위 : 수집된 결과는 수업 발표 및 통계 분석에만 사용되며, 개별 응답은 외부에 공개하지 않습니다.\n' +
    '• 문의처 : 팀 대표 이메일 (본인학교메일@korea.ac.kr 로 수정해 주세요)';

  var form = FormApp.create(formTitle);
  form.setDescription(formDescription);
  form.setCollectEmail(false); // 익명 보장 (이메일 수집 끔)
  form.setConfirmationMessage('소중한 시간을 내어 응답해 주셔서 진심으로 감사합니다!');

  // --------------------------------------------------------------------------
  // [Ⅰ. 구체적인 운동 행동 (깔때기 순서 1~4번)]
  // --------------------------------------------------------------------------

  // Q1. 평소 즐겨 하는 운동 종목 (복수 선택 + 기타)
  var q1 = form.addCheckboxItem();
  q1.setTitle('1. 평소 즐겨 하는 운동 종목은 무엇인가요? (복수 선택 가능)')
    .setChoices([
      q1.createChoice('농구'),
      q1.createChoice('축구/풋살'),
      q1.createChoice('야구'),
      q1.createChoice('배드민턴/테니스'),
      q1.createChoice('러닝(달리기)'),
      q1.createChoice('헬스/크로스핏'),
      q1.createChoice('즐겨 하는 운동 없음')
    ])
    .showOtherOption(true)
    .setRequired(true);

  // Q2. 운동 빈도 (단일 선택 - 겹치지 않는 구간)
  var q2 = form.addMultipleChoiceItem();
  q2.setTitle('2. (가장 자주 하는 운동 기준) 최근 한 달 동안 얼마나 자주 운동하셨나요?')
    .setChoices([
      q2.createChoice('주 3회 이상'),
      q2.createChoice('주 1~2회'),
      q2.createChoice('월 2~3회'),
      q2.createChoice('월 1회 이하 (거의 하지 않음 포함)')
    ])
    .setRequired(true);

  // Q3. 운동 형태 (복수 선택)
  var q3 = form.addCheckboxItem();
  q3.setTitle('3. 주로 어떤 형태로 운동하시나요? (복수 선택 가능)')
    .setChoices([
      q3.createChoice('혼자 운동함'),
      q3.createChoice('친구·지인과 소규모로 함께함'),
      q3.createChoice('동호회·교내 동아리·소셜 매칭(게스트) 모임 참여'),
      q3.createChoice('아마추어 리그·대회 참가')
    ])
    .setRequired(true);

  // Q4. 현재 운동 기록 방식 (단일 선택)
  var q4 = form.addMultipleChoiceItem();
  q4.setTitle('4. 현재 본인의 운동 기록(득점, 거리, 횟수, 승패 등)을 어떻게 남기고 있나요?')
    .setChoices([
      q4.createChoice('운동 전용 앱·스마트워치로 기록함'),
      q4.createChoice('메모장·엑셀·SNS 등에 직접 적어 기록함'),
      q4.createChoice('소속 팀·동호회·리그에서 대신 기록해 줌'),
      q4.createChoice('따로 기록하지 않음')
    ])
    .setRequired(true);

  // --------------------------------------------------------------------------
  // [Ⅱ. 생각과 서비스 수요 (5점 척도 묶음 5~8번 : 왼쪽 부정(1) -> 오른쪽 긍정(5) 통일)]
  // --------------------------------------------------------------------------

  var scaleLabels = [
    '① 전혀 그렇지 않다 (전혀 사용하지 않겠다)',
    '② 그렇지 않다 (사용하지 않을 것 같다)',
    '③ 보통이다',
    '④ 그렇다 (사용해 볼 것 같다)',
    '⑤ 매우 그렇다 (꼭 사용하겠다)'
  ];

  // Q5. 객관적 실력 파악 니즈
  var q5 = form.addMultipleChoiceItem();
  q5.setTitle('5. 운동을 하면서 "내 실력이 객관적으로 어느 정도 수준인지" 알고 싶었던 적이 있나요?')
    .setChoices([
      q5.createChoice('① 전혀 그렇지 않다'),
      q5.createChoice('② 그렇지 않다'),
      q5.createChoice('③ 보통이다'),
      q5.createChoice('④ 그렇다'),
      q5.createChoice('⑤ 매우 그렇다')
    ])
    .setRequired(true);

  // Q6. 가설 1 검증 문항 (객관적 실력 평가·티어 시스템 수요)
  var q6 = form.addMultipleChoiceItem();
  q6.setTitle('6. 좋아하는 운동 종목에 내 실력을 객관적으로 평가해 주는 시스템(점수·티어 등급 등)이 있다면 사용하시겠어요?')
    .setChoices([
      q6.createChoice('① 전혀 사용하지 않겠다'),
      q6.createChoice('② 사용하지 않을 것 같다'),
      q6.createChoice('③ 보통이다'),
      q6.createChoice('④ 사용해 볼 것 같다'),
      q6.createChoice('⑤ 꼭 사용하겠다')
    ])
    .setRequired(true);

  // Q7. 가설 2 검증 문항 (개인 스탯 저장 및 성장 그래프 서비스 수요)
  var q7 = form.addMultipleChoiceItem();
  q7.setTitle('7. 내 경기/운동 기록을 자동으로 저장해 주고 성장 그래프로 보여주는 서비스가 있다면 사용하시겠어요?')
    .setChoices([
      q7.createChoice('① 전혀 사용하지 않겠다'),
      q7.createChoice('② 사용하지 않을 것 같다'),
      q7.createChoice('③ 보통이다'),
      q7.createChoice('④ 사용해 볼 것 같다'),
      q7.createChoice('⑤ 꼭 사용하겠다')
    ])
    .setRequired(true);

  // Q8. 주의 문항 (Attention Check - 8주차 Ⅵ장 & 9주차 데이터 정리 로그용 필수 문항)
  var q8 = form.addMultipleChoiceItem();
  q8.setTitle('8. [응답 확인 문항] 설문을 읽고 답하시는지 확인하는 문항입니다. 이 문항에서는 "④ 그렇다"를 선택해 주세요.')
    .setChoices([
      q8.createChoice('① 전혀 그렇지 않다'),
      q8.createChoice('② 그렇지 않다'),
      q8.createChoice('③ 보통이다'),
      q8.createChoice('④ 그렇다'),
      q8.createChoice('⑤ 매우 그렇다')
    ])
    .setRequired(true);

  // --------------------------------------------------------------------------
  // [Ⅲ. 필요 기능 · 우려 요인 · 자유 의견 (9~11번)]
  // --------------------------------------------------------------------------

  // Q9. 가장 필요한 기능 (복수 선택 - 최대 2개 안내)
  var q9 = form.addCheckboxItem();
  q9.setTitle('9. 이러한 스포츠 기록·평가 서비스에서 가장 필요하다고 생각하는 기능은 무엇인가요? (최대 2개 선택)')
    .setChoices([
      q9.createChoice('기간별 내 실력·기록 성장 그래프'),
      q9.createChoice('다른 사용자와의 실력 비교 및 랭킹(티어)'),
      q9.createChoice('내 플레이 강점·약점 분석 리포트 (예: 오각형 차트)'),
      q9.createChoice('팀/동호회 단위 기록 및 승률 관리'),
      q9.createChoice('내 실력(티어)에 맞는 팀·상대 매칭')
    ])
    .showOtherOption(true)
    .setRequired(true);

  // Q10. 가장 걱정되는 점 (단일 선택)
  var q10 = form.addMultipleChoiceItem();
  q10.setTitle('10. 이러한 서비스를 사용할 때 가장 걱정되거나 망설여지는 점은 무엇인가요?')
    .setChoices([
      q10.createChoice('매번 운동 기록을 입력하기가 번거로울 것 같음'),
      q10.createChoice('실력 평가나 점수가 정확하지 않을 것 같음'),
      q10.createChoice('내 기록이나 낮은 등급이 남들에게 공개되는 것이 부담스러움'),
      q10.createChoice('유료 결제 비용이 부담될 것 같음'),
      q10.createChoice('특별히 걱정되는 점 없음')
    ])
    .setRequired(true);

  // Q11. 개방형 문항 1개 (선택 응답 - 9주차 'AI 코드북 분류 및 사람과의 일치율' 필수 과제용)
  var q11 = form.addParagraphTextItem();
  q11.setTitle('11. (선택) 평소 운동 기록을 남기거나 실력을 확인할 때 아쉬웠던 점, 또는 이런 서비스에 바라는 점이 있다면 한 줄로 자유롭게 적어 주세요.')
    .setRequired(false); // 8주차 기준: 개방형은 필수 해제

  // --------------------------------------------------------------------------
  // [Ⅳ. 응답자 구성 및 배포 경로 확인 (깔때기 맨 뒤 12~13번)]
  // --------------------------------------------------------------------------

  // Q12. 연령대 (이중 질문 함정을 피해 단일 문항으로 분리)
  var q12 = form.addMultipleChoiceItem();
  q12.setTitle('12. 귀하의 연령대는 어떻게 되시나요?')
    .setChoices([
      q12.createChoice('10대'),
      q12.createChoice('20대'),
      q12.createChoice('30대'),
      q12.createChoice('40대 이상')
    ])
    .setRequired(true);

  // Q13. 설문 유입 경로 (8주차 Ⅴ장 & 9주차 경로별 응답 수 확인 필수 문항)
  var q13 = form.addMultipleChoiceItem();
  q13.setTitle('13. 이 설문을 어디에서 보고 참여하셨나요?')
    .setChoices([
      q13.createChoice('카카오톡 단톡방 / 오픈채팅방'),
      q13.createChoice('대학교 커뮤니티 (에브리타임 등)'),
      q13.createChoice('SNS (인스타그램 등)'),
      q13.createChoice('친구·지인 직접 전달'),
      q13.createChoice('기타')
    ])
    .setRequired(true);

  Logger.log('====================================================');
  Logger.log('✅ 구글 폼 생성이 완료되었습니다!');
  Logger.log('✏️ [내가 문항을 수정/추가할 수 있는 관리자 링크] : ' + form.getEditUrl());
  Logger.log('🔗 [사람들에게 보낼 설문 배포용 링크] : ' + form.getPublishedUrl());
  Logger.log('====================================================');
}
