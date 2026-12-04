import type { MessageCatalog } from '@pie-element/shared-i18n';

export default {
  mathResponseQuestion: 'Pregunta de respuesta matemática',
  mathEquationResponseQuestion: 'Pregunta de respuesta con ecuación matemática',
  keypadInstructions: 'Este campo admite la entrada con el teclado en pantalla y con el teclado físico. Usa el teclado físico para acceder al teclado matemático en pantalla e interactuar con él; este acepta notación LaTeX. Usa la tecla de flecha hacia abajo para entrar en el teclado en pantalla desde la parte inferior del campo y la tecla Tab para recorrer sus botones. Usa la tecla Escape para cerrar el teclado en pantalla y volver al campo de entrada.',
  primaryCorrectWithAlternates: 'Nota: La respuesta que se muestra arriba es la respuesta correcta principal especificada por el autor para esta pregunta, pero también se pueden reconocer otras respuestas como correctas.',
  showNote: 'Mostrar Nota',
  hideNote: 'Ocultar Nota',
  noteLabel: 'Nota:',
  correctFeedback: 'Correcto',
  incorrectFeedback: 'Incorrecto',
  partialFeedback: 'Casi',
  unansweredFeedback: 'No has introducido ninguna respuesta',
} satisfies MessageCatalog;
