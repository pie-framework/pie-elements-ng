// @ts-nocheck

import React from 'react';
import { styled } from '@mui/material/styles';
import PropTypes from 'prop-types';
import { MUI_ROOT_CLASS, PieMuiProvider } from './mui-theme.js';
import { createUniqueId } from './unique-id.js';

const StyledContainer: any = styled('div')({
  // need this because some browsers set their own style on table
  '& table, th, td': {
    fontSize: 'inherit' /* Ensure table elements inherit font size */,
  },
});

class UiLayout extends React.Component {
  static propTypes = {
    className: PropTypes.string,
    children: PropTypes.array,
    extraCSSRules: PropTypes.shape({
      names: PropTypes.arrayOf(PropTypes.string),
      rules: PropTypes.string,
    }),
    fontSizeFactor: PropTypes.number,
    // The container element, for callers that need the layout's DOM node. It replaces
    // ReactDOM.findDOMNode, which React 19 removes and which returned the extraCSSRules <style>
    // whenever rules were set.
    containerRef: PropTypes.oneOfType([PropTypes.func, PropTypes.object]),
  };

  static defaultProps = {
    extraCSSRules: {},
    fontSizeFactor: 1,
  };

  // Every layout carries `extraCSSRules`, so the authored rules nest under a class only this layout
  // carries; one class keeps the specificity `.extraCSSRules` gave them. `extraCSSRules` stays as a
  // hook for authored CSS.
  scopeClass = createUniqueId('extra-css-rules');

  // The root, which the MUI theme's portals render into.
  rootRef = React.createRef();

  // Stable, so React does not detach and reattach the refs on every render.
  setContainer: any = (node) => {
    const { containerRef } = this.props;

    this.rootRef.current = node;

    if (typeof containerRef === 'function') {
      containerRef(node);
    } else if (containerRef) {
      containerRef.current = node;
    }
  };

  computeStyle(fontSizeFactor) {
    const getFontSize = (element) => parseFloat(getComputedStyle(element).fontSize);

    const rootFontSize = getFontSize(document.documentElement);
    const bodyFontSize = getFontSize(document.body);
    const effectiveFontSize = Math.max(rootFontSize, bodyFontSize);

    // Handle null, undefined, or invalid values by defaulting to 1
    const factor = fontSizeFactor != null && typeof fontSizeFactor === 'number' ? fontSizeFactor : 1;
    return factor !== 1 ? { fontSize: `${effectiveFontSize * factor}px` } : null;
  }

  render() {
    const { children, className, fontSizeFactor, containerRef, ...rest } = this.props;

    const { extraCSSRules, ...restProps } = rest;
    const style = this.computeStyle(fontSizeFactor);
    const classes = [className, 'extraCSSRules', this.scopeClass, MUI_ROOT_CLASS].filter(Boolean).join(' ');

    return (
      <PieMuiProvider containerRef={this.rootRef} containerClass={this.scopeClass}>
        {extraCSSRules?.rules ? (
          <style dangerouslySetInnerHTML={{ __html: `.${this.scopeClass} { ${extraCSSRules.rules} }` }} />
        ) : null}

        <StyledContainer ref={this.setContainer} className={classes} {...restProps} {...(style && { style })}>
          {children}
        </StyledContainer>
      </PieMuiProvider>
    );
  }
}

export default UiLayout;
