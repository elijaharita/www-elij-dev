import * as React from 'react';

import type { BlogPostPreview } from '@common/posts';
import { SubText, Title } from '@elements/type';

export default function PostPreview(props: { post: BlogPostPreview }) {
  return (
    <article>
      <a href={`/${props.post.id}`}>
        <Title>{props.post.title}</Title>
      </a>
      {props.post.snippet ? <SubText>{props.post.snippet}</SubText> : null}
    </article>
  );
}
