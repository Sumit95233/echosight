"""Lightweight NLP text preprocessing and keyword extraction utilities."""

from __future__ import annotations

import html
import re
from collections import Counter
from collections.abc import Iterable

# Compact English stopword set (avoids runtime NLTK downloads).
STOPWORDS = frozenset(
    {
        "a", "about", "above", "after", "again", "against", "all", "am", "an",
        "and", "any", "are", "as", "at", "be", "because", "been", "before",
        "being", "below", "between", "both", "but", "by", "can", "could",
        "did", "do", "does", "doing", "down", "during", "each", "even", "few",
        "for", "from", "further", "get", "got", "had", "has", "have", "having",
        "he", "her", "here", "hers", "herself", "him", "himself", "his", "how",
        "i", "if", "in", "into", "is", "it", "its", "itself", "just", "me",
        "might", "more", "most", "must", "my", "myself", "of", "off", "on",
        "once", "only", "or", "other", "our", "ours", "ourselves", "out",
        "over", "own", "same", "she", "should", "so", "some", "still", "such",
        "than", "that", "the", "their", "theirs", "them", "themselves", "then",
        "there", "these", "they", "this", "those", "through", "to", "too",
        "under", "until", "up", "very", "was", "we", "were", "what", "when",
        "where", "which", "while", "who", "whom", "why", "will", "with",
        "would", "you", "your", "yours", "yourself", "yourselves", "also",
        "really", "actually", "made", "make", "makes", "much", "many", "one",
        "two", "three", "days", "day", "week", "weeks", "month", "months",
        "product", "item", "unit", "thing", "bought", "buy", "buying", "model",
        "version", "time", "times", "use", "used", "using", "like", "feel",
        "feels", "way", "right", "well", "little", "bit", "lot", "though",
        "yet", "ever", "every", "first", "last", "next", "back", "around",
        "since", "said", "says", "went", "came", "come", "going", "put", "see",
    }
)

NEGATION_WORDS = frozenset(
    {"not", "no", "never", "hardly", "barely", "neither", "nor", "without"}
)

CONTRACTIONS: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r"\bwon't\b"), "will not"),
    (re.compile(r"\bcan't\b"), "cannot"),
    (re.compile(r"\bdon't\b"), "do not"),
    (re.compile(r"\bdoesn't\b"), "does not"),
    (re.compile(r"\bdidn't\b"), "did not"),
    (re.compile(r"\bisn't\b"), "is not"),
    (re.compile(r"\baren't\b"), "are not"),
    (re.compile(r"\bwasn't\b"), "was not"),
    (re.compile(r"\bweren't\b"), "were not"),
    (re.compile(r"\bhaven't\b"), "have not"),
    (re.compile(r"\bhasn't\b"), "has not"),
    (re.compile(r"\bwouldn't\b"), "would not"),
    (re.compile(r"\bcouldn't\b"), "could not"),
    (re.compile(r"\bshouldn't\b"), "should not"),
    (re.compile(r"\bit's\b"), "it is"),
    (re.compile(r"\bthat's\b"), "that is"),
    (re.compile(r"\bi'm\b"), "i am"),
    (re.compile(r"\bi've\b"), "i have"),
    (re.compile(r"n't\b"), " not"),
]

_HTML_TAG_RE = re.compile(r"<[^>]+>")
_URL_RE = re.compile(r"https?://\S+|www\.\S+")
_MENTION_RE = re.compile(r"[@#]\w+")
_NON_ALPHA_RE = re.compile(r"[^a-z\s]")
_MULTI_SPACE_RE = re.compile(r"\s+")


def normalize_text(text: str) -> str:
    """Lowercase and strip HTML, URLs, social mentions, and punctuation."""
    if not text:
        return ""
    cleaned = html.unescape(text).lower()
    cleaned = cleaned.replace("\u2019", "'").replace("\u2018", "'")
    cleaned = _HTML_TAG_RE.sub(" ", cleaned)
    cleaned = _URL_RE.sub(" ", cleaned)
    cleaned = _MENTION_RE.sub(" ", cleaned)
    for pattern, replacement in CONTRACTIONS:
        cleaned = pattern.sub(replacement, cleaned)
    cleaned = _NON_ALPHA_RE.sub(" ", cleaned)
    return _MULTI_SPACE_RE.sub(" ", cleaned).strip()


def clean_text(text: str) -> str:
    """Preprocess text for TF-IDF sentiment modeling with negation folding."""
    normalized = normalize_text(text)
    if not normalized:
        return ""

    raw_tokens = normalized.split()
    tokens: list[str] = []
    i = 0
    while i < len(raw_tokens):
        tok = raw_tokens[i]
        if tok in NEGATION_WORDS and i + 1 < len(raw_tokens):
            nxt = raw_tokens[i + 1]
            if len(nxt) > 1 and nxt not in STOPWORDS:
                tokens.append(f"not_{nxt}")
                i += 2
                continue
            if i + 2 < len(raw_tokens) and len(raw_tokens[i + 2]) > 1:
                nxt2 = raw_tokens[i + 2]
                if nxt2 not in STOPWORDS:
                    tokens.append(f"not_{nxt2}")
                    i += 3
                    continue
        if len(tok) > 1 and tok not in STOPWORDS and tok not in NEGATION_WORDS:
            tokens.append(tok)
        i += 1
    return " ".join(tokens)


def extract_keywords(text: str, top_n: int = 5) -> list[str]:
    """Extract informative keywords from a single review or post."""
    normalized = normalize_text(text)
    if not normalized:
        return []
    words = [
        w
        for w in normalized.split()
        if len(w) > 2 and w not in STOPWORDS and w not in NEGATION_WORDS
    ]
    counts = Counter(words)
    return [word for word, _ in counts.most_common(top_n)]


def extract_corpus_keywords(
    texts_with_sentiment: Iterable[tuple[str, str]],
    top_n: int = 12,
) -> list[dict[str, object]]:
    """Aggregate top keywords across reviews and assign their dominant sentiment."""
    keyword_counts: Counter[str] = Counter()
    sentiment_votes: dict[str, Counter[str]] = {}

    for text, sentiment in texts_with_sentiment:
        normalized = normalize_text(text)
        unique_terms = {
            w
            for w in normalized.split()
            if len(w) > 2 and w not in STOPWORDS and w not in NEGATION_WORDS
        }
        for term in unique_terms:
            keyword_counts[term] += 1
            sentiment_votes.setdefault(term, Counter())[sentiment] += 1

    results: list[dict[str, object]] = []
    for keyword, count in keyword_counts.most_common(top_n):
        dominant = sentiment_votes[keyword].most_common(1)[0][0]
        results.append({"keyword": keyword, "count": int(count), "sentiment": dominant})
    return results
