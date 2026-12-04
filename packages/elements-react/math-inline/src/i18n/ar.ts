import type { MessageCatalog } from '@pie-element/shared-i18n';

export default {
  mathResponseQuestion: 'سؤال الإجابة الرياضية',
  mathEquationResponseQuestion: 'سؤال الإجابة بمعادلة رياضية',
  keypadInstructions: 'يدعم هذا الحقل الإدخال من لوحة المفاتيح على الشاشة ومن لوحة المفاتيح الفعلية. استخدم لوحة المفاتيح الفعلية للوصول إلى لوحة الرياضيات على الشاشة والتفاعل معها، وهي تقبل ترميز LaTeX. استخدم مفتاح السهم لأسفل للانتقال من أسفل الحقل إلى لوحة الرياضيات، ومفتاح Tab للتنقل بين أزرارها. استخدم مفتاح Escape لإغلاق لوحة الرياضيات والعودة إلى حقل الإدخال.',
  primaryCorrectWithAlternates: 'ملاحظة: الإجابة المعروضة أعلاه هي الإجابة الصحيحة الأساسية التي حدّدها المؤلف لهذا السؤال، ولكن قد تُعدّ إجابات أخرى صحيحة أيضًا.',
  showNote: 'عرض الملاحظة',
  hideNote: 'إخفاء الملاحظة',
  noteLabel: 'ملاحظة:',
  correctFeedback: 'صحيح',
  incorrectFeedback: 'غير صحيح',
  partialFeedback: 'قريب من الصواب',
  unansweredFeedback: 'لم تُدخل أي إجابة',
} satisfies MessageCatalog;
