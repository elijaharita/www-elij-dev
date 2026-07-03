import styles from './PostPreview.module.css';

import * as React from 'react';

import type { BlogPostPreview } from '@common/posts';
import { P, SubText, Title } from '@elements/type';
import Stack from '@root/elements/layouts/Stack';

export default function PostPreview(props: { post: BlogPostPreview }) {
  return (
    <article>
      <a href={`/${props.post.id}`} className={styles.root}>
        <Stack gap={3}>
          <P>
            <span className={styles.title}>{props.post.title}</span>
          </P>
          {props.post.snippet ? <P>{props.post.snippet} [read&nbsp;more]</P> : null}
        </Stack>
      </a>
    </article>
  );
}
