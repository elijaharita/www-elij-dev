import styles from '@elements/sections/SectionWithAside.module.css';

import * as React from 'react';

export default function SectionWithAside(props) {
  return (
    <section className={styles.root} style={props.style}>
      <aside className={styles.aside} style={props.asideStyle}>
        {props.aside}
      </aside>
      <div className={styles.content} style={props.contentStyle}>
        {props.children}
      </div>
    </section>
  );
}
