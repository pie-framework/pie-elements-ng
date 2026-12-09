// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import { get } from '@pie-element/shared-lodash';
import { styled } from '@mui/material/styles';
import { renderMath } from '@pie-element/shared-math-rendering-mathjax';
import { MARK_TAGS } from './serialization.js';
import { sanitizeModelHtml } from '@pie-element/shared-utils';

const Paragraph: any = styled('div')(({ theme }) => ({
  paddingTop: theme.spacing(0.5),
  paddingBottom: theme.spacing(0.5),
}));

const Spacer: any = styled('span')(() => ({
  display: 'inline-block',
  width: '.75em',
}));

// Between blanks written with nothing between them: a third of a spacer, which keeps their
// borders apart while the run still reads as one word (PIE-1558).
const BlankGap: any = styled('span')(() => ({
  display: 'inline-block',
  width: '.25em',
}));

const restrictWhitespaceTypes = ['tbody', 'tr'];

const addText = (parentNode, text) => {
  const isWhitespace = text.trim() === '';
  const parentType = parentNode && parentNode.type;

  if (isWhitespace && restrictWhitespaceTypes.includes(parentType)) {
    return undefined;
  } else {
    return text;
  }
};

const isBlank = (n) => n?.data?.dataset?.component === 'blank';

const getMark = (n) => {
  const mark = n.leaves.find((leave) => get(leave, 'marks', []).length);

  if (mark) {
    return mark.marks;
  }

  return null;
};

export const renderChildren = (layout, value, onChange, rootRenderChildren, parentNode, elementType) => {
  if (!value) {
    return null;
  }

  const children = [];

  (layout.nodes || []).forEach((n, index) => {
    const key = n.type ? `${n.type}-${index}` : `${index}`;

    if (n.isMath) {
      children.push(
        <span
          dangerouslySetInnerHTML={{
            __html: sanitizeModelHtml(`<math displaystyle="true">${n.nodes[0].innerHTML}</math>`),
          }}
        />,
      );
      return children;
    }

    if (rootRenderChildren) {
      const c = rootRenderChildren(n, value, onChange);
      if (c) {
        // A table cell's padding already separates its blank; spacers there push apart
        // items that lay out one letter tile per cell (PD-4704).
        const isSpacedBlank = isBlank(n) && parentNode?.type !== 'td';
        // Blanks written with nothing between them, such as drop zones that spell a word one
        // letter each, sit close: one narrow gap between them instead of a spacer on each side.
        const nodes = layout.nodes;

        if (isSpacedBlank && !isBlank(nodes[index - 1])) {
          children.push(<Spacer key={`spacer-${index}-before`} />);
        }

        children.push(c);

        if (isSpacedBlank) {
          children.push(
            isBlank(nodes[index + 1]) ? (
              <BlankGap key={`blank-gap-${index}`} />
            ) : (
              <Spacer key={`spacer-${index}-after`} />
            ),
          );
        }
        return;
      }
    }

    if (n.object === 'text') {
      const content = n.leaves.reduce((acc, l) => {
        const t = l.text;
        const extraText = addText(parentNode, t);
        return extraText ? acc + extraText : acc;
      }, '');
      const marks = getMark(n);

      if (marks?.length > 0) {
        const tagsToWrap = marks
          .map((mark) => Object.keys(MARK_TAGS).find((markKey) => MARK_TAGS[markKey] === mark.type))
          .filter(Boolean);

        if (tagsToWrap.length > 0) {
          // nest from the inside out so the first mark ends up as the outermost tag: <b><em>content</em></b>
          children.push(
            tagsToWrap.reduceRight((acc, Tag, tagIndex) => <Tag key={`${key}-${Tag}-${tagIndex}`}>{acc}</Tag>, content),
          );
        } else {
          children.push(content);
        }
      } else if (content.length > 0) {
        children.push(content);
      }
    } else {
      const subNodes = renderChildren(n, value, onChange, rootRenderChildren, n, elementType);
      if (n.type === 'p' || n.type === 'paragraph') {
        children.push(<Paragraph key={key}>{subNodes}</Paragraph>);
      } else {
        const Tag = n.type;
        if (n.nodes && n.nodes.length > 0) {
          children.push(
            <Tag key={key} {...n.data.attributes}>
              {subNodes}
            </Tag>,
          );
        } else {
          children.push(<Tag key={key} {...n.data.attributes} />);
        }
      }
    }
  });
  return children;
};

const MaskContainer: any = styled('div')(() => ({
  display: 'initial',
  // Beside drag-in-the-blank's choices the container is a flex item, whose default `min-width: auto`
  // holds it at its content's width: an authored table then pushed the choices out of a narrow column
  // and measured as fitting, so its scroll wrapper never scrolled (PIE-1773). Inline it has no effect.
  minWidth: 0,
  '&:not(.MathJax) table': {
    borderCollapse: 'collapse',
  },
  // align table content to left as per STAR requirement PD-3687
  '&:not(.MathJax) table td, &:not(.MathJax) table th': {
    padding: '8px 12px',
    textAlign: 'left',
  },
}));

/**
 * Renders a layout that uses the slate.js Value model structure.
 */
export default class Mask extends React.Component {
  constructor(props) {
    super(props);
    this.internalContainerRef = React.createRef();
  }

  static propTypes = {
    renderChildren: PropTypes.func,
    layout: PropTypes.object,
    value: PropTypes.object,
    onChange: PropTypes.func,
    elementType: PropTypes.string,
    containerRef: PropTypes.oneOfType([PropTypes.func, PropTypes.shape({ current: PropTypes.instanceOf(Element) })]),
  };

  componentDidMount() {
    const containerRef = this.props.containerRef || this.internalContainerRef;
    if (containerRef.current && typeof renderMath === 'function') {
      renderMath(containerRef.current);
    }
  }

  handleChange: any = (id, value) => {
    const data = { ...this.props.value, [id]: value };
    this.props.onChange(data);
  };

  render() {
    const { value, layout, elementType, containerRef } = this.props;
    const children = renderChildren(layout, value, this.handleChange, this.props.renderChildren, null, elementType);
    const ref = containerRef || this.internalContainerRef;

    return <MaskContainer ref={ref}>{children}</MaskContainer>;
  }
}
