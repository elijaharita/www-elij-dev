import styles from './PostPreview.module.css';

import * as React from 'react';

import type { BlogPostPreview } from '@common/posts';
import SectionWithAside from '@elements/sections/SectionWithAside';
import Stack from '@elements/layouts/Stack';
import { P } from '@elements/type';

export default function PostPreview(props: { post: BlogPostPreview }) {
  const previewImage = props.post.previewImage ? <img className={styles.previewImage} src={props.post.previewImage.src} alt={props.post.previewImage.alt} /> : null;

  return (
    <article className={styles.root}>
      <SectionWithAside aside={previewImage}>
        <a href={`/${props.post.slug || props.post.id}`} className={styles.link}>
          <Stack gap={3}>
            <P>
              <span className={styles.title}>{props.post.title}</span>
            </P>
            {props.post.snippet ? <P>{props.post.snippet} [read&nbsp;more]</P> : null}
          </Stack>
        </a>
      </SectionWithAside>
    </article>
  );
}
