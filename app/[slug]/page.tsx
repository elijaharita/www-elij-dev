import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import * as Posts from '@common/posts';
import ThinAppLayout from '@elements/layouts/ThinAppLayout';
import PostArticle from '@components/PostArticle';

const defaultDescription = 'Writing by Elijah Seed-Arita.';
const image = 'https://www.elij.dev/opengraph-image.webp';

async function getPostFromParams(params) {
  const { slug } = await params;
  if (typeof slug !== 'string') return null;
  return Posts.getBlogPostByPath(slug);
}

export async function generateStaticParams() {
  const posts = await Posts.getBlogPosts();

  return posts.map((post) => ({
    slug: Posts.getBlogPostPath(post),
  }));
}

export async function generateMetadata(props): Promise<Metadata> {
  const post = await getPostFromParams(props.params);
  if (!post) {
    return {
      title: defaultDescription,
      description: defaultDescription,
    };
  }

  const title = post.title.toLowerCase();
  const description = post.description || post.snippet || defaultDescription;
  const url = `https://www.elij.dev/${Posts.getBlogPostPath(post)}`;

  return {
    title,
    description,
    openGraph: {
      type: 'website',
      url,
      title,
      description,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          type: 'image/webp',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
  };
}

export default async function BlogPostPage(props) {
  const post = await getPostFromParams(props.params);
  if (!post) notFound();

  return (
    <ThinAppLayout>
      <PostArticle post={post} />
    </ThinAppLayout>
  );
}
