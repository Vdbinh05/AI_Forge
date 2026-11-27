"""Document ingestion, configurable chunking, and security-clean parsing (Starter)."""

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
    """Remove HTML comments, script/style blocks, and collapse whitespace."""
    # TODO(1): Xóa <!-- ... -->, <script>...</script>, <style>...</style> và các thẻ HTML còn lại;
    # chuẩn hóa khoảng trắng thừa trước khi chunk.
    raise NotImplementedError("TODO(1): Hoàn thiện strip_unsafe_markup()")


def parse_document_file(file_path: str | Path) -> ParsedDocument:
    """Parse a local Markdown or text file into a clean ParsedDocument."""
    # TODO(2): Đọc file UTF-8, lấy tiêu đề từ dòng `# ...` đầu tiên (hoặc tên file),
    # làm sạch nội dung bằng strip_unsafe_markup().
    raise NotImplementedError("TODO(2): Hoàn thiện parse_document_file()")


def chunk_document(
    doc: ParsedDocument,
    chunk_size_words: int = 40,
    chunk_overlap_words: int = 10,
) -> list[TextChunk]:
    """Split ParsedDocument into deterministic overlapping word chunks."""
    # TODO(3): Kiểm tra chunk_size_words >= 5 và 0 <= chunk_overlap_words < chunk_size_words.
    # Tách theo từ với bước nhảy step = chunk_size_words - chunk_overlap_words,
    # gán chunk_id = f"{doc.doc_id}#c{idx}" và lưu word_start, word_end.
    raise NotImplementedError("TODO(3): Hoàn thiện chunk_document()")
