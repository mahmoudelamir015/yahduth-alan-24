import type { ReactNode } from "react";
import { VideoPlayer } from "@/components/news/video-player";

interface Node { type?: string; text?: string; attrs?: { level?: number; src?: string; url?: string; title?: string }; content?: Node[] }
function text(nodes?: Node[]): string { return nodes?.map((node) => node.text ?? text(node.content)).join("") ?? ""; }

/**
 * محتوى المقال (TipTap JSON).
 *
 * adSlot: مكان إعلان الموقع العام (in_article) — بيتحط بعد الفقرة التانية أو
 * التالتة (adAfterParagraph) زي ما هو مطلوب في إدارة الإعلانات. لو المقال
 * فقراته أقل من كده، الإعلان بيظهر بعد آخر فقرة.
 */
export function ArticleContent({ value, adSlot, adAfterParagraph = 2 }: { value: unknown; adSlot?: ReactNode; adAfterParagraph?: number }) {
  const nodes = Array.isArray(value) ? (value as Node[]) : [];
  const output: ReactNode[] = [];
  let paragraphs = 0;
  let adPlaced = false;

  const placeAd = () => {
    if (!adSlot || adPlaced) return;
    adPlaced = true;
    output.push(
      <div key="article-ad" className="my-6">
        {adSlot}
      </div>,
    );
  };

  nodes.forEach((node, index) => {
    const content = text(node.content);
    const videoUrl = node.attrs?.url ?? node.attrs?.src;
    if (node.type === "video" && videoUrl) {
      output.push(<VideoPlayer key={index} url={videoUrl} title={node.attrs?.title} />);
      return;
    }
    if (node.type === "heading") {
      const Tag = node.attrs?.level === 3 ? "h3" : "h2";
      output.push(<Tag key={index}>{content}</Tag>);
      return;
    }
    if (node.type === "blockquote") {
      output.push(<blockquote key={index}>{content}</blockquote>);
      return;
    }
    if (node.type === "bulletList") {
      output.push(
        <ul key={index}>
          {node.content?.map((item, key) => (
            <li key={key}>{text(item.content)}</li>
          ))}
        </ul>,
      );
      return;
    }
    if (node.type === "orderedList") {
      output.push(
        <ol key={index}>
          {node.content?.map((item, key) => (
            <li key={key}>{text(item.content)}</li>
          ))}
        </ol>,
      );
      return;
    }
    output.push(<p key={index}>{content}</p>);
    paragraphs += 1;
    if (paragraphs === adAfterParagraph) placeAd();
  });

  // مقالات قصيرة: الإعلان يظهر بعد آخر فقرة بدل ما يختفي.
  if (adSlot && !adPlaced && paragraphs > 0) placeAd();

  return <div className="prose-article">{output}</div>;
}
