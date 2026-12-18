// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import { sanitizeModelHtml } from '@pie-element/shared-utils';

class StaticHTMLSpan extends React.PureComponent {
  shouldComponentUpdate() {
    return false;
  }

  render() {
    const { html, className, ...attributes } = this.props;

    return (
      <span
        {...attributes}
        className={className}
        dangerouslySetInnerHTML={{ __html: sanitizeModelHtml(html) }}
      />
    );
  }
}

StaticHTMLSpan.propTypes = {
  html: PropTypes.string.isRequired,
  className: PropTypes.string,
};

StaticHTMLSpan.defaultProps = {
  className: '',
};

export default StaticHTMLSpan;
