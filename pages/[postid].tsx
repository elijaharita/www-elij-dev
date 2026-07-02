import * as React from 'react';

import * as Posts from '@common/posts';
import AppLayout from '@elements/layouts/AppLayout';
import Page from '@patterns/chrome/Page';
import PostArticle from '@components/PostArticle';

function BlogPostPage(props) {
  const description = props.post?.description || props.post?.snippet || 'Writing by Elijah Seed-Arita.';

  return (
    <Page title={props.post.title} description={description} url={`https://www.elij.dev/${props.post.id}`} image="https://www.elij.dev/opengraph-image.webp" isNotOpenSourceExample>
      <AppLayout>
        <PostArticle post={props.post} />
      </AppLayout>
    </Page>
  );
}

export async function getStaticPaths() {
  const posts = await Posts.getBlogPostPreviews();

  return {
    paths: posts.map((post) => ({ params: { postid: post.id } })),
    fallback: false,
  };
}

export async function getStaticProps(context) {
  const postid = context.params?.postid;
  if (typeof postid !== 'string') {
    return { notFound: true };
  }

  const post = await Posts.getBlogPostById(postid);
  if (!post) {
    return { notFound: true };
  }

  return {
    props: {
      post,
    },
  };
}

export default BlogPostPage;
