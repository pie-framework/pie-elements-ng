// @ts-nocheck

import React, { useEffect, useId, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import classNames from 'clsx';
import { styled, useTheme } from '@mui/material/styles';
import { NodeSelection } from 'prosemirror-state';
import { color } from '@pie-lib/render-ui';
import { dynamicMessageKey } from '@pie-element/shared-i18n';

import Bold from '@mui/icons-material/FormatBold';
import Italic from '@mui/icons-material/FormatItalic';
import Strikethrough from '@mui/icons-material/FormatStrikethrough';
import Code from '@mui/icons-material/Code';
import GridOn from '@mui/icons-material/GridOn';
import BulletedListIcon from '@mui/icons-material/FormatListBulleted';
import NumberedListIcon from '@mui/icons-material/FormatListNumbered';
import Underline from '@mui/icons-material/FormatUnderlined';
import Functions from '@mui/icons-material/Functions';
import ImageIcon from '@mui/icons-material/Image';
import Redo from '@mui/icons-material/Redo';
import Undo from '@mui/icons-material/Undo';
import FormatQuote from '@mui/icons-material/FormatQuote';
import TheatersIcon from '@mui/icons-material/Theaters';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import BorderAll from '@mui/icons-material/BorderAll';
import Delete from '@mui/icons-material/Delete';
import LeftToRight from '@mui/icons-material/FormatTextdirectionLToR';
import RightToLeft from '@mui/icons-material/FormatTextdirectionRToL';
import TranslateIcon from '@mui/icons-material/Translate';

import { useEditorState } from '@tiptap/react';
import { hoverTooltips, inlineSideOfArrow } from '@pie-element/shared-utils';

import {
  PIE_TOOLBAR__CLASS,
  TOOLBAR_BACKGROUND,
  TOOLBAR_INK,
  TOOLBAR_PRESSED_FILL,
  TOOLBAR_PRESSED_FORCED_COLORS,
  TOOLBAR_PRESSED_RING,
  TOOLBAR_SHADOW,
} from '../constants.js';
import { ToolbarIcon } from './respArea/ToolbarIcon.js';
import { logicalAlignment, selectionDirection } from '../extensions/text-direction.js';
import { writtenLanguage } from '../utils/content-languages.js';
import { returnFocusToText } from '../utils/focus.js';
import { insertTypedCharacter } from '../utils/toolbar-typing.js';
import { useToolbarZoom } from '../utils/toolbar-zoom.js';
import { arabicConfig, spanishConfig, specialConfig } from './characters/characterUtils.js';
import TextAlignControl from './icons/TextAlign.js';
import ToolbarDisclosure from './ToolbarDisclosure.js';
import CSSIcon from './icons/CssIcon.js';
import { AddColumn, AddRow, RemoveColumn, RemoveRow, RemoveTable } from './icons/TableIcons.js';

import { CharacterIcon, CharacterPicker } from './CharacterPicker.js';
import { DoneButton } from './common/done-button.js';
import { TOOLBAR_ATTRIBUTE } from '../extensions/inactive-caret.js';
import { catalogs } from '../i18n/index.js';


const SuperscriptIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    height="24px"
    viewBox="0 0 24 24"
    width="24px"
    fill="none"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M22,7h-2v1h3v1h-4V7c0-0.55,0.45-1,1-1h2V5h-3V4h3c0.55,0,1,0.45,1,1v1C23,6.55,22.55,7,22,7z M5.88,20h2.66l3.4-5.42h0.12 l3.4,5.42h2.66l-4.65-7.27L17.81,6h-2.68l-3.07,4.99h-0.12L8.85,6H6.19l4.32,6.73L5.88,20z"
      fill="currentColor"
    />
  </svg>
);

const SubscriptIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    height="24px"
    viewBox="0 0 24 24"
    width="24px"
    fill="none"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M22,18h-2v1h3v1h-4v-2c0-0.55,0.45-1,1-1h2v-1h-3v-1h3c0.55,0,1,0.45,1,1v1C23,17.55,22.55,18,22,18z M5.88,18h2.66 l3.4-5.42h0.12l3.4,5.42h2.66l-4.65-7.27L17.81,4h-2.68l-3.07,4.99h-0.12L8.85,4H6.19l4.32,6.73L5.88,18z"
      fill="currentColor"
    />
  </svg>
);

const HeadingIcon = () => (
  <svg
    width="30"
    height="28"
    viewBox="0 0 30 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    style={{ width: '20px', height: '18px' }}
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M27 4V24H29C29.5 24 30 24.5 30 25V27C30 27.5625 29.5 28 29 28H19C18.4375 28 18 27.5625 18 27V25C18 24.5 18.4375 24 19 24H21V16H9V24H11C11.5 24 12 24.5 12 25V27C12 27.5625 11.5 28 11 28H1C0.4375 28 0 27.5625 0 27V25C0 24.5 0.4375 24 1 24H3V4H1C0.4375 4 0 3.5625 0 3V1C0 0.5 0.4375 0 1 0H11C11.5 0 12 0.5 12 1V3C12 3.5625 11.5 4 11 4H9V12H21V4H19C18.4375 4 18 3.5625 18 3V1C18 0.5 18.4375 0 19 0H29C29.5 0 30 0.5 30 1V3C30 3.5625 29.5 4 29 4H27Z"
      fill="currentColor"
    />
  </svg>
);

/** The languages the editor offers for marking text, as `contentLanguageChoices` lists them. */
const contentLanguages = (editor) =>
  editor?.extensionManager?.extensions.find(({ name }) => name === 'contentLanguage')?.options.languages() ?? [];

function MenuBar({
  editor,
  classes,
  activePlugins,
  toolbarOpts: toolOpts,
  responseAreaProps,
  onChange,
  autoWidthToolbar,
  hasFocus,
  language,
}) {
  const [showPicker, setShowPicker] = useState(false);
  const pickerId = useId();
  const [pickerTrigger, setPickerTrigger] = useState({ el: null, keyboard: false });
  const [dismissed, setDismissed] = useState(false);
  // Bumped once the language's catalog lands, for an element that did not preload it.
  const [catalogVersion, relabel] = useReducer((version) => version + 1, 0);
  const i18n = catalogs.forLocale(language, relabel);
  const toolbarRef = useRef(null);
  // `detail === 0` means the click was synthesized by the keyboard (Enter/Space)
  const openPicker = (config, e) => {
    setPickerTrigger({ el: e?.currentTarget ?? null, keyboard: e?.detail === 0 });
    setShowPicker(config);
  };
  const toolbarOpts = toolOpts ?? {};

  const editorState = useEditorState({
    editor,
    selector: (ctx) => {
      const { selection } = ctx.editor?.state || {};

      let currentNode;

      if (!ctx.editor?.commandManager) {
        return {};
      }

      if (selection instanceof NodeSelection) {
        currentNode = selection.node; // the selected node
      }

      const hideDefaultToolbar =
        ctx.editor?.isActive('math') ||
        ctx.editor?.isActive('explicit_constructed_response') ||
        ctx.editor?.isActive('imageUploadNode') ||
        ctx.editor?.isActive('drag_in_the_blank');

      const hasTextSelectionInTable = selection && selection.empty === false && ctx.editor.isActive('table');
      const direction = selectionDirection(ctx.editor);

      return {
        currentNode,
        hideDefaultToolbar,
        hasTextSelectionInTable,
        toolbarOpened: ctx.editor?._toolbarOpened ?? false,
        isBold: ctx.editor.isActive('bold') ?? false,
        canBold: ctx.editor.can().chain().toggleBold().run() ?? false,
        isTable: ctx.editor.isActive('table') ?? false,
        tableHasBorder: ctx.editor.getAttributes('table')?.border === '1' ?? false,
        canTable: ctx.editor.can().chain().insertTable().run() ?? false,
        isItalic: ctx.editor.isActive('italic') ?? false,
        canItalic: ctx.editor.can().chain().toggleItalic().run() ?? false,
        isStrike: ctx.editor.isActive('strike') ?? false,
        canStrike: ctx.editor.can().chain().toggleStrike().run() ?? false,
        isCode: ctx.editor.isActive('code') ?? false,
        canCode: ctx.editor.can().chain().toggleCode().run() ?? false,
        canClearMarks: ctx.editor.can().chain().unsetAllMarks().run() ?? false,
        isUnderline: ctx.editor.isActive('underline') ?? false,
        isSubScript: ctx.editor.isActive('subscript') ?? false,
        isSuperScript: ctx.editor.isActive('superscript') ?? false,
        isParagraph: ctx.editor.isActive('paragraph') ?? false,
        isHeading1: ctx.editor.isActive('heading', { level: 1 }) ?? false,
        isHeading2: ctx.editor.isActive('heading', { level: 2 }) ?? false,
        isHeading3: ctx.editor.isActive('heading', { level: 3 }) ?? false,
        isHeadingParagraph: ctx.editor.isActive('headingParagraph') ?? false,
        isHeading4: ctx.editor.isActive('heading', { level: 4 }) ?? false,
        isHeading5: ctx.editor.isActive('heading', { level: 5 }) ?? false,
        isHeading6: ctx.editor.isActive('heading', { level: 6 }) ?? false,
        isBulletList: ctx.editor.isActive('bulletList') ?? false,
        isOrderedList: ctx.editor.isActive('orderedList') ?? false,
        isCodeBlock: ctx.editor.isActive('codeBlock') ?? false,
        isBlockquote: ctx.editor.isActive('blockquote') ?? false,
        canUndo: ctx.editor.can().chain().undo().run() ?? false,
        canRedo: ctx.editor.can().chain().redo().run() ?? false,
        dir: direction.rendered,
        dirPinned: direction.pinned,
        alignment: logicalAlignment(direction.textAlign, direction.rendered),
        contentLanguage: ctx.editor.getAttributes('contentLanguage')?.lang ?? null,
      };
    },
  });

  const hasDoneButton = false;
  const autoWidth = !!autoWidthToolbar;
  // A selected drag-in-the-blank area swaps the default toolbar for its own delete toolbar; the
  // other nodes that hide the default toolbar bring a toolbar of their own.
  const isDragInTheBlankSelected =
    editorState.hideDefaultToolbar && editorState.currentNode?.type?.name === 'drag_in_the_blank';
  const shown =
    toolbarOpts.alwaysVisible ||
    (hasFocus &&
      !dismissed &&
      !editorState.toolbarOpened &&
      (!editorState.hideDefaultToolbar || isDragInTheBlankSelected));

  // Done from the keyboard closes the toolbar but leaves focus in the text. Editing, moving the
  // cursor or clicking the text opens it again, as does focus coming back after leaving the editor.
  useEffect(() => {
    if (!hasFocus) setDismissed(false);
  }, [hasFocus]);

  useEffect(() => {
    if (!dismissed || !editor) return;

    const reopen = () => setDismissed(false);
    const dom = editor.view.dom;

    editor.on('update', reopen);
    editor.on('selectionUpdate', reopen);
    dom.addEventListener('mousedown', reopen);

    return () => {
      editor.off('update', reopen);
      editor.off('selectionUpdate', reopen);
      dom.removeEventListener('mousedown', reopen);
    };
  }, [dismissed, editor]);

  // Hidden, the toolbar is `inert`, which takes its buttons out of the tab order. Set on the node:
  // React 18 drops a boolean `inert` prop, and React 19 reads the empty-string workaround as false.
  useLayoutEffect(() => {
    toolbarRef.current?.toggleAttribute('inert', !shown);
  }, [shown]);

  const names = classNames(classes.toolbar, PIE_TOOLBAR__CLASS, {
    [classes.toolbarWithNoDone]: !hasDoneButton,
    [classes.toolbarTop]: toolbarOpts.position === 'top',
    [classes.toolbarRight]: toolbarOpts.alignment === 'right',
    [classes.focused]: shown,
    [classes.autoWidth]: autoWidth,
    [classes.fullWidth]: !autoWidth,
    [classes.hidden]: toolbarOpts.isHidden === true,
  });

  const customStyles = toolbarOpts.minWidth !== undefined ? { minWidth: toolbarOpts.minWidth } : {};
  const toolbarZoom = useToolbarZoom();

  // The buttons' tooltips are drawn in the toolbar, so they grow with browser zoom and hold their
  // 200% size past it, as the toolbar does (PIE-1867).
  useEffect(() => (toolbarRef.current ? hoverTooltips(toolbarRef.current) : undefined), []);

  // Arrows move along the toolbar's inline axis, so ArrowRight steps back in a right-to-left one.
  const handleToolbarKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    // Escape from a toolbar button returns to the text.
    if (e.key === 'Escape') {
      if (e.defaultPrevented || !e.currentTarget.contains(e.target as Node)) return;

      e.preventDefault();
      e.stopPropagation();
      // Focus is on the toolbar, so the panel's own Escape handler ignores the key: close an open
      // panel here, as Escape from inside it does. Focus moves first, so it is never left on a
      // button that is going away.
      returnFocusToText(editor);
      setShowPicker(false);
      return;
    }

    if (insertTypedCharacter(editor, e)) {
      e.stopPropagation();
      return;
    }

    const side = inlineSideOfArrow(e.key, e.currentTarget);

    if (!side) return;
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;

    const target = e.target as HTMLElement;

    if (target.tagName !== 'BUTTON') return;

    // A closed disclosure keeps its options in the DOM, hidden.
    const buttons = Array.from(
      e.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
    ).filter((button) => !button.closest('[hidden]'));
    const next = buttons[buttons.indexOf(target as HTMLButtonElement) + (side === 'inline-end' ? 1 : -1)];

    if (next) {
      e.preventDefault();
      next.focus();
    }
  };

  const handleMouseDown = (e) => {
    e.preventDefault();
  };

  const buttonLabel = (key) => i18n.t(dynamicMessageKey(`buttons.${key}`));

  const toolbarButtons = useMemo(
    () => [
      {
        icon: <GridOn />,
        label: buttonLabel('insertTable'),
        onClick: (editor) => editor.chain().focus().insertTable({ rows: 2, cols: 2, withHeaderRow: false }).run(),
        hidden: (state) => !activePlugins?.includes('table') || state.isTable,
        isActive: (state) => state.isTable,
        isDisabled: (state) => !state.canTable,
      },
      {
        icon: <AddRow />,
        label: buttonLabel('addTableRow'),
        onClick: (editor) => editor.chain().focus().addRowAfter().run(),
        hidden: (state) => !(state.isTable && !state.hasTextSelectionInTable),
        isActive: (state) => state.isTable,
        isDisabled: (state) => !state.canTable,
      },
      {
        icon: <RemoveRow />,
        label: buttonLabel('removeTableRow'),
        onClick: (editor) => editor.chain().focus().deleteRow().run(),
        hidden: (state) => !(state.isTable && !state.hasTextSelectionInTable),
        isActive: (state) => state.isTable,
        isDisabled: (state) => !state.canTable,
      },
      {
        icon: <AddColumn />,
        label: buttonLabel('addTableColumn'),
        onClick: (editor) => editor.chain().focus().addColumnAfter().run(),
        hidden: (state) => !(state.isTable && !state.hasTextSelectionInTable),
        isActive: (state) => state.isTable,
        isDisabled: (state) => !state.canTable,
      },
      {
        icon: <RemoveColumn />,
        label: buttonLabel('removeTableColumn'),
        onClick: (editor) => editor.chain().focus().deleteColumn().run(),
        hidden: (state) => !(state.isTable && !state.hasTextSelectionInTable),
        isActive: (state) => state.isTable,
        isDisabled: (state) => !state.canTable,
      },
      {
        icon: <RemoveTable />,
        label: buttonLabel('removeTable'),
        onClick: (editor) => editor.chain().focus().deleteTable().run(),
        hidden: (state) => !(state.isTable && !state.hasTextSelectionInTable),
        isActive: (state) => state.isTable,
        isDisabled: (state) => !state.canTable,
      },
      {
        icon: <BorderAll />,
        label: buttonLabel('tableBorders'),
        toggle: true,
        onClick: (editor) => {
          const tableAttrs = editor.getAttributes('table');

          const update = {
            ...tableAttrs,
            border: tableAttrs.border !== '0' ? '0' : '1',
          };

          editor.commands.updateAttributes('table', update);
        },
        hidden: (state) => !(state.isTable && !state.hasTextSelectionInTable),
        isActive: (state) => state.tableHasBorder,
        isDisabled: (state) => !state.canTable,
      },
      {
        icon: <Bold />,
        label: buttonLabel('bold'),
        toggle: true,
        onClick: (editor) => editor.chain().focus().toggleBold().run(),
        hidden: () => !activePlugins?.includes('bold'),
        isActive: (state) => state.isBold,
        isDisabled: (state) => !state.canBold,
      },
      {
        icon: <Italic />,
        label: buttonLabel('italic'),
        toggle: true,
        onClick: (editor) => editor.chain().focus().toggleItalic().run(),
        hidden: () => !activePlugins?.includes('italic'),
        isActive: (state) => state.isItalic,
        isDisabled: (state) => !state.canItalic,
      },
      {
        icon: <Strikethrough />,
        label: buttonLabel('strikethrough'),
        toggle: true,
        onClick: (editor) => editor.chain().focus().toggleStrike().run(),
        hidden: () => !activePlugins?.includes('strikethrough'),
        isActive: (state) => state.isStrike,
        isDisabled: (state) => !state.canStrike,
      },
      {
        icon: <Code />,
        label: buttonLabel('code'),
        toggle: true,
        onClick: (editor) => editor.chain().focus().toggleCode().run(),
        hidden: () => !activePlugins?.includes('code'),
        isActive: (state) => state.isCode,
        isDisabled: (state) => !state.canCode,
      },
      {
        icon: <Underline />,
        label: buttonLabel('underline'),
        toggle: true,
        onClick: (editor) => editor.chain().focus().toggleUnderline().run(),
        hidden: () => !activePlugins?.includes('underline'),
        isActive: (state) => state.isUnderline,
      },
      {
        icon: <SubscriptIcon />,
        label: buttonLabel('subscript'),
        toggle: true,
        onClick: (editor) => editor.chain().focus().toggleSubscript().run(),
        hidden: () => !activePlugins?.includes('subscript'),
        isActive: (state) => state.isSubScript,
      },
      {
        icon: <SuperscriptIcon />,
        label: buttonLabel('superscript'),
        toggle: true,
        onClick: (editor) => editor.chain().focus().toggleSuperscript().run(),
        hidden: () => !activePlugins?.includes('superscript'),
        isActive: (state) => state.isSuperScript,
      },
      {
        icon: <ImageIcon />,
        label: buttonLabel('insertImage'),
        hidden: () => !activePlugins?.includes('image'),
        onClick: (editor) => editor.chain().focus().setImageUploadNode().run(),
      },
      {
        icon: <TheatersIcon />,
        label: buttonLabel('insertVideo'),
        hidden: () => !activePlugins?.includes('video'),
        onClick: (editor) => editor.chain().focus().insertMedia({ type: 'video' }).run(),
      },
      {
        icon: <VolumeUpIcon />,
        label: buttonLabel('insertAudio'),
        hidden: () => !activePlugins?.includes('audio'),
        onClick: (editor) => editor.chain().focus().insertMedia({ type: 'audio', tag: 'audio' }).run(),
      },
      {
        icon: <CSSIcon />,
        label: buttonLabel('cssClasses'),
        hidden: () => !activePlugins?.includes('css'),
        onClick: (editor) => editor.commands.openCSSClassDialog(),
      },
      {
        icon: <FormatQuote />,
        label: buttonLabel('blockquote'),
        toggle: true,
        hidden: () => !activePlugins?.includes('blockquote'),
        onClick: (editor) => editor.chain().focus().toggleBlockquote().run(),
        isActive: (state) => state.isBlockquote,
      },
      {
        icon: <HeadingIcon />,
        label: buttonLabel('heading'),
        toggle: true,
        hidden: () => !activePlugins?.includes('h3'),
        onClick: (editor) => editor.chain().focus().toggleHeadingParagraph().run(),
        isActive: (state) => state.isHeadingParagraph,
      },
      {
        icon: <Functions />,
        label: buttonLabel('insertMath'),
        hidden: () => !activePlugins?.includes('math'),
        onClick: (editor) => editor.chain().focus().insertMath('').run(),
      },
      {
        icon: <CharacterIcon letter="ñ" />,
        label: buttonLabel('spanishCharacters'),
        hidden: () => !activePlugins?.includes('languageCharacters'),
        picker: spanishConfig,
        onClick: (_editor, e) => openPicker(spanishConfig, e),
      },
      {
        icon: <CharacterIcon letter="€" />,
        label: buttonLabel('specialCharacters'),
        hidden: () => activePlugins?.filter((p) => p === 'languageCharacters').length !== 2,
        picker: specialConfig,
        onClick: (_editor, e) => openPicker(specialConfig, e),
      },
      {
        icon: <CharacterIcon letter="ع" />,
        label: buttonLabel('arabicCharacters'),
        hidden: () => !activePlugins?.includes('arabicCharacters'),
        picker: arabicConfig,
        onClick: (_editor, e) => openPicker(arabicConfig, e),
      },
      {
        hidden: () => !activePlugins?.includes('text-align'),
        render: (state) => (
          <TextAlignControl
            editor={editor}
            alignment={state.alignment}
            direction={state.dir}
            label={buttonLabel('textAlignment')}
            alignmentLabel={(value) => buttonLabel(`align${value[0].toUpperCase()}${value.slice(1)}`)}
            className={classes.button}
          />
        ),
      },
      // A block always has one of the two directions, which is the pressed one. Pressing a
      // direction pins the block to it; pressing the pinned one again returns it to its script's.
      ...[
        ['ltr', <LeftToRight />, 'leftToRight'],
        ['rtl', <RightToLeft />, 'rightToLeft'],
      ].map(([dir, icon, key]) => ({
        icon,
        label: buttonLabel(key),
        toggle: true,
        hidden: () => !activePlugins?.includes('text-direction'),
        onClick: (editor) => {
          const { rendered, pinned } = selectionDirection(editor);
          const chain = editor.chain().focus();
          (rendered === dir && pinned ? chain.unsetBlockDirection() : chain.setBlockDirection(dir)).run();
        },
        isActive: (state) => state.dir === dir,
      })),
      {
        // Authors working in one language see no language control, except to remove a span's.
        hidden: (state) => contentLanguages(editor).length < 2 && !state.contentLanguage,
        render: (state) => {
          const current = state.contentLanguage && writtenLanguage(state.contentLanguage);
          const choices = contentLanguages(editor);
          // A span in a language the editor does not offer shows it, so the author can see and remove it.
          const offered = choices.some(({ value }) => writtenLanguage(value) === current);
          return (
          <ToolbarDisclosure
            editor={editor}
            label={buttonLabel('contentLanguage')}
            trigger={<TranslateIcon />}
            options={[
              ...(current && !offered ? [{ value: state.contentLanguage, label: state.contentLanguage }] : []),
              ...choices,
            ]
              .map(({ value, label }) => ({ key: value, label, pressed: writtenLanguage(value) === current }))
              .concat(current ? [{ key: '', label: buttonLabel('removeContentLanguage') }] : [])}
            onSelect={(value) => editor.chain().focus().setContentLanguage(value).run()}
            className={classes.button}
            list
          />
          );
        },
      },
      {
        icon: <BulletedListIcon />,
        label: buttonLabel('bulletedList'),
        toggle: true,
        hidden: () => !activePlugins?.includes('bulleted-list'),
        onClick: (editor) => editor.chain().focus().toggleBulletList().run(),
        isActive: (state) => state.isBulletList,
      },
      {
        icon: <NumberedListIcon />,
        label: buttonLabel('numberedList'),
        toggle: true,
        hidden: () => !activePlugins?.includes('numbered-list'),
        onClick: (editor) => editor.chain().focus().toggleOrderedList().run(),
        isActive: (state) => state.isOrderedList,
      },
      {
        icon: <Undo />,
        label: i18n.t('buttons.undo'),
        hidden: () => !activePlugins?.includes('undo'),
        onClick: (editor) => editor.chain().focus().undo().run(),
        isDisabled: (state) => !state.canUndo,
      },
      {
        icon: <Redo />,
        label: i18n.t('buttons.redo'),
        hidden: () => !activePlugins?.includes('redo'),
        onClick: (editor) => editor.chain().focus().redo().run(),
        isDisabled: (state) => !state.canRedo,
      },
    ],
    [activePlugins, editor, i18n, catalogVersion],
  );

  return (
    <div
      ref={toolbarRef}
      className={names}
      style={{ ...customStyles, ...toolbarZoom }}
      onMouseDown={handleMouseDown}
      {...{ [TOOLBAR_ATTRIBUTE]: '' }}
    >
      {isDragInTheBlankSelected && (
        <div
          className={classes.defaultToolbar}
          role="toolbar"
          tabIndex={-1}
          aria-label={i18n.t('responseAreaToolbar')}
        >
          <div className={classes.buttonsContainer}>
            <button
              type="button"
              className={classes.button}
              onClick={(e) => {
                e.preventDefault();
                editor.chain().focus().deleteSelection().run();
                onChange?.(editor.getHTML());
              }}
              aria-label="Delete response area"
              data-tooltip="Delete response area"
            >
              <Delete />
            </button>
          </div>
        </div>
      )}
      {!editorState.hideDefaultToolbar && (
        <div
          className={classes.defaultToolbar}
          role="toolbar"
          tabIndex={-1}
          aria-label={i18n.t('toolbar')}
          onKeyDown={handleToolbarKeyDown}
        >
          <div className={classes.buttonsContainer}>
            {toolbarButtons
              .filter((btn) => !btn.hidden?.(editorState))
              .map((btn, index) => {
                if (btn.render) return <React.Fragment key={index}>{btn.render(editorState)}</React.Fragment>;

                const disabled = btn.isDisabled?.(editorState);
                const active = btn.isActive?.(editorState);
                const expanded = btn.picker ? showPicker === btn.picker : undefined;

                return (
                  <button
                    key={index}
                    type="button"
                    disabled={disabled}
                    aria-label={btn.label}
                    data-tooltip={btn.label}
                    aria-pressed={btn.toggle ? !!active : undefined}
                    aria-expanded={expanded}
                    aria-controls={expanded ? pickerId : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      btn.onClick(editor, e);
                    }}
                    className={classNames(classes.button, { [classes.active]: active })}
                  >
                    {btn.icon}
                  </button>
                );
              })}
          </div>
          {activePlugins?.includes('responseArea') && (
            <button
              type="button"
              aria-label="Insert response area"
              data-tooltip="Insert response area"
              onClick={() => {
                editor.chain().focus().insertResponseArea(responseAreaProps.type).run();
              }}
              className={classes.button}
            >
              <ToolbarIcon />
            </button>
          )}

          {toolbarOpts.showDone && (
            <DoneButton
              language={language}
              onClick={(e) => {
                onChange?.(editor.getHTML());

                // A pointer click leaves focus in the text (see handleMouseDown), so blurring the
                // editor closes the toolbar. From the keyboard focus is on this button: close the
                // toolbar and put focus back in the text, with the cursor where it was. Focus moves
                // first, synchronously, so hiding the toolbar never strands it on the button.
                if (e.detail === 0) {
                  returnFocusToText(editor);
                  setDismissed(true);
                } else {
                  editor.commands.blur();
                }
              }}
            />
          )}
        </div>
      )}
      {showPicker && (
        <CharacterPicker
          id={pickerId}
          editor={editor}
          triggerEl={pickerTrigger.el}
          focusOnOpen={pickerTrigger.keyboard}
          opts={{
            ...showPicker,
            renderPopOver: (ev, ch) => console.log('Show popover', ch),
            closePopOver: () => console.log('Close popover'),
          }}
          onClose={() => setShowPicker(false)}
        />
      )}
    </div>
  );
}

// Wrapper component that provides classes object using styled API
const StyledMenuBar = (props) => {
  const theme = useTheme();

  const classes = {
    defaultToolbar: 'defaultToolbar',
    buttonsContainer: 'buttonsContainer',
    button: 'toolbarButton',
    active: 'active',
    disabled: 'disabled',
    toolbar: 'toolbar',
    toolbarWithNoDone: 'toolbarWithNoDone',
    toolbarTop: 'toolbarTop',
    toolbarRight: 'toolbarRight',
    fullWidth: 'fullWidth',
    hidden: 'hidden',
    autoWidth: 'autoWidth',
    focused: 'focused',
    iconRoot: 'iconRoot',
    label: 'label',
    shared: 'shared',
  };

  return (
    <StyledMenuBarRoot>
      <MenuBar {...props} classes={classes} />
    </StyledMenuBarRoot>
  );
};

const StyledMenuBarRoot: any = styled('div')(() => ({
  // A zero-height slot the toolbar overflows out of, so the toolbar rides normal flow while the
  // root's geometry stays as it was.
  height: 0,
  overflow: 'visible',
  '& .defaultToolbar': {
    display: 'flex',
    width: '100%',
    justifyContent: 'space-between',
  },
  '& .buttonsContainer': {
    alignItems: 'center',
    display: 'flex',
    width: '100%',
  },
  '& .toolbarButton': {
    color: TOOLBAR_INK,
    display: 'inline-flex',
    padding: '2px',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    // previously we had implicit 24×24 icon rendering for mui svg icons, but now we need to explicitly set the size to 24×24 to match the previous behavior
    '& svg': {
      width: '24px',
      height: '24px',
    },
    '&:disabled': {
      opacity: 0.4,
      color: color.disabled(),
      cursor: 'not-allowed',
    },
    // Rollover shows the keyboard focus ring and keeps the icon's colour, which tells a pressed
    // button (PIE-1868). A pointer press leaves focus in the text (see handleMouseDown), so the ring
    // stays only while the pointer is on the button.
    '&:focus, &:hover:not(:disabled)': {
      /*
       * A focus ring is the one thing a keyboard user cannot do without, so it takes
       * the registered focus token rather than a grey. `--pie-button-focus-outline`
       * measures at least 3.68:1 against every scheme's own background; MUI's
       * grey[700] fell to 1.28:1 on yellow-on-navy.
       */
      outline: `2px solid ${color.buttonFocusOutline()}`,
    },
    '&[aria-pressed="true"]': {
      background: TOOLBAR_PRESSED_FILL,
      boxShadow: TOOLBAR_PRESSED_RING,
      borderRadius: '4px',
      ...TOOLBAR_PRESSED_FORCED_COLORS,
    },
  },
  '& .disabled': {
    opacity: 0.7,
    cursor: 'not-allowed',
    '& :hover': {
      color: color.disabled(),
    },
  },
  '& .toolbar': {
    // Offset from its own in-flow position: no containing block and no static position to resolve,
    // either of which a lockdown browser extension can get wrong as the editor grows.
    position: 'relative',
    top: '5px',
    zIndex: 20,
    cursor: 'pointer',
    justifyContent: 'space-between',
    background: TOOLBAR_BACKGROUND,
    minWidth: '280px',
    margin: 0,
    padding: '2px',
    boxShadow: TOOLBAR_SHADOW,
    boxSizing: 'border-box',
    display: 'flex',
    opacity: 0,
    pointerEvents: 'none',
  },
  '& .toolbarWithNoDone': {
    minWidth: '265px',
  },
  '& .toolbarTop': {
    // Anchored to the root's top, which never depended on the editor's height.
    position: 'absolute',
    top: '-45px',
  },
  '& .toolbarRight': {
    right: 0,
  },
  '& .fullWidth': {
    // In normal flow (see `.toolbar`) `width: 100%` is only the editor's width, so a field narrower
    // than the button row left the overflowing buttons with no background behind them. fit-content
    // covers the buttons; min-width still spans the editor when the editor is wider. DNAFORM-2093.
    width: 'fit-content',
    minWidth: '100%',
  },
  '& .hidden': {
    visibility: 'hidden',
  },
  '& .autoWidth': {
    // Out of flow, `width: auto` meant shrink-to-fit - the whole point of this class. In normal
    // flow it means "fill the container" instead, which cropped the background. fit-content is
    // the in-flow spelling of the old behaviour, and matches the slate toolbar. DNAFORM-2093.
    width: 'fit-content',
  },
  '& .focused': {
    opacity: 1,
    pointerEvents: 'auto',
  },
  '& .iconRoot': {
    width: '28px',
    height: '28px',
    padding: '4px',
    verticalAlign: 'top',
  },
  '& .label': {
    color: 'var(--editable-html-toolbar-check, #00bb00)',
  },
  '& .shared': {
    display: 'flex',
  },
  '& .toolbarDisclosure': {
    position: 'relative',
    display: 'inline-flex',
  },
  '& .toolbarDisclosureCaret': {
    alignSelf: 'center',
    marginInlineStart: '5px',
    fontSize: '8px',
  },
  '& .toolbarDisclosureOptions': {
    position: 'absolute',
    top: '100%',
    insetInlineStart: 0,
    display: 'flex',
    background: TOOLBAR_BACKGROUND,
    boxShadow: `0px 1px 5px 0px ${color.shadowAt(20)}`,
    '&[hidden]': {
      display: 'none',
    },
  },
  '& .toolbarDisclosureList': {
    flexDirection: 'column',
    // Text options show the ring alone: text on the pressed fill is under 4.5:1.
    '& .toolbarButton': {
      padding: '4px 8px',
      whiteSpace: 'nowrap',
      '&[aria-pressed="true"]': {
        background: 'none',
        ...TOOLBAR_PRESSED_FORCED_COLORS,
      },
    },
  },
}));

export default StyledMenuBar;
