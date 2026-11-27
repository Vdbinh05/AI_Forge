"""Reference document ingestion, configurable chunking, and security-clean parsing."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
import re


@dataclass(frozen=True)
class ParsedDocument:
    doc_id: str
    title: str
    text: str
    source_path: str


@dataclass(frozen=True)
class TextChunk:
    chunk_id: str
    doc_id: str
    title: str
    text: str
    word_start: int
    word_end: int


def strip_unsafe_markup(raw_text: str) -> str:
    """Remove HTML comments, script/style blocks, HTML tags, and collapse whitespace."""
    cleaned = re.sub(r"<!--.*?-->", " ", raw_text, flags=re.DOTALL)
    cleaned = re.sub(r"<script\b[^>]*>.*?</script>", " ", cleaned, flags=re.DOTALL | re.IGNORECASE)
    cleaned = re.sub(r"<style\b[^>]*>.*?</style>", " ", cleaned, flags=re.DOTALL | re.IGNORECASE)
    cleaned = re.sub(r"<[^>]+>", " ", cleaned)
    lines = [re.sub(r"\s+", " ", line).strip() for line in cleaned.splitlines()]
    return "\n".join(line for line in lines if line)


def parse_document_file(file_path: str | Path) -> ParsedDocument:
    p = Path(file_path)
    raw = p.read_text(encoding="utf-8")
    title = p.stem
    for line in raw.splitlines():
        s = line.strip()
        if s.startswith("#"):
            title = s.lstrip("#").strip() or p.stem
            break
    cleaned = strip_unsafe_markup(raw)
    return ParsedDocument(
        doc_id=p.stem,
        title=title,
        text=cleaned,
        source_path=str(p),
    )


def chunk_document(
    doc: ParsedDocument,
    chunk_size_words: int = 40,
    chunk_overlap_words: int = 10,
) -> list[TextChunk]:
    if chunk_size_words < 5:
        raise ValueError("chunk_size_words phải >= 5")
    if chunk_overlap_words < 0 or chunk_overlap_words >= chunk_size_words:
        raise ValueError("chunk_overlap_words phải thỏa 0 <= overlap < chunk_size_words")

    words = doc.text.split()
    if not words:
        return []

    step = chunk_size_words - chunk_overlap_words
    chunks: list[TextChunk] = []
    idx = 0
    start = 0
    while start < len(words):
        end = min(len(words), start + chunk_size_words)
        slice_text = " ".join(words[start:end])
        chunks.append(
            TextChunk(
                chunk_id=f"{doc.doc_id}#c{idx}",
                doc_id=doc.doc_id,
                title=doc.title,
                text=slice_text,
                word_start=start,
                word_end=end,
            )
        )
        if end >= len(words):
            break
        start += step
        idx += 1
    return chunks
