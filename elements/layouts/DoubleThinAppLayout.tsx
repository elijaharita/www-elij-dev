import styles from '@elements/layouts/DoubleThinAppLayout.module.css';

import * as React from 'react';

export default function DoubleThinAppLayout(props) {
  return (
    <div className={styles.root} style={props.style}>
      <div className={styles.column} style={props.leftStyle}>
        {props.left}
      </div>
      <div className={styles.column} style={props.rightStyle}>
        {props.right}
      </div>
    </div>
  );
}
