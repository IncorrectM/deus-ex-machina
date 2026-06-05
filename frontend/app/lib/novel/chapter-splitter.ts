export type NovelChapter = {
    index: number;
    title: string;
    content: string;
}

export function splitNovelChapters(novelText: string): NovelChapter[] {
    const normalizedText = novelText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const chapterRegex = /^(第[零一二三四五六七八九十百千万]+[章节回]|Chapter\s+\d+|CHAPTER\s+\d+)\s*(.*)$/gm;

    const matches = [...normalizedText.matchAll(chapterRegex)];

    if (matches.length === 0) {
        return [{
            index: 1,
            title: '未分章全文',
            content: novelText.trim(),
        }];
    }

    return matches.map((match, idx) => {
        const title = match[1] + (match[2] ? ` ${match[2]}` : '');
        const startIndex = match.index! + match[0].length;
        const endIndex = idx < matches.length - 1 ? matches[idx + 1].index! : normalizedText.length;
        const content = normalizedText.substring(startIndex, endIndex).trim();

        return {
            index: idx + 1,
            title,
            content,
        };
    });
}