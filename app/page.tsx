import type { Metadata } from 'next';

import * as Posts from '@common/posts';
import HomePageClient from './HomePageClient';

const title = "elijah's website";
const description = 'The personal blog of Elijah Seed-Arita.';
const url = 'https://www.elij.dev';
const image = 'https://www.elij.dev/opengraph-image.webp';

export const metadata: Metadata = {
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

export default async function HomePage() {
  const posts = await Posts.getBlogPostPreviews();

  return <HomePageClient posts={posts} />;
}
