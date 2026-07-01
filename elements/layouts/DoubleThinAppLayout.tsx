import styles from '@elements/layouts/DoubleThinAppLayout.module.css';

import * as React from 'react';

export default function DoubleThinAppLayout(props) {
  const right = props.right ?? props.children;

  return (
    <div className={styles.root} style={props.style}>
      <div className={styles.column} style={props.leftStyle}>
        {props.left}
      </div>
      <div className={styles.column} style={props.rightStyle}>
        {right}
      </div>
    </div>
  );
}
