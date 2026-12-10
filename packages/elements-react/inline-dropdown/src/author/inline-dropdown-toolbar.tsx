// @ts-nocheck

import { getPluginProps } from './utils.js';
import React from 'react';
import PropTypes from 'prop-types';
import EditableHtml from '@pie-lib/editable-html-tip-tap';
import { renderMath } from '@pie-element/shared-math-rendering-mathjax';
import { styled } from '@mui/material/styles';
import { isEmpty, isEqual } from '@pie-element/shared-lodash';
import { color } from '@pie-lib/render-ui';

import AddIcon from '@mui/icons-material/Add';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import EditIcon from '@mui/icons-material/Edit';
import IconButton from '@mui/material/IconButton';

const MenuItemWrapper: any = styled('div')(() => ({
  display: 'flex',
  alignItems: 'flex-start',
  position: 'relative',
  // Surface and divider move together; see annotation-menu for why.
  background: color.paper(),
  borderBottom: `1px solid ${color.border()}`,

  '&:last-child': {
    borderRadius: '0 0 4px 4px',
  },
}));

const SelectedIcon: any = styled('div')(({ theme }) => ({
  display: 'flex',
  justifyContent: 'center',
  // A white glyph on correct's icon shade, the darker of the two.
  color: color.white(),
  fontSize: theme.typography.fontSize,
  fontStyle: 'normal',
  position: 'absolute',
  transform: 'translate(0, -50%)',
  backgroundColor: color.correctWithIcon(),
  borderRadius: '50%',
  top: theme.spacing(2),
  left: theme.spacing(1),
  zIndex: 3,
}));

const ValueHolder: any = styled('div')(({ theme, correct }) => ({
  flex: 1,
  padding: theme.spacing(0.75),
  paddingLeft: theme.spacing(3.5),
  ...(correct && {
    background: color.correctSecondary(),
  }),
  '& p': {
    // browser adds extra margin for p tags by default
    margin: 0,
  },
}));

const ActionButtons: any = styled('div')(({ theme }) => ({
  margin: theme.spacing(0.5),
  display: 'flex',
}));

const StyledIconButton: any = styled(IconButton)(({ theme }) => ({
  fontSize: theme.typography.fontSize,
  padding: theme.spacing(0.5),
  color: color.text(),
}));

class MenuItemComp extends React.Component {
  static propTypes = {
    correct: PropTypes.bool.isRequired,
    onClick: PropTypes.func.isRequired,
    onRemoveChoice: PropTypes.func.isRequired,
    onEditChoice: PropTypes.func.isRequired,
    value: PropTypes.string.isRequired,
  };

  onRemoveClick: any = (e) => {
    const { onRemoveChoice } = this.props;

    e.preventDefault();
    e.stopPropagation();

    onRemoveChoice();
  };

  onEditClick: any = (e) => {
    const { onEditChoice } = this.props;

    e.preventDefault();
    e.stopPropagation();

    onEditChoice();
  };

  render() {
    const { correct, onClick, value } = this.props;

    return (
      <MenuItemWrapper>
        {correct && (
          <SelectedIcon onClick={onClick}>
            <CheckIcon fontSize="inherit" />
          </SelectedIcon>
        )}
        <ValueHolder
          correct={correct}
          onClick={onClick}
          dangerouslySetInnerHTML={{
            __html: value,
          }}
        />
        <ActionButtons>
          <StyledIconButton onClick={this.onEditClick} size="small" aria-label="Edit">
            <EditIcon fontSize="inherit" />
          </StyledIconButton>
          <StyledIconButton onClick={this.onRemoveClick} size="small" aria-label="Remove">
            <CloseIcon fontSize="inherit" />
          </StyledIconButton>
        </ActionButtons>
      </MenuItemWrapper>
    );
  }
}

const MenuItem = MenuItemComp;

const findSlateNode = (key) => {
  return window.document.querySelector('[data-key="' + key + '"]');
};

const createElementFromHTML = (htmlString) => {
  const div = document.createElement('div');

  div.innerHTML = (htmlString || '').trim();

  return div;
};

const ResponseContainer: any = styled('div')(({ theme }) => ({
  boxShadow: theme.shadows[2],
  borderRadius: '4px',
  width: '400px',
}));

const RespArea: any = styled(EditableHtml)(() => ({
  borderRadius: '4px',
  backgroundColor: color.paper(),
  '& [data-slate-editor="true"]': {
    minHeight: 'initial !important',
  },
}));

const ToolbarButton: any = styled(IconButton)(({ theme }) => ({
  fontSize: theme.typography.fontSize + 2,
  padding: theme.spacing(0.5),
  color: color.text(),
  position: 'absolute',
  top: '50%',
  right: theme.spacing(2),
  transform: 'translate(0, -50%)',
}));

const ChoicesHolder: any = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  '& > div:last-child': {
    border: 'none',
  },
});

const ItemBuilder: any = styled('div')(({ theme }) => ({
  padding: theme.spacing(0.5),
  position: 'relative',
}));

class RespAreaToolbar extends React.Component {
  static propTypes = {
    node: PropTypes.object,
    pos: PropTypes.number,
    uploadSoundSupport: PropTypes.object,
    onDone: PropTypes.func,
    choices: PropTypes.array,
    onAddChoice: PropTypes.func.isRequired,
    editorCallback: PropTypes.func,
    onRemoveChoice: PropTypes.func.isRequired,
    onSelectChoice: PropTypes.func.isRequired,
    onToolbarDone: PropTypes.func.isRequired,
    editor: PropTypes.object,
    spellCheck: PropTypes.bool,
    mathMlOptions: PropTypes.object,
    baseInputConfiguration: PropTypes.object,
    responseAreaInputConfiguration: PropTypes.object,
  };
  clickedInside = false;
  preventDone = false;
  containerRef = React.createRef<HTMLDivElement>();

  state = {
    respAreaMarkup: '',
    editedChoiceIndex: -1,
  };

  componentDidMount() {
    const { editor } = this.props;

    const domNode = editor.view.nodeDOM(editor.state.selection.from);

    if (domNode?.nodeType === 1) {
      //eslint-disable-next-line
      const domNodeRect = domNode.getBoundingClientRect();
      const editorNode = domNode.closest('.tiptap');
      const editorRect = editorNode.getBoundingClientRect();
      const top = domNodeRect.top - editorRect.top;
      const left = domNodeRect.left - editorRect.left;

      this.setState({
        toolbarStyle: {
          position: 'absolute',
          top: `${top + domNodeRect.height + 25}px`,
          left: `${left}px`,
        },
      });
    }
  }

  componentDidUpdate() {
    // renderMath with no element renders the whole document body, and render returns null until
    // the toolbar is positioned.
    if (this.containerRef.current) {
      renderMath(this.containerRef.current);
    }
  }

  componentWillUnmount() {
    this.commitPendingEdit();
  }

  commitPendingEdit: any = () => {
    const { editedChoiceIndex } = this.state;

    if (editedChoiceIndex < 0 || !this.editorRef?.getHTML) {
      return;
    }

    this.preventDone = false;
    this.onDone(this.editorRef.getHTML() || '');
  };

  onRespAreaChange: any = (respAreaMarkup) => {
    this.setState({ respAreaMarkup });
  };

  onAddChoice: any = () => {
    const { editor } = this.props;
    const { tr } = editor.state;

    tr.isDone = true;
    editor.view.dispatch(tr);
  };

  onDone: any = (val) => {
    const { choices, node, editor, onAddChoice, onToolbarDone } = this.props;

    const { editedChoiceIndex } = this.state;
    const onlyText = createElementFromHTML(val).textContent.trim();

    if (editedChoiceIndex >= 0 && choices?.[editedChoiceIndex]?.correct) {
      editor.commands.updateAttributes('inline_dropdown', { value: val });
    }

    if (!isEmpty(onlyText)) {
      onAddChoice(node.attrs.index, val, editedChoiceIndex);
      editor.commands.refreshResponseArea();
    }

    this.setState({ editedChoiceIndex: -1 });
  };

  onSelectChoice: any = (newValue, index) => {
    const { node, editor, onToolbarDone, onSelectChoice } = this.props;

    editor.commands.updateAttributes('inline_dropdown', { value: newValue });

    onSelectChoice(index);
    editor.commands.refreshResponseArea();
  };

  onRemoveChoice: any = (val, index) => {
    const { node, editor, onToolbarDone, onRemoveChoice } = this.props;

    if (isEqual(val, node.attrs.value)) {
      editor.commands.updateAttributes('inline_dropdown', { value: null });
    }

    onRemoveChoice(index);
    editor.commands.refreshResponseArea();
  };

  onEditChoice: any = (val, index) => {
    const { editedChoiceIndex } = this.state;

    this.clickedInside = true;
    this.preventDone = true;

    if (editedChoiceIndex >= 0) {
      const html = this.editorRef.getHTML() || '';

      this.onDone(html);
    }

    this.onRespAreaChange(val);
    this.setState({ editedChoiceIndex: index });
  };

  finishEditing: any = () => {
    const html = this.editorRef.getHTML() || '';

    this.onDone(html);
    this.preventDone = true;
  };

  onKeyDown: any = (event) => {
    if (event.key === 'Enter') {
      this.finishEditing();

      // Cancelling event
      return true;
    }

    return false;
  };

  onBlur: any = () => {
    if (this.clickedInside) {
      this.clickedInside = false;
      return;
    }

    const { editedChoiceIndex } = this.state;

    if (editedChoiceIndex >= 0) {
      this.commitPendingEdit();
      return;
    }

    this.onAddChoice();
  };

  onClickInside: any = () => {
    this.clickedInside = true;
  };

  render() {
    const {
      choices,
      spellCheck,
      uploadSoundSupport,
      mathMlOptions = {},
      baseInputConfiguration = {},
      responseAreaInputConfiguration = {},
    } = this.props;
    const { respAreaMarkup, toolbarStyle, editedChoiceIndex } = this.state;

    if (!toolbarStyle) {
      return null;
    }

    return (
      <ResponseContainer
        ref={this.containerRef}
        data-inline-dropdown-toolbar=""
        style={{
          ...toolbarStyle,
          backgroundColor: color.dropdownBackground(),
          zIndex: 999,
        }}
        onMouseDown={this.onClickInside}
      >
        <ItemBuilder>
          <RespArea
            ariaLabel={editedChoiceIndex >= 0 ? `Choice ${editedChoiceIndex + 1}` : 'New choice'}
            editorRef={(ref) => {
              if (ref) {
                this.editorRef = ref;
                this.props.editorCallback?.(ref);
              }
            }}
            autoFocus={true}
            autoSave
            toolbarOpts={{
              position: 'top',
              alwaysVisible: false,
              showDone: false,
              doneOn: 'blur',
            }}
            markup={respAreaMarkup}
            onKeyDown={this.onKeyDown}
            languageCharactersProps={[{ language: 'spanish' }, { language: 'special' }]}
            onChange={(respAreaMarkup) => {
              if (this.preventDone) {
                return;
              }

              this.onRespAreaChange(respAreaMarkup);
            }}
            onDone={(val) => {
              if (this.preventDone) {
                this.preventDone = false;
                return;
              }

              this.onDone(val);
            }}
            onBlur={(e) => {
              const isInInsertCharacter = !!(e.relatedTarget && e.relatedTarget.closest('.insert-character-dialog'));
              const isInDoneButton = !!(e.relatedTarget && e.relatedTarget.closest('[aria-label="Done"]'));

              if (e.relatedTarget) {
                this.preventDone = isInInsertCharacter || isInDoneButton;

                if (isInInsertCharacter || isInDoneButton) {
                  this.clickedInside = true;
                }
              }

              this.onBlur();
            }}
            placeholder="Add Choice"
            pluginProps={getPluginProps(responseAreaInputConfiguration?.inputConfiguration, baseInputConfiguration)}
            spellCheck={spellCheck}
            uploadSoundSupport={uploadSoundSupport}
            mathMlOptions={mathMlOptions}
          />
          <ToolbarButton
            onClick={() => editedChoiceIndex >= 0 ? this.finishEditing() : this.onAddChoice()}
            size="small"
            aria-label="Add"
          >
            {editedChoiceIndex >= 0 ? <CheckIcon fontSize="inherit" /> : <AddIcon fontSize="inherit"/>}
          </ToolbarButton>
        </ItemBuilder>

        {choices && (
          <ChoicesHolder>
            {choices.map(({ label, correct }, index) => (
              <MenuItem
                key={index}
                onClick={() => this.onSelectChoice(label, index)}
                onRemoveChoice={() => this.onRemoveChoice(label, index)}
                onEditChoice={() => this.onEditChoice(label, index)}
                value={label}
                correct={correct}
              />
            ))}
          </ChoicesHolder>
        )}
      </ResponseContainer>
    );
  }
}

const StyledRespAreaToolbar = RespAreaToolbar;

export default StyledRespAreaToolbar;
