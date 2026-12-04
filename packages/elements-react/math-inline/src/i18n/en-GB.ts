import type { MessageCatalog } from '@pie-element/shared-i18n';

export default {
  mathResponseQuestion: 'Maths Response Question',
  mathEquationResponseQuestion: 'Maths Equation Response Question',
  keypadInstructions: 'This field supports both keypad and keyboard input. Use the keyboard to access and interact with the on-screen maths keypad, which accepts LaTeX markup. Use the down arrow key to move into the keypad from the bottom of the field, and the tab key to move between its buttons. Use the escape key to close the keypad and return to the input field.',
  primaryCorrectWithAlternates: 'Note: The answer shown above is the primary correct answer specified by the author for this item, but other answers may also be recognised as correct.',
  showNote: 'Show Note',
  hideNote: 'Hide Note',
  noteLabel: 'Note:',
  correctFeedback: 'Correct',
  incorrectFeedback: 'Incorrect',
  partialFeedback: 'Nearly',
  unansweredFeedback: 'You have not entered a response',
} satisfies MessageCatalog;
