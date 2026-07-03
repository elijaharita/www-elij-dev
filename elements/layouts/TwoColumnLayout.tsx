import styles from '@elements/layouts/TwoColumnLayout.module.css';

import * as React from 'react';

export default function TwoColumnLayout(props) {
  return (
    <div className={styles.root}>
      <div className={styles.layout}>
        {props.sidebar ? <div className={styles.left}>{props.sidebar}</div> : null}
        <div className={styles.right}>{props.children}</div>
      </div>
    </div>
  );
}
