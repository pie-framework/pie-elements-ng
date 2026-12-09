// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import Mask from './mask.js';
import componentize from './componentize.js';
import { deserialize } from './serialization.js';
import { sanitizeModelHtml } from '@pie-element/shared-utils';
import { catalogs } from './i18n/index.js';

export const buildLayoutFromMarkup = (markup, type) => {
  const { markup: processed } = componentize(markup, type);
  const value = deserialize(sanitizeModelHtml(processed));
  return value.document;
};

export const withMask = (type, renderChildren) => {
  return class WithMask extends React.Component {
    static propTypes = {
      /**
       * At the start we'll probably work with markup
       */
      markup: PropTypes.string,
      /**
       * Once we start authoring, it may make sense for use to us layout, which will be a simple js object that maps to `slate.Value`.
       */
      layout: PropTypes.object,
      value: PropTypes.object,
      onChange: PropTypes.func,
      customMarkMarkupComponent: PropTypes.func,
      elementType: PropTypes.string,
      language: PropTypes.string,
    };

    constructor(props) {
      super(props);
      this.containerRef = React.createRef();
    }

    componentDidUpdate(prevProps) {
      if (this.props.markup !== prevProps.markup) {
        const domNode = this.containerRef.current;
        const mathElements = domNode && domNode.querySelectorAll('[data-latex][data-math-handled="true"]');

        // Clean up for fresh MathJax processing
        (mathElements || []).forEach((el) => {
          // Remove the MathJax container to allow for clean updates
          const mjxContainer = el.querySelector('mjx-container');

          if (mjxContainer) {
            el.removeChild(mjxContainer);
          }

          // Restore the raw LaTeX as text, ensuring it is reprocessed correctly
          const latexCode = el.getAttribute('data-raw');
          el.textContent = latexCode;

          // Remove the attribute to signal that MathJax should reprocess this element
          el.removeAttribute('data-math-handled');
        });
      }
    }

    /** Re-renders once the language's catalog lands, for an element that did not preload it. */
    relabel = () => this.forceUpdate();

    render() {
      const { markup, layout, value, onChange, elementType, language, containerStyle } = this.props;
      // Starts the language's load; the renderers below read the catalog synchronously.
      catalogs.forLocale(language, this.relabel);

      const maskLayout = layout ? layout : buildLayoutFromMarkup(markup, type);
      return (
        <Mask
          containerRef={this.containerRef}
          containerStyle={containerStyle}
          elementType={elementType}
          layout={maskLayout}
          value={value}
          onChange={onChange}
          renderChildren={renderChildren(this.props)}
        />
      );
    }
  };
};
