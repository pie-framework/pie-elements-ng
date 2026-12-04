import type { MessageCatalog } from '@pie-element/shared-i18n';

export default {
  mathResponseQuestion: '수학 응답 문항',
  mathEquationResponseQuestion: '수학 방정식 응답 문항',
  keypadInstructions: '이 입력란은 화상 키패드와 키보드 입력을 모두 지원합니다. 키보드로 LaTeX 마크업을 입력할 수 있는 화상 수학 키패드에 접근하고 조작할 수 있습니다. 입력란의 맨 아래에서 아래쪽 화살표 키를 눌러 키패드로 이동하고, Tab 키를 눌러 버튼 사이를 이동해 주세요. Esc 키를 눌러 키패드를 닫고 입력란으로 돌아가 주세요.',
  primaryCorrectWithAlternates: '참고: 위에 표시된 답은 출제자가 이 문항에 지정한 기본 정답이지만, 다른 답도 정답으로 인정될 수 있습니다.',
  showNote: '참고 표시',
  hideNote: '참고 숨기기',
  noteLabel: '참고:',
  correctFeedback: '정답',
  incorrectFeedback: '오답',
  partialFeedback: '거의 맞음',
  unansweredFeedback: '응답을 입력하지 않았습니다',
} satisfies MessageCatalog;
