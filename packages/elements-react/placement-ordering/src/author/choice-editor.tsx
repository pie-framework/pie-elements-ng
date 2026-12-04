// @ts-nocheck

import PropTypes from 'prop-types';
import React from 'react';
import { debug } from '@pie-element/shared-vendor';
import { isEqual, shuffle } from '@pie-element/shared-lodash';
import Button from '@mui/material/Button';
import { styled } from '@mui/material/styles';
import { InputContainer as InputContainerImport } from '@pie-lib/render-ui';

function isRenderableReactInteropType(value: any) {
  return (
    typeof value === 'function' ||
    (typeof value === 'object' && value !== null && typeof value.$$typeof === 'symbol')
  );
}

function unwrapReactInteropSymbol(maybeSymbol: any, namedExport?: string) {
  if (!maybeSymbol) return maybeSymbol;
  if (isRenderableReactInteropType(maybeSymbol)) return maybeSymbol;
  if (isRenderableReactInteropType(maybeSymbol.default)) return maybeSymbol.default;
  if (namedExport && isRenderableReactInteropType(maybeSymbol[namedExport])) {
    return maybeSymbol[namedExport];
  }
  if (namedExport && isRenderableReactInteropType(maybeSymbol[namedExport]?.default)) {
    return maybeSymbol[namedExport].default;
  }
  return maybeSymbol;
}
import * as RenderUiNamespace from '@pie-lib/render-ui';
const renderUiNamespaceAny = RenderUiNamespace as any;
const renderUiDefaultMaybe = renderUiNamespaceAny['default'];
const renderUi =
  renderUiDefaultMaybe && typeof renderUiDefaultMaybe === 'object'
    ? renderUiDefaultMaybe
    : renderUiNamespaceAny;
const InputContainer = unwrapReactInteropSymbol(InputContainerImport, 'InputContainer') || unwrapReactInteropSymbol(renderUi.InputContainer, 'InputContainer');
import { AlertDialog } from '@pie-lib/config-ui';

import ChoiceTile from './choice-tile.js';
import type { DeleteDone, ImageHandler } from '@pie-element/shared-configure-events';
import type { ConfigureMathMLProp, EditableHtmlConfigureProp } from '@pie-element/shared-types';
import type { PlacementOrderingValidationErrors } from '../controller/index.js';
import type { Choice, CorrectResponse } from '../types.js';

/** A tile the author drags: a choice, or a slot of the correct order. */
export type AuthorTile = Partial<Choice> & {
  type: 'choice' | 'target';
  draggable: boolean;
  editable: boolean;
  droppable?: boolean;
  index?: number;
};

/** The choices, the correct order being edited, and the tiles built from both. */
export type AuthorOrdering = {
  choices: Choice[];
  /** Has empty slots while the author has not placed every choice */
  response: Array<CorrectResponse | string | undefined>;
  tiles: AuthorTile[];
};

type ChoiceEditorProps = {
  correctResponse?: Array<CorrectResponse | string>;
  choices: Choice[];
  onChange: (choices: Choice[], correctResponse?: AuthorOrdering['response']) => void;
  imageSupport?: {
    add: (handler: ImageHandler) => void;
    delete: (src: string, done: DeleteDone) => void;
  };
  toolbarOpts?: { position: string };
  pluginProps?: EditableHtmlConfigureProp;
  choicesLabel?: string;
  placementArea?: boolean;
  singularChoiceLabel?: string;
  pluralChoiceLabel?: string;
  spellCheck?: boolean;
  maxImageWidth?: number;
  maxImageHeight?: number;
  errors?: PlacementOrderingValidationErrors;
  mathMlOptions?: ConfigureMathMLProp;
  ordering: AuthorOrdering;
};

function findFreeChoiceSlot(choices) {
  let slot = 1;
  const ids = choices.map((c) => c.id);

  while (ids.includes(`c${slot}`)) {
    slot++;
  }

  return slot;
}

const log = debug('@pie-element:placement-ordering:configure:choice-editor');

const StyledControls: any = styled('div')({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
});

const StyledAddButton: any = styled(Button)(({ theme }) => ({
  marginTop: theme.spacing(2.5),
  paddingLeft: theme.spacing(1.5),
  paddingRight: theme.spacing(1.5),
  '& .MuiButton-label': {
    transition: 'opacity 200ms linear',
    '&:hover': {
      opacity: 0.3,
    },
  },
}));

const StyledVTiler: any = styled('div')({
  gridAutoFlow: 'column',
  display: 'grid',
  gridGap: '10px',
  alignItems: 'center',
});

const StyledColumnLabel: any = styled(InputContainer)(({ theme }) => ({
  width: '100%',
  paddingTop: theme.spacing(2),
}));

const ErrorText: any = styled('div')(({ theme }) => ({
  fontSize: theme.typography.fontSize - 2,
  color: theme.palette.error.main,
  paddingTop: theme.spacing(1),
}));

class ChoiceEditor extends React.Component<ChoiceEditorProps> {
  static propTypes = {
    correctResponse: PropTypes.array.isRequired,
    choices: PropTypes.array.isRequired,
    onChange: PropTypes.func.isRequired,
    imageSupport: PropTypes.shape({
      add: PropTypes.func.isRequired,
      delete: PropTypes.func.isRequired,
    }),
    maxImageHeight: PropTypes.object,
    maxImageWidth: PropTypes.object,
    toolbarOpts: PropTypes.object,
    pluginProps: PropTypes.object,
    placementArea: PropTypes.bool,
    singularChoiceLabel: PropTypes.string,
    pluralChoiceLabel: PropTypes.string,
    choicesLabel: PropTypes.string,
    errors: PropTypes.object,
    spellCheck: PropTypes.bool,
  };

  state = { warning: { open: false } };

  constructor(props) {
    super(props);

    this.onChoiceChange = (choice) => {
      const { choices, onChange, correctResponse } = this.props;
      const index = choices.findIndex((c) => c.id === choice.id);

      choices.splice(index, 1, { ...choices[index], label: choice.label });
      onChange(choices, correctResponse);
    };

    this.onDelete = (choice) => {
      const { choices, onChange, correctResponse, choicesLabel } = this.props;

      if (choices && choices.length === 3) {
        this.setState({
          warning: {
            open: true,
            text: `There have to be at least 3 ${choicesLabel}.`,
          },
        });
      } else {
        const updatedChoices = choices.filter((c) => c.id !== choice.id);
        const updatedCorrectResponse = correctResponse.filter((v) => v.id !== choice.id);

        onChange(updatedChoices, updatedCorrectResponse);
      }
    };

    this.addChoice = () => {
      const { choices, correctResponse, onChange, choicesLabel } = this.props;

      if (choices && choices.length === 10) {
        this.setState({
          warning: {
            open: true,
            text: `There can be maximum 10 ${choicesLabel}.`,
          },
        });
      } else {
        const freeId = findFreeChoiceSlot(choices);
        const id = `c${freeId}`;
        const newChoice = { id, label: '' };

        const newCorrectResponse = {
          id,
          /**
           * Note: weights are not configurable in the existing component
           * so we'll want do disable this in the controller and ignore it for now.
           */
          weight: 0,
        };

        const updatedChoices = choices.concat([newChoice]);
        const updatedCorrectResponse = correctResponse.concat([newCorrectResponse]);

        onChange(updatedChoices, updatedCorrectResponse);
      }
    };

    this.shuffleChoices = () => {
      const { onChange, choices, correctResponse, placementArea } = this.props;
      let shuffled = shuffle(choices);

      // if placementArea is disabled, make sure we don't shuffle choices in the correct order
      const shuffledCorrect =
        !placementArea &&
        isEqual(
          shuffled.map((item) => item.id),
          correctResponse.map((item) => item.id),
        );

      if (shuffledCorrect) {
        const shuffledTwice = shuffle(shuffled);

        onChange(shuffledTwice, correctResponse);
      } else {
        onChange(shuffled, correctResponse);
      }
    };
  }

  render() {
    const {
      correctResponse,
      choices,
      imageSupport,
      toolbarOpts,
      pluginProps,
      singularChoiceLabel,
      pluralChoiceLabel,
      choicesLabel,
      spellCheck,
      maxImageWidth,
      maxImageHeight,
      errors,
      mathMlOptions = {},
      ordering,
    } = this.props;
    const { warning } = this.state;
    const { choicesErrors, orderError } = errors || {};

    const vTilerStyle = {
      gridTemplateColumns: 'repeat(2, 1fr)',
      gridTemplateRows: `repeat(${choices.length}, auto)`,
    };

    return (
      <div>
        <StyledVTiler style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
          <StyledColumnLabel label={`Student ${choicesLabel || 'Choices'}`} />
          <StyledColumnLabel label="Correct Order" />
        </StyledVTiler>
        <StyledVTiler style={vTilerStyle}>
          {ordering.tiles.map((choice, index) => (
            <ChoiceTile
              key={`${choice.type}-${choice.id}`}
              choice={choice}
              index={index}
              imageSupport={imageSupport}
              onDelete={this.onDelete.bind(this, choice)}
              onChoiceChange={this.onChoiceChange}
              toolbarOpts={toolbarOpts}
              pluginProps={pluginProps}
              choices={choices}
              choicesLabel={choicesLabel}
              spellCheck={spellCheck}
              maxImageWidth={maxImageWidth}
              maxImageHeight={maxImageHeight}
              error={choicesErrors?.[choice.id] || (orderError && ' ') || null}
              mathMlOptions={mathMlOptions}
            />
          ))}
        </StyledVTiler>
        {orderError && <ErrorText>{orderError}</ErrorText>}
        <StyledControls>
          <StyledAddButton onClick={this.shuffleChoices} size="small" variant="contained">
            {`SHUFFLE ${pluralChoiceLabel}`.toUpperCase()}
          </StyledAddButton>

          <StyledAddButton onClick={this.addChoice} size="small" variant="contained">
            {`ADD ${singularChoiceLabel}`.toUpperCase()}
          </StyledAddButton>
        </StyledControls>
        <AlertDialog
          open={warning.open}
          title="Warning"
          text={warning.text}
          onConfirm={() => this.setState({ warning: { open: false } })}
        />
      </div>
    );
  }
}

export default ChoiceEditor;
