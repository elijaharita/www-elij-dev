import styles from '@elements/shells/DefaultLayout.module.css';

import * as React from 'react';

import SmallButton from '@elements/marks/SmallButton';
import Head from 'next/head';

export interface PageProps {
  title: string;
  description: string;
  url: string;
  image?: string;
  isNotOpenSourceExample?: boolean;
  children?: React.ReactNode;
}

export default function Page(props: PageProps) {
  const source = `https://github.com/internet-development/nextjs-css-agent-components/blob/main/pages${props.url.replace('https://wireframes.internet.dev', '')}.tsx`;
  const image = props.image ?? 'https://intdev-global.s3.us-west-2.amazonaws.com/template-twitter-summary-large.png';

  return (
    <>
      <Head>
        <title>{props.title}</title>
        <meta httpEquiv="content-language" content="en-us" />
        <meta name="title" content={props.title} />
        <meta name="description" content={props.description} />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />

        <meta property="og:type" content="website" />
        <meta property="og:url" content={props.url} />
        <meta property="og:title" content={props.title} />
        <meta property="og:description" content={props.description} />
        <meta property="og:image" content={image} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:type" content="image/webp" />

        <meta property="twitter:card" content="summary_large_image" />
        <meta property="twitter:url" content={props.url} />
        <meta property="twitter:title" content={props.title} />
        <meta property="twitter:description" content={props.description} />
        <meta property="twitter:image" content={image} />

        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
        <link rel="shortcut icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
      </Head>
      <img className={styles.pixel} src="https://intdev-global.s3.us-west-2.amazonaws.com/template-app-icon.png" alt="" />
      {props.children}
      {!props.isNotOpenSourceExample ? (
        <div className={styles.prompt}>
          This is an open source example. Take the code and remix it! <br />
          <br />
          <SmallButton href={source} target="_blank">
            View source
          </SmallButton>
        </div>
      ) : null}
    </>
  );
}
