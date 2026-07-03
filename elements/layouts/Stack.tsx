import styles from '@elements/layouts/Stack.module.css';

import * as React from 'react';
import * as Utilities from '@common/utilities';

const directionClassNames = {
  horizontal: styles.horizontal,
  vertical: styles.vertical,
};

const gapClassNames = {
  0: styles.gap0,
  1: styles.gap1,
  2: styles.gap2,
  3: styles.gap3,
  4: styles.gap4,
  5: styles.gap5,
  6: styles.gap6,
  7: styles.gap7,
  8: styles.gap8,
  9: styles.gap9,
  10: styles.gap10,
  11: styles.gap11,
  12: styles.gap12,
};

const alignClassNames = {
  start: styles.alignStart,
  center: styles.alignCenter,
  end: styles.alignEnd,
  stretch: styles.alignStretch,
  baseline: styles.alignBaseline,
};

const justifyClassNames = {
  start: styles.justifyStart,
  center: styles.justifyCenter,
  end: styles.justifyEnd,
  between: styles.justifyBetween,
};

export default function Stack(props) {
  const { align, as: Component = 'div', children, className, direction: directionName, gap: gapSize, justify, wrap, ...rest } = props;

  const direction = directionClassNames[directionName] || directionClassNames.vertical;
  const gap = gapClassNames[gapSize] || gapClassNames[0];

  return (
    <Component {...rest} className={Utilities.classNames(styles.root, direction, gap, alignClassNames[align], justifyClassNames[justify], wrap ? styles.wrap : null, className)}>
      {children}
    </Component>
  );
}
