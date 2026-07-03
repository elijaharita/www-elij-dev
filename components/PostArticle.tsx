import * as React from 'react';

import type { BlogPost, PostSlateNode } from '@common/posts';
import ImageBlock from '@elements/visuals/ImageBlock';
import { H1, P, Text, Title } from '@elements/type';
import Stack from '@root/elements/layouts/Stack';
import Rule from '@root/elements/marks/Rule';

function renderPostInline(node: PostSlateNode, key: React.Key): React.ReactNode {
  if (node.type === 'link' && node.url) {
    return (
      <a key={key} href={node.url}>
        {node.children?.map((child, index) => renderPostInline(child, index))}
      </a>
    );
  }

  if (node.text !== undefined) {
    let children: React.ReactNode = node.text;

    if (node.code) children = <code>{children}</code>;
    if (node.bold) children = <strong>{children}</strong>;
    if (node.italic) children = <em>{children}</em>;
    if (node.underline) children = <u>{children}</u>;

    return <React.Fragment key={key}>{children}</React.Fragment>;
  }

  return <React.Fragment key={key}>{node.children?.map((child, index) => renderPostInline(child, index))}</React.Fragment>;
}

function renderPostInlines(nodes: PostSlateNode[] | undefined): React.ReactNode {
  return nodes?.map((node, index) => renderPostInline(node, index));
}

function renderPostBlock(node: PostSlateNode, key: React.Key): React.ReactNode {
  switch (node.type) {
    case 'heading-one':
      return <Title key={key}>{renderPostInlines(node.children)}</Title>;
    case 'heading-two':
      return <Text key={key}>{renderPostInlines(node.children)}</Text>;
    case 'block-quote':
      return (
        <blockquote key={key}>
          <P>{renderPostInlines(node.children)}</P>
        </blockquote>
      );
    case 'bulleted-list':
      return <ul key={key}>{node.children?.map((child, index) => renderPostBlock(child, index))}</ul>;
    case 'numbered-list':
      return <ol key={key}>{node.children?.map((child, index) => renderPostBlock(child, index))}</ol>;
    case 'list-item':
      return <li key={key}>{renderPostInlines(node.children)}</li>;
    case 'image': {
      const src = node.src || node.url;
      if (!src) return null;
      return (
        <ImageBlock key={key}>
          <img src={src} alt={node.alt || ''} />
        </ImageBlock>
      );
    }
    case 'video': {
      const src = node.src || node.url;
      if (!src) return null;
      return <video key={key} src={src} controls />;
    }
    case 'paragraph':
    default:
      return <P key={key}>{renderPostInlines(node.children)}</P>;
  }
}

export default function PostArticle(props: { post: BlogPost }) {
  return (
    <Stack gap={7}>
      <Stack gap={5}>
        <P href="/">&lt; back</P>
        <Stack>
          <H1 style={{ textTransform: 'lowercase' }}>{props.post.title}</H1>
          {props.post.createdAtLabel ? <P style={{ textTransform: 'lowercase' }}>{props.post.createdAtLabel}</P> : null}
        </Stack>
      </Stack>
      <Rule variant="double" />
      <Stack gap={4}>
        {props.post.description ? <P>{props.post.description}</P> : null}
        {props.post.editorContent.children.map((node, index) => (
          <React.Fragment key={index}>{renderPostBlock(node, index)}</React.Fragment>
        ))}
      </Stack>
    </Stack>
  );
}
