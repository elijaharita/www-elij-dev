import styles from '@elements/marks/Rule.module.css';

import * as React from 'react';
import * as Utilities from '@common/utilities';

export default function Rule(props) {
  const { className, full, variant, ...rest } = props;

  return <hr {...rest} className={Utilities.classNames(styles.root, variant === 'double' ? styles.double : null, full ? styles.full : null, className)} />;
}
