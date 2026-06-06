export type NovelChapter = {
  index: number;
  title: string;
  content: string;
  sourceStartOffset: number;
  sourceEndOffset: number;
  contentStartOffset: number;
  contentEndOffset: number;
};

export function formatNovelChapterTitle(
  chapter: Pick<NovelChapter, "index" | "title">,
) {
  return chapter.title
    ? `第 ${chapter.index} 章 ${chapter.title}`
    : `第 ${chapter.index} 章`;
}

export function splitNovelChapters(novelText: string): NovelChapter[] {
  const chapterTitleRegex =
    /^(第[零一二三四五六七八九十百千万两\d]+[章节回卷集部篇]|Chapter\s+\d+|CHAPTER\s+\d+)\s*(.*)$/;
  const chapters: NovelChapter[] = [];
  let currentTitle = "前言";
  let currentSourceStartOffset = 0;
  let currentContentStartOffset = 0;
  let hasChapterTitle = false;

  for (const line of iterateLines(novelText)) {
    const lineText = line.text.trim();
    const match = lineText.match(chapterTitleRegex);

    if (match) {
      hasChapterTitle = true;
      appendChapter({
        chapters,
        contentEndOffset: line.startOffset,
        currentContentStartOffset,
        currentSourceStartOffset,
        novelText,
        title: currentTitle,
      });

      currentTitle = match[2]?.trim() ?? "";
      currentSourceStartOffset = line.startOffset;
      currentContentStartOffset = line.endOffset;
    }

  }

  if (!hasChapterTitle) {
    return [
      {
        index: 1,
        title: "未分章全文",
        content: novelText.trim(),
        sourceStartOffset: 0,
        sourceEndOffset: novelText.length,
        contentStartOffset: 0,
        contentEndOffset: novelText.length,
      },
    ];
  }

  appendChapter({
    chapters,
    contentEndOffset: novelText.length,
    currentContentStartOffset,
    currentSourceStartOffset,
    novelText,
    title: currentTitle,
  });

  return chapters.map((chapter, index) => ({
    ...chapter,
    index: index + 1,
  }));
}

function appendChapter({
  chapters,
  contentEndOffset,
  currentContentStartOffset,
  currentSourceStartOffset,
  novelText,
  title,
}: {
  chapters: NovelChapter[];
  contentEndOffset: number;
  currentContentStartOffset: number;
  currentSourceStartOffset: number;
  novelText: string;
  title: string;
}) {
  const rawContent = novelText.slice(currentContentStartOffset, contentEndOffset);
  const content = rawContent.trim();

  if (!content && chapters.length === 0 && title === "前言") {
    return;
  }

  chapters.push({
    index: chapters.length + 1,
    title,
    content,
    sourceStartOffset: currentSourceStartOffset,
    sourceEndOffset: contentEndOffset,
    contentStartOffset: currentContentStartOffset,
    contentEndOffset,
  });
}

function* iterateLines(text: string) {
  let startOffset = 0;

  while (startOffset < text.length) {
    const newlineOffset = text.indexOf("\n", startOffset);
    const endOffset =
      newlineOffset === -1 ? text.length : newlineOffset + 1;
    const lineEndOffset =
      newlineOffset === -1
        ? text.length
        : text.charCodeAt(newlineOffset - 1) === 13
          ? newlineOffset - 1
          : newlineOffset;

    yield {
      endOffset,
      startOffset,
      text: text.slice(startOffset, lineEndOffset),
    };

    startOffset = endOffset;
  }
}
