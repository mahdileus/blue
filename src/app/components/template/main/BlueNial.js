import Link from "next/link";
import { getArticleCover } from "../article/articleUtils";

export function StoryStrip({ posts }) {
  return (
    <nav aria-label="تازه‌های دانش‌نامه" className="container bn-stories">
      {posts.map(post => post?.slug && (
        <Link key={post.slug} href={`/articles/${post.slug}`} title={post.title}>
          <span>
            <img src={getArticleCover(post.cover) || "/bluenial/Group.png"} alt="" loading="lazy" />
          </span>
          <strong className="line-clamp-2 text-sm">{post.title}</strong>
        </Link>
      ))}
    </nav>
  );
}

export function CategoryPosters({ sections }) {
  return (
    <div className="container bn-posters">
      {sections.map(section => (
        <Link key={section.id} href={section.href} className="group">
          <img alt="" loading="lazy" className="motion-safe:transition-transform group-hover:scale-105"
            src={section.products[0]?.image || section.products[0]?.thumbnail || "/bluenial/Group.png"} />
          <strong>{section.title}</strong>
        </Link>
      ))}
    </div>
  );
}
