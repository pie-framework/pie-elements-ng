// @ts-nocheck

import React from 'react';
import Measure, { withContentRect } from 'react-measure';
import PropTypes from 'prop-types';
import { createUniqueId, MUI_ROOT_CLASS, PieMuiProvider } from '@pie-lib/render-ui';
import LayoutContents from './layout-contents.js';
import SettingsBox from './settings-box.js';

class MeasuredConfigLayout extends React.Component {
  static propTypes = {
    children: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.element), PropTypes.element]),
    className: PropTypes.string,
    dimensions: PropTypes.object,
    settings: PropTypes.element,
    sidePanelMinWidth: PropTypes.number,
    hideSettings: PropTypes.bool,
    extraCSSRules: PropTypes.shape({
      names: PropTypes.arrayOf(PropTypes.string),
      rules: PropTypes.string,
    }),
    // The container element, for callers that need the layout's DOM node in place of
    // ReactDOM.findDOMNode, which React 19 removes.
    containerRef: PropTypes.oneOfType([PropTypes.func, PropTypes.object]),
  };

  static defaultProps = {
    sidePanelMinWidth: 1135,
    hideSettings: false,
    dimensions: {},
  };

  constructor(...props) {
    super(...props);
    this.state = { layoutMode: undefined };
  }

  // Scoped as in `UiLayout`: the rules nest under a class only this layout carries.
  scopeClass = createUniqueId('extra-css-rules');

  // The root, which the MUI theme's portals render into.
  rootRef = React.createRef();

  // Stable, so React does not detach and reattach the refs on every render.
  setContainer: any = (node) => {
    const { containerRef } = this.props;

    this.rootRef.current = node;
    this.measureRef?.(node);

    if (typeof containerRef === 'function') {
      containerRef(node);
    } else if (containerRef) {
      containerRef.current = node;
    }
  };

  onResize: any = (contentRect) => {
    const { bounds } = contentRect;
    const { sidePanelMinWidth, dimensions } = this.props;
    const { maxWidth } = dimensions || {};

    const layoutMode =
      bounds.width > sidePanelMinWidth && (maxWidth ? maxWidth > sidePanelMinWidth : true) ? 'inline' : 'tabbed';

    // Only update state (and cause a re-render) if the computed layoutMode changed.
    if (layoutMode !== this.state.layoutMode) {
      this.setState({ layoutMode });
    }
  };

  render() {
    return (
      <PieMuiProvider containerRef={this.rootRef} containerClass={this.scopeClass}>
        <Measure bounds onResize={this.onResize}>
          {({ measureRef }) => {
            this.measureRef = measureRef;
            const { children, settings, hideSettings, dimensions, extraCSSRules } = this.props;
            const { layoutMode } = this.state;

            const settingsPanel =
              layoutMode === 'inline' ? <SettingsBox className="settings-box">{settings}</SettingsBox> : settings;
            const secondaryContent = hideSettings ? null : settingsPanel;
            const finalClass = `main-container extraCSSRules ${this.scopeClass} ${MUI_ROOT_CLASS}`;

            return (
              <div ref={this.setContainer} className={finalClass}>
                {extraCSSRules?.rules ? (
                  <style dangerouslySetInnerHTML={{ __html: `.${this.scopeClass} { ${extraCSSRules.rules} }` }} />
                ) : null}

                <LayoutContents mode={layoutMode} secondary={secondaryContent} dimensions={dimensions}>
                  {children}
                </LayoutContents>
              </div>
            );
          }}
        </Measure>
      </PieMuiProvider>
    );
  }
}

const ConfigLayout = withContentRect('bounds')(MeasuredConfigLayout);

export default ConfigLayout;
