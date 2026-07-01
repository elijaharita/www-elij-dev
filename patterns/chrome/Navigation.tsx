import styles from '@patterns/chrome/Navigation.module.css';

import * as React from 'react';
import * as Utilities from '@common/utilities';

import ModalAuthentication from '@patterns/modals/ModalAuthentication';
import ModalNavigationV2 from '@patterns/modals/ModalNavigationV2';

import { useModals } from '@runtime/modals/ModalContext';

export default function Navigation() {
  const modals = useModals();

  return (
    <nav className={styles.root}>
      <section className={styles.left}></section>
      <section className={styles.stretch}></section>
      <section className={styles.right}></section>
    </nav>
  );
}
