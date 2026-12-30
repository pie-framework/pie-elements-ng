// @ts-nocheck

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { debounce } from '@pie-element/shared-lodash';
import { elementLanguageAttributes, subscribeInterfaceLocale } from '@pie-element/shared-i18n';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import { styled } from '@mui/material/styles';
import StarterKit from '@tiptap/starter-kit';
import { TextStyleKit } from '@tiptap/extension-text-style';
import { CharacterCount } from '@tiptap/extension-character-count';
import SuperScript from '@tiptap/extension-superscript';
import SubScript from '@tiptap/extension-subscript';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import { ExternalPaste } from '../external-paste.js';
import { normalizeInitialMarkup } from '../utils/helper.js';
import { setPendingSaveFlush } from '../pending-save.js';

import ExtendedTable from '../extensions/extended-table.js';
import { ExtendedTableCell, ExtendedTableHeader } from '../extensions/extended-table-cell.js';
import { DivNode } from '../extensions/div-node.js';
import { InactiveCaret } from '../extensions/inactive-caret.js';
import { EnsureEmptyRootIsDiv } from '../extensions/ensure-empty-root-div.js';
import { EnsureListItemContentIsDiv } from '../extensions/ensure-list-item-content-is-div.js';
import { TableRow } from '@tiptap/extension-table-row';
import {
  DragInTheBlankNode,
  ExplicitConstructedResponseNode,
  InlineDropdownNode,
  MathTemplatedNode,
  ResponseAreaExtension,
} from '../extensions/responseArea.js';
import { MathNode } from '../extensions/math.js';
import { ImageUploadNode, uploadPastedImage } from '../extensions/image.js';
import { Media } from '../extensions/media.js';
import { CSSMark } from '../extensions/css.js';
import { ExtendedListItem } from '../extensions/extended-list-item.js';
import { HeadingParagraph } from '../extensions/heading-paragraph.js';
import { BlockDirection, ContentLanguage } from '../extensions/text-direction.js';

import EditorContainer from './TiptapContainer.js';
import { valueToSize } from '../utils/size.js';
import { buildExtensions, PLUGINS_MAP } from '../extensions/index.js';
import { contentLanguageChoices } from '../utils/content-languages.js';

const defaultToolbarOpts = {
  position: 'bottom',
  alignment: 'left',
  alwaysVisible: false,
  showDone: true,
  doneOn: 'blur',
};

const defaultResponseAreaProps = {
  options: {},
  respAreaToolbar: () => {},
  onHandleAreaChange: () => {},
};

const DEFAULT_ACTIVE_PLUGINS = [
  'bold',
  'italic',
  'underline',
  'strikethrough',
  'code',
  'bulleted-list',
  'numbered-list',
  'image',
  'math',
  'languageCharacters',
  'text-align',
  'table',
  'video',
  'audio',
  'responseArea',
  'superscript',
  'subscript',
  'css',
  'h3',
  'undo',
  'redo',
];

// The formatting that content pasted from outside the editor keeps, by the toolbar plugin that
// offers it, so a paste adds nothing the toolbar leaves out.
const PASTED_FORMATTING_BY_PLUGIN = {
  bold: 'bold',
  italic: 'italic',
  underline: 'underline',
  strikethrough: 'strike',
  superscript: 'superscript',
  subscript: 'subscript',
  'bulleted-list': 'bulletList',
  'numbered-list': 'orderedList',
  table: 'table',
  image: 'image',
};

// Attributes PIE puts on the editor's contenteditable element.
//
// ProseMirror rebuilds the element's attribute set from editorProps.attributes on every view
// update and removes anything no longer listed, and Tiptap merges its own role="textbox" only in
// createView - not into editor.options, which is what setOptions re-pushes. So every attribute we
// want to survive has to be listed here. See PIE-1015.
const editorAttributes = (spellCheckEnabled, ariaLabel, ariaLabelledBy, language) => ({
  // Tiptap's own attribute, re-declared so it survives setOptions. setEditable alone re-pushes
  // editorProps on every mount, which is what removed it in 2.1.17.
  role: 'textbox',
  // PIE-owned hook for external consumers - see PIE-1016. Query [data-pie-editor], or
  // [data-pie-editor][contenteditable="true"] to skip read-only renders.
  'data-pie-editor': 'true',
  // MathJax's default ignore class. A typeset pass over an ancestor would otherwise typeset the
  // editor's text, and ProseMirror reads MathJax's output back into the document.
  class: 'mathjax_ignore',
  // Without these the browser spellchecks the editor regardless of the spellCheck prop.
  spellcheck: spellCheckEnabled ? 'true' : 'false',
  autocorrect: spellCheckEnabled ? 'on' : 'off',
  autocapitalize: spellCheckEnabled ? 'on' : 'off',
  // The text box's accessible name, from the caller - see PIE-1154. Left out when unset, since
  // ProseMirror writes an undefined value as the string "undefined".
  ...(ariaLabel && { 'aria-label': ariaLabel }),
  ...(ariaLabelledBy && { 'aria-labelledby': ariaLabelledBy }),
  // The content language's `lang` and `dir`, which a block the editor has not stamped inherits.
  ...elementLanguageAttributes(language),
});

// The attributes editorAttributes sets only when given a value, which a merge would otherwise keep
// after the caller drops them.
const OPTIONAL_EDITOR_ATTRIBUTES = ['aria-label', 'aria-labelledby', 'lang', 'dir'];

// How many of its own recent saves the editor recognises when the caller passes them back.
const SENT_MARKUPS_KEPT = 5;

// An image upload, a toolbar or a response area the user is still working in. Neither a blur nor an
// idle save commits the content while one is open.
const isEditingElsewhere = (editor) =>
  editor._insertingImage ||
  editor._toolbarOpened ||
  editor.isActive('inline_dropdown') ||
  editor.isActive('explicit_constructed_response');

export const EditableHtml = (props) => {
  const { showParagraphs, separateParagraphs } = props.pluginProps || {};
  const [pendingImages, setPendingImages] = useState([]);
  const [scheduled, setScheduled] = useState(false);
  const { toolbarOpts } = props;

  const removePendingImage = useCallback(
    (imagePos) => {
      setPendingImages((prev) => {
        const next = prev.filter((img) => img.pos !== imagePos);
        if (next.length === 0) {
          setScheduled(false);
        }
        return next;
      });
    },
    [setPendingImages],
  );

  const toolbarOptsToUse = {
    ...defaultToolbarOpts,
    ...toolbarOpts,
  };

  // The markups this editor sent through onChange most recently. A markup prop equal to one of
  // them is the caller passing a save back, possibly after the user typed on, so it must not
  // replace the content. A few are kept because a caller can re-render an older save late.
  const sentMarkupsRef = useRef([]);

  const emitChange = (html) => {
    sentMarkupsRef.current = [...sentMarkupsRef.current.slice(1 - SENT_MARKUPS_KEPT), html];
    props.onChange?.(html);
  };

  // useEditor's callbacks and the idle save read the latest one through this.
  const emitChangeRef = useRef(emitChange);

  emitChangeRef.current = emitChange;

  const commitEditorContent = useCallback(
    (editor) => {
      const html = editor.getHTML();

      if (props.markup !== html) {
        emitChangeRef.current(html);
      }

      if (toolbarOptsToUse.doneOn === 'blur') {
        props.onDone?.(html);
      }
    },
    [props.markup, props.onChange, props.onDone, toolbarOptsToUse.doneOn],
  );

  // useEditor keeps the callbacks it was created with, so the idle save reads the latest commit.
  const commitEditorContentRef = useRef(commitEditorContent);

  commitEditorContentRef.current = commitEditorContent;

  // This editor's blur saves nothing while a response area is open, so text typed before the area
  // was opened is saved here once it closes. The wait lets the area save its answer first. With focus
  // back in this editor or another area open, a later blur or close saves instead.
  const commitAfterAreaCloses = useCallback((editor, closedIndex) => {
    setTimeout(() => {
      if (editor.isDestroyed || editor.view.hasFocus()) {
        return;
      }

      const openNode = editor.state.selection.node;
      const closedAreaStillSelected =
        openNode?.type.name === 'explicit_constructed_response' && openNode.attrs.index === closedIndex;

      if (closedAreaStillSelected || !isEditingElsewhere(editor)) {
        commitEditorContentRef.current(editor);
      }
    }, 0);
  }, []);

  // When the caller passes idleSaveDelay, commits the content once the user stops typing for that
  // many ms, so it isn't saved only on blur. Without it the editor saves on blur only.
  const { idleSaveDelay } = props;
  // Set while a pending idle save is flushed because the editor or the component is going away.
  const tearingDownRef = useRef(false);
  const idleSave = useMemo(
    () =>
      idleSaveDelay > 0
        ? debounce((editor) => {
            if (editor.isDestroyed) {
              return;
            }

            // Mid-composition (IME, dictation) the text isn't final, and an open toolbar commits on
            // its own close, so try again after another delay. A teardown can't wait. See PIE-473.
            if (!tearingDownRef.current && (editor.view.composing || isEditingElsewhere(editor))) {
              idleSaveRef.current?.(editor);
              return;
            }

            commitEditorContentRef.current(editor);
          }, idleSaveDelay)
        : null,
    [idleSaveDelay],
  );

  const idleSaveRef = useRef(idleSave);

  idleSaveRef.current = idleSave;

  // Sends a pending idle save now rather than dropping it, so text typed inside the delay survives
  // a teardown that comes before a blur. See PIE-1058.
  const flushIdleSave = useCallback((save) => {
    tearingDownRef.current = true;

    try {
      save?.flush();
    } finally {
      tearingDownRef.current = false;
    }
  }, []);

  useEffect(() => () => flushIdleSave(idleSave), [idleSave, flushIdleSave]);

  // What a host's flushPendingEditorSaves calls on this editor's node: the save goes out now, while
  // the editor stays mounted, so a player committing the session doesn't miss the last few words.
  const flushPendingSave = useCallback(() => flushIdleSave(idleSaveRef.current), [flushIdleSave]);

  const responseAreaPropsToUse = useMemo(
    () => ({
      ...defaultResponseAreaProps,
      ...props.responseAreaProps,
      onInlineDropdownToolbarClose: commitEditorContent,
      onExplicitConstructedResponseClose: commitAfterAreaCloses,
    }),
    [props.responseAreaProps, commitEditorContent, commitAfterAreaCloses],
  );

  const activePluginsToUse = useMemo(() => {
    let { customPlugins, ...otherPluginProps } = props.pluginProps || {};

    customPlugins = customPlugins || [];

    // The direction buttons are opt-in, and a right-to-left field shows them unless its `pluginProps` disable them.
    const directionButtons =
      otherPluginProps.textDirection?.disabled === false || elementLanguageAttributes(props.language)?.dir === 'rtl';
    const requested = props.activePlugins || DEFAULT_ACTIVE_PLUGINS;
    const filteredActivePlugins = [...requested, ...(directionButtons ? ['text-direction'] : [])].filter((pluginName) => {
      const nameToUse = PLUGINS_MAP[pluginName] || pluginName;
      const pluginInfo = otherPluginProps[nameToUse] || {};

      return !pluginInfo || !pluginInfo.disabled;
    });

    return buildExtensions(filteredActivePlugins, customPlugins, {
      math: {},
      textAlign: props.textAlign,
      html: {},
      extraCSSRules: props.extraCSSRules || {},
      image: {
        ...props.imageSupport,
      },
      toolbar: {},
      table: {},
      responseArea: {
        type: responseAreaPropsToUse.type,
      },
      languageCharacters: props.languageCharactersProps,
      keyPadCharacterRef: {},
      setKeypadInteraction: {},
      media: {},
    });
  }, [props, responseAreaPropsToUse.type]);

  // Read by ExternalPaste at each paste, since useEditor keeps the extensions it was created with.
  // `pasteFormatting: { disabled: true }` makes pastes plain text.
  const pasteSettings = useRef(null);
  pasteSettings.current = {
    plainText: props.pluginProps?.pasteFormatting?.disabled === true,
    formatting: activePluginsToUse.map((name) => PASTED_FORMATTING_BY_PLUGIN[name]).filter(Boolean),
  };

  // Read by BlockDirection at each edit, for the same reason. Blocks that run in it are not stamped.
  const baseDirection = useRef('ltr');
  baseDirection.current = elementLanguageAttributes(props.language)?.dir ?? 'ltr';

  // The interface locale a player publishes: the toolbar's language, and the second language an
  // author may mark text in.
  const [interfaceLocale, setInterfaceLocale] = useState(null);

  // Read by the toolbar's language control, which shows when there are two or more.
  const contentLanguages = useRef(() => []);
  contentLanguages.current = () => contentLanguageChoices(props.language, interfaceLocale);

  const extensions = [
    TextAlign.configure({
      types: ['heading', 'paragraph', 'div', 'headingParagraph', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'td', 'th'],
      // The toolbar sets start and end, which follow the block's direction; left and right are
      // kept so saved markup that uses them round-trips.
      alignments: ['start', 'center', 'end', 'justify', 'left', 'right'],
    }),
    BlockDirection.configure({ baseDirection: () => baseDirection.current }),
    ContentLanguage.configure({ languages: () => contentLanguages.current() }),
    TextStyleKit,
    ExternalPaste.configure({
      settings: () => pasteSettings.current,
      uploadImage: props.imageSupport && uploadPastedImage,
    }),
    CharacterCount.configure({
      limit: props.charactersLimit || 1000000,
    }),
    StarterKit.configure({
      trailingNode: {
        node: 'paragraph',
        notAfter: ['paragraph', 'div'],
      },
      // StarterKit bundles the link extension, which turns anything that looks like a URL into
      // a hyperlink as it is typed or pasted. See PIE-980 - we don't want that in any editor.
      // The mark itself stays registered so links already in the markup keep round-tripping.
      link: {
        autolink: false,
        linkOnPaste: false,
      },
    }),
    ExtendedListItem,
    DivNode,
    HeadingParagraph,
    EnsureEmptyRootIsDiv,
    EnsureListItemContentIsDiv,
    Placeholder.configure({
      placeholder: props.placeholder,
      // show placeholder even when editor is focused
      showOnlyWhenEditable: true,
      showOnlyCurrent: false, // show on all empty nodes, not only the current one
      includeChildren: true,
    }),
    InactiveCaret,
    ExtendedTable,
    TableRow,
    ExtendedTableHeader,
    ExtendedTableCell,
    ResponseAreaExtension.configure(responseAreaPropsToUse),
    ExplicitConstructedResponseNode.configure(responseAreaPropsToUse),
    DragInTheBlankNode.configure(responseAreaPropsToUse),
    InlineDropdownNode.configure(responseAreaPropsToUse),
    MathTemplatedNode.configure(responseAreaPropsToUse),
    MathNode.configure({
      toolbarOpts: toolbarOptsToUse,
      math: props.pluginProps?.math || {},
      mathMlOptions: props.mathMlOptions || {},
    }),
    SubScript,
    SuperScript,
    ImageUploadNode.configure({
      toolbarOpts: toolbarOptsToUse,
      imageHandling: {
        disableImageAlignmentButtons: props.disableImageAlignmentButtons,
        onDone: (editor) => props.onDone?.(editor.getHTML()),
        onDelete:
          props.imageSupport &&
          props.imageSupport.delete &&
          ((node) => {
            const { src } = node.attrs;

            props.imageSupport.delete(src, (e) => {
              removePendingImage(node.pos);
            });
          }),
        insertImageRequested:
          props.imageSupport &&
          ((editor, imageInfo, getHandler) => {
            const [addedImage, pos] = imageInfo;

            const onFinish = (result) => {
              let cb;

              if (scheduled && result) {
              // finish editing only on success
                cb = emitChangeRef.current;
              }

              removePendingImage(pos);
              cb?.(editor.getHTML());
            };

            const callback = () => {
              /**
               * The handler is the object through which the outer context
               * communicates file upload events like: fileChosen, cancel, progress
               */
              const handler = getHandler(onFinish);

              // If the user closes the file picker without choosing a file, the window regains
              // focus while _insertingImage is still true — drop the stale pending entry.
              const focusHandler = debounce(() => {
                const detach = () => window.removeEventListener('focus', focusHandler);

                if (!editor._insertingImage) {
                  detach();
                  return;
                }

                removePendingImage(pos);
                editor._insertingImage = false;
                detach();
              }, 500);

              window.addEventListener('focus', focusHandler);

              props.imageSupport.add(handler);
            };

            editor._insertingImage = true;
            setPendingImages((prev) => [...prev, addedImage]);
            callback();
          }),
        maxImageWidth: props.maxImageWidth,
        maxImageHeight: props.maxImageHeight,
      },
      limit: 3,
    }),
    Media.configure({
      uploadSoundSupport: props.uploadSoundSupport,
    }),
    CSSMark.configure({
      extraCSSRules: props.extraCSSRules,
    }),
  ];

  // Callers that don't pass spellCheck keep the browser default (on), as they did with the
  // slate-based editor. Players that have to default to off - extended-text-entry, see
  // PIE-978 - resolve that in their controller and pass an explicit false.
  const spellCheckEnabled = props.spellCheck !== false;
  const { ariaLabel, ariaLabelledBy, language } = props;

  const editor = useEditor(
    {
      extensions,
      immediatelyRender: false,
      editorProps: {
        attributes: editorAttributes(spellCheckEnabled, ariaLabel, ariaLabelledBy, language),
        handleKeyDown(view, event) {
          if (props.onKeyDown) {
            return props.onKeyDown(event);
          }

          // Return false to let default behavior continue
          return false;
        },
      },
      editable: !props.disabled,
      content: normalizeInitialMarkup(props.markup),
      onUpdate: ({ editor, transaction }) => {
        if (transaction.isDone) {
          emitChangeRef.current(editor.getHTML());
        }

        if (transaction.docChanged && idleSaveRef.current) {
          idleSaveRef.current(editor);
          // Only an edit leaves a save pending, and by now the view is mounted.
          setPendingSaveFlush(editor.view.dom, flushPendingSave);
        }
      },
      onBlur: ({ editor }) => {
        if (isEditingElsewhere(editor) || !editor.schema) {
          return;
        }

        // The blur commits everything, so a pending idle save would only repeat it.
        idleSaveRef.current?.cancel();
        commitEditorContent(editor);
      },
    },
    // `mmlEditing` decides how the markup is parsed and `mmlOutput` how math is saved, and the math
    // node reads both when the editor is made, so the editor is rebuilt when either changes.
    [props.charactersLimit, props.mathMlOptions?.mmlEditing, props.mathMlOptions?.mmlOutput],
  );

  useEffect(() => {
    if (props.editorRef) {
      props.editorRef(editor);
    }
  }, [props.editorRef, editor]);

  useEffect(() => {
    editor?.setEditable(!props.disabled);
  }, [props.disabled, editor]);

  // The player answers from an ancestor of the editor's view.
  useEffect(() => {
    let dom;
    try {
      dom = editor?.view?.dom;
    } catch {
      return undefined;
    }
    return dom ? subscribeInterfaceLocale(dom, (value) => setInterfaceLocale(value?.locale ?? null)) : undefined;
  }, [editor]);

  // useEditor replaces the editor when charactersLimit changes. Tiptap emits destroy before it
  // unmounts the view, so the old editor's content can still be read here. The listener isn't
  // removed: an editor drops its listeners when it is destroyed.
  useEffect(() => {
    editor?.on('destroy', () => flushIdleSave(idleSaveRef.current));
  }, [editor, flushIdleSave]);

  // useEditor only re-applies options on its own when it is called with an empty dependency
  // array, and this call site depends on charactersLimit, so a spellCheck or name change on a
  // mounted editor has to be pushed in. The rest of editorProps stays as the editor already has it,
  // and the attributes are merged rather than replaced so an attribute contributed by Tiptap or an
  // extension can't be dropped the way role="textbox" was - see PIE-1015.
  useEffect(() => {
    if (!editor) {
      return;
    }

    const currentEditorProps = editor.options?.editorProps;
    const currentAttributes = currentEditorProps?.attributes || {};
    const pieAttributes = editorAttributes(spellCheckEnabled, ariaLabel, ariaLabelledBy, language);

    if (
      ['spellcheck', ...OPTIONAL_EDITOR_ATTRIBUTES].every((name) => currentAttributes[name] === pieAttributes[name])
    ) {
      return;
    }

    const kept = Object.fromEntries(
      Object.entries(currentAttributes).filter(([name]) => !OPTIONAL_EDITOR_ATTRIBUTES.includes(name)),
    );

    editor.setOptions({ editorProps: { ...currentEditorProps, attributes: { ...kept, ...pieAttributes } } });
  }, [spellCheckEnabled, ariaLabel, ariaLabelledBy, language, editor]);

  useEffect(() => {
    if (!editor) {
      return;
    }
    // The editor's own save coming back. The user may have typed on since, and normalizing it would
    // also restructure the blocks under the cursor.
    if (sentMarkupsRef.current.includes(props.markup)) {
      return;
    }

    // Markup from elsewhere: the saves sent before it no longer describe what the caller holds.
    sentMarkupsRef.current = [];

    const nextMarkup = normalizeInitialMarkup(props.markup);

    if (nextMarkup !== editor.getHTML()) {
      editor.commands.setContent(nextMarkup, { emitUpdate: false });
    }
  }, [props.markup, editor]);

  const editorState = useEditorState({
    editor,
    selector: (ctx) => ({
      isFocused: ctx.editor?.isFocused,
    }),
  });

  const sizeStyle = useMemo(() => {
    const { minWidth, width, maxWidth, minHeight, height, maxHeight } = props;

    return {
      width: valueToSize(width),
      minWidth: valueToSize(minWidth),
      maxWidth: valueToSize(maxWidth),
      height: valueToSize(height),
      minHeight: valueToSize(minHeight),
      maxHeight: valueToSize(maxHeight),
    };
  }, [props]);

  return (
    <EditorContainer
      {...{
        ...props,
        activePlugins: activePluginsToUse,
        toolbarOpts: toolbarOptsToUse,
        // The toolbar's chrome follows the interface locale, else the host's chrome language (an
        // element passes its item's declared one), else the content language.
        language: interfaceLocale ?? props.chromeLanguage ?? props.language,
      }}
      editorState={editorState}
      editor={editor}
    >
      {editor && (
        <StyledEditorContent
          style={{
            minHeight: sizeStyle.minHeight,
            height: sizeStyle.height,
            maxHeight: sizeStyle.maxHeight,
          }}
          showParagraph={showParagraphs && !showParagraphs.disabled}
          separateParagraph={separateParagraphs && !separateParagraphs.disabled}
          editor={editor}
        />
      )}
    </EditorContainer>
  );
};

const StyledEditorContent: any = styled(EditorContent, {
  shouldForwardProp: (prop) => !['showParagraph', 'separateParagraph'].includes(prop),
})(({ showParagraph, separateParagraph }) => ({
  display: 'flex',
  outline: 'none !important',
  position: 'relative',

  // The text cursor kept visible while the formatting toolbar has focus: steady, out of flow.
  '& > .pie-inactive-caret': {
    position: 'absolute',
    width: 0,
    borderLeft: '1px solid currentColor',
    pointerEvents: 'none',
  },
  '& .ProseMirror': {
    flex: 1,
    padding: '5px',
    maxHeight: '500px',
    outline: 'none !important',
    position: 'initial',

    // reset default margins for all block paragraphs/divs in the editor
    '& > p, & > div': {
      margin: '0',
    },

    // Math opens its toolbar on click only while the editor is editable. A selector, as Tiptap's
    // `setEditable` re-renders no node view, and ProseMirror keeps `contenteditable` current.
    '&[contenteditable="true"] .math-node': {
      cursor: 'pointer',
    },

    // Out of flow so the caret stays at the start of the block; in-flow ::before pushes the caret after the hint text.
    // :only-child ensures the placeholder is hidden whenever the editor has other content (images, upload nodes, etc.)
    // and covers the type+backspace edge case where Tiptap only adds is-empty (not is-editor-empty).
    '& p[data-placeholder].is-empty:only-child, & div[data-placeholder].is-empty:only-child': {
      position: 'relative',
    },
    '& p[data-placeholder].is-empty:only-child::before, & div[data-placeholder].is-empty:only-child::before': {
      content: 'attr(data-placeholder)',
      position: 'absolute',
      left: 0,
      top: 0,
      color: '#9CA3AF',
      pointerEvents: 'none',
      whiteSpace: 'pre-wrap',
    },

    ...(showParagraph && {
      '& > p:has(+ p)::after, & > div:has(+ div)::after': {
        display: 'block',
        content: '"¶"',
        fontSize: '1em',
        color: '#146EB3',
      },
    }),
    ...(separateParagraph && {
      '& > p:has(+ p)': {
        marginBottom: '1em',
      },
    }),
  },
}));

export default EditableHtml;
