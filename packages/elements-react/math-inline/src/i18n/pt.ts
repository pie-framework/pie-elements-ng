import type { MessageCatalog } from '@pie-element/shared-i18n';

export default {
  mathResponseQuestion: 'Pergunta de resposta matemática',
  mathEquationResponseQuestion: 'Pergunta de resposta com equação matemática',
  keypadInstructions: 'Este campo aceita entrada pelo teclado na tela e pelo teclado físico. Use o teclado físico para acessar o teclado matemático na tela e interagir com ele; ele aceita marcação LaTeX. Use a tecla de seta para baixo para entrar no teclado na tela a partir da parte inferior do campo e a tecla Tab para navegar pelos botões. Use a tecla Esc para fechar o teclado na tela e voltar ao campo de entrada.',
  primaryCorrectWithAlternates: 'Observação: a resposta mostrada acima é a resposta correta principal especificada pelo autor para esta pergunta, mas outras respostas também podem ser reconhecidas como corretas.',
  showNote: 'Mostrar observação',
  hideNote: 'Ocultar observação',
  noteLabel: 'Observação:',
  correctFeedback: 'Correto',
  incorrectFeedback: 'Incorreto',
  partialFeedback: 'Quase',
  unansweredFeedback: 'Você não inseriu uma resposta',
} satisfies MessageCatalog;
