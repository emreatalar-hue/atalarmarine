import SafeImg from './SafeImg.js';
import { blogDate, readMinutes } from '@/lib/blog.js';

/** Blog kartı: görsel, kategori, başlık, özet, tarih. img: lib/blog-data.js postImage. */
export default function BlogCard({ post, img, category, h = 'h2' }) {
  const H = h;
  return (
    <li className="bl-card">
      <a className={`bl-img ${img?.product ? 'is-product' : ''}`} href={`/blog/${post.slug}`} tabIndex={-1} aria-hidden="true">
        {img && (img.product ? <SafeImg src={img.src} alt="" width="480" height="320" widths={[240, 400]} sizes="(max-width: 760px) 92vw, 400px" loading="lazy" decoding="async" /> : <img src={img.src} alt="" width="480" height="320" loading="lazy" decoding="async" />)}
      </a>
      <div>
        {category && <p className="bl-cat"><a href={`/blog?kategori=${post.kategori}`}>{category}</a></p>}
        <H><a href={`/blog/${post.slug}`}>{post.baslik}</a></H>
        <p>{post.ozet}</p>
        <p className="bl-meta"><time dateTime={post.tarih}>{blogDate(post.tarih)}</time> · {readMinutes(post)} dakika okuma</p>
      </div>
    </li>
  );
}
