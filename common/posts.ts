import * as Constants from '@common/constants';
import * as Utilities from '@common/utilities';

export const BLOG_USERNAME = 'eli';

const POST_TYPE = 'TXT_DEV';
const REQUEST_HEADERS = {
  Accept: 'application/json',
  'Content-Type': 'application/json',
};

export type PostSlateNode = {
  type?: string;
  text?: string;
  url?: string;
  src?: string;
  alt?: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  code?: boolean;
  children?: PostSlateNode[];
};

export type BlogPost = {
  id: string;
  slug: string | null;
  title: string;
  description: string;
  snippet: string;
  createdAt: string;
  updatedAt: string;
  createdAtLabel: string;
  updatedAtLabel: string;
  editorContent: {
    children: PostSlateNode[];
  };
  previewImage: BlogPostPreviewImage | null;
};

export type BlogPostPreviewImage = {
  src: string;
  alt: string;
};

export type BlogPostPreview = Pick<BlogPost, 'id' | 'slug' | 'title' | 'description' | 'snippet' | 'createdAt' | 'updatedAt' | 'createdAtLabel' | 'updatedAtLabel' | 'previewImage'>;

export function getBlogPostPath(post: Pick<BlogPost, 'id' | 'slug'>): string {
  return post.slug || post.id;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function readOptionalString(value: unknown): string | null {
  const string = readString(value);
  return Utilities.isEmpty(string) ? null : string;
}

function normalizePostNode(value: unknown): PostSlateNode | null {
  if (!isRecord(value)) return null;

  const children = Array.isArray(value.children) ? value.children.map(normalizePostNode).filter((node): node is PostSlateNode => Boolean(node)) : undefined;
  const node: PostSlateNode = {};
  const type = readString(value.type);
  const text = readString(value.text);
  const url = readString(value.url);
  const src = readString(value.src);
  const alt = readString(value.alt);

  if (!Utilities.isEmpty(type)) node.type = type;
  if (typeof value.text === 'string') node.text = text;
  if (!Utilities.isEmpty(url)) node.url = url;
  if (!Utilities.isEmpty(src)) node.src = src;
  if (!Utilities.isEmpty(alt)) node.alt = alt;
  if (value.bold === true) node.bold = true;
  if (value.italic === true) node.italic = true;
  if (value.underline === true) node.underline = true;
  if (value.code === true) node.code = true;
  if (children) node.children = children;

  if (!node.type && node.text === undefined && !node.children) return null;

  return node;
}

function normalizePostChildren(value: unknown): PostSlateNode[] {
  if (!Array.isArray(value)) {
    return [{ type: 'paragraph', children: [{ text: '' }] }];
  }

  const children = value.map(normalizePostNode).filter((node): node is PostSlateNode => Boolean(node));
  return children.length ? children : [{ type: 'paragraph', children: [{ text: '' }] }];
}

function getPostNodeText(node: PostSlateNode): string {
  if (node.text !== undefined) return node.text;
  if (!node.children) return '';
  return node.children.map(getPostNodeText).join('');
}

export function getPostTextFromNodes(nodes: PostSlateNode[]): string {
  return nodes
    .map(getPostNodeText)
    .filter((text) => !Utilities.isEmpty(text))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getPostPreviewImageFromNode(node: PostSlateNode): BlogPostPreviewImage | null {
  if (node.type === 'image') {
    const src = node.src || node.url || '';

    if (!Utilities.isEmpty(src)) {
      return {
        src,
        alt: node.alt || '',
      };
    }
  }

  if (!node.children) return null;

  for (const child of node.children) {
    const image = getPostPreviewImageFromNode(child);
    if (image) return image;
  }

  return null;
}

function getPostPreviewImageFromNodes(nodes: PostSlateNode[]): BlogPostPreviewImage | null {
  for (const node of nodes) {
    const image = getPostPreviewImageFromNode(node);
    if (image) return image;
  }

  return null;
}

function normalizeBlogPost(value: unknown): BlogPost | null {
  if (!isRecord(value)) return null;

  const id = readString(value.id);
  const type = readString(value.type);
  const data = isRecord(value.data) ? value.data : null;
  if (Utilities.isEmpty(id) || type !== POST_TYPE || !data || data.public !== true) return null;

  const editorContent = isRecord(data.editorContent) ? data.editorContent : null;
  const children = normalizePostChildren(editorContent?.children);
  const title = readString(data.title) || 'Untitled';
  const description = readString(data.description) || readString(data.subtitle);
  const createdAt = readString(value.created_at);
  const updatedAt = readString(value.updated_at);
  const text = getPostTextFromNodes(children) || description;

  return {
    id,
    slug: readOptionalString(value.slug),
    title,
    description,
    snippet: Utilities.elide(text, 180, ''),
    createdAt,
    updatedAt,
    createdAtLabel: createdAt ? Utilities.toDateISOString(createdAt) : '',
    updatedAtLabel: updatedAt ? Utilities.toDateISOString(updatedAt) : '',
    editorContent: {
      children,
    },
    previewImage: getPostPreviewImageFromNodes(children),
  };
}

function toBlogPostPreview(post: BlogPost): BlogPostPreview {
  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    description: post.description,
    snippet: post.snippet,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
    createdAtLabel: post.createdAtLabel,
    updatedAtLabel: post.updatedAtLabel,
    previewImage: post.previewImage,
  };
}

async function fetchJson(route: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(route, init);
  if (!response.ok) return null;
  return response.json();
}

async function fetchBlogPosts(): Promise<BlogPost[]> {
  'use cache';

  try {
    const result = await fetchJson(`${Constants.API}/posts`, {
      method: 'POST',
      headers: REQUEST_HEADERS,
      body: JSON.stringify({
        type: POST_TYPE,
        username: BLOG_USERNAME,
        orderBy: { column: 'created_at', value: 'desc' },
      }),
    });

    if (!isRecord(result) || !Array.isArray(result.data)) return [];

    return result.data.map(normalizeBlogPost).filter((post): post is BlogPost => Boolean(post));
  } catch {
    return [];
  }
}

export async function getBlogPosts(): Promise<BlogPost[]> {
  return fetchBlogPosts();
}

export async function getBlogPostPreviews(): Promise<BlogPostPreview[]> {
  const posts = await getBlogPosts();
  return posts.map(toBlogPostPreview);
}

export async function getBlogPostByPath(path: string): Promise<BlogPost | null> {
  if (Utilities.isEmpty(path)) return null;

  const posts = await getBlogPosts();
  return posts.find((post) => getBlogPostPath(post) === path) ?? null;
}
