"""NLTK text preprocessing pipeline with negation preservation and keyword extraction."""

from __future__ import annotations

import html
import os
import re
from pathlib import Path
from collections import Counter

import nltk
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer
from nltk.tokenize import word_tokenize

_REQUIRED_NLTK: tuple[tuple[str, str], ...] = (
    ("sentiment/vader_lexicon.zip", "vader_lexicon"),
    ("corpora/stopwords", "stopwords"),
    ("corpora/wordnet", "wordnet"),
    ("corpora/omw-1.4", "omw-1.4"),
    ("tokenizers/punkt", "punkt"),
    ("tokenizers/punkt_tab", "punkt_tab"),
)

NEGATION_WORDS = frozenset(
    {
        "not",
        "no",
        "never",
        "nor",
        "neither",
        "barely",
        "hardly",
        "cannot",
        "dont",
        "don't",
        "wont",
        "won't",
        "isnt",
        "isn't",
        "cant",
        "can't",
        "didnt",
        "didn't",
        "doesnt",
        "doesn't",
        "wasnt",
        "wasn't",
        "werent",
        "weren't",
        "havent",
        "haven't",
        "hasnt",
        "hasn't",
        "wouldnt",
        "wouldn't",
        "couldnt",
        "couldn't",
        "shouldnt",
        "shouldn't",
    }
)

FALLBACK_STOPWORDS = frozenset(
    {
        "a", "an", "and", "are", "as", "at", "be", "been", "being", "but", "by",
        "for", "from", "had", "has", "have", "he", "her", "here", "him", "his",
        "how", "i", "if", "in", "into", "is", "it", "its", "just", "me", "more",
        "most", "my", "of", "on", "or", "our", "out", "over", "she", "so",
        "some", "such", "than", "that", "the", "their", "them", "then", "there",
        "these", "they", "this", "those", "to", "too", "up", "very", "was", "we",
        "were", "what", "when", "where", "which", "who", "will", "with", "would",
        "you", "your",
    }
)

KEYWORD_FILLER = frozenset(
    {
        "get", "got", "one", "two", "three", "day", "days", "week", "weeks",
        "month", "months", "year", "years", "use", "used", "using", "make",
        "made", "makes", "really", "actually", "also", "even", "still", "much",
        "many", "bit", "lot", "little", "feel", "feels", "felt", "item", "unit",
        "thing", "things", "way", "time", "times", "bought", "buy", "buying",
        "product", "model", "version", "brand", "would", "could", "should",
        "like", "just", "back", "around", "first", "last", "next", "ever",
        "every", "though", "since", "well", "right", "far", "look", "looks",
        "pretty", "quite", "anything", "something", "nothing", "everything",
        "work", "works", "working", "went", "came", "come", "going", "got",
        "see", "say", "said", "need", "want", "try", "tried", "takes", "took",
    }
)

_HTML_RE = re.compile(r"<[^>]+>")
_URL_RE = re.compile(r"https?://\S+|www\.\S+")
_MENTION_RE = re.compile(r"@\w+")
_HASHTAG_RE = re.compile(r"#(\w+)")
_REPEATED_CHAR_RE = re.compile(r"([a-z])\1{2,}")
_NON_ALPHA_KEEP_APOS_RE = re.compile(r"[^a-z\s']")
_MULTI_SPACE_RE = re.compile(r"\s+")

_CONTRACTION_PATTERNS: tuple[tuple[re.Pattern[str], str], ...] = (
    (re.compile(r"\bdon't\b"), "not"),
    (re.compile(r"\bwon't\b"), "will not"),
    (re.compile(r"\bcan't\b"), "cannot"),
    (re.compile(r"\bisn't\b"), "is not"),
    (re.compile(r"\baren't\b"), "are not"),
    (re.compile(r"\bwasn't\b"), "was not"),
    (re.compile(r"\bweren't\b"), "were not"),
    (re.compile(r"\bdidn't\b"), "did not"),
    (re.compile(r"\bdoesn't\b"), "does not"),
    (re.compile(r"\bhaven't\b"), "have not"),
    (re.compile(r"\bhasn't\b"), "has not"),
    (re.compile(r"\bwouldn't\b"), "would not"),
    (re.compile(r"\bcouldn't\b"), "could not"),
    (re.compile(r"\bshouldn't\b"), "should not"),
    (re.compile(r"\bit's\b"), "it is"),
    (re.compile(r"\bthat's\b"), "that is"),
    (re.compile(r"\bi'm\b"), "i am"),
    (re.compile(r"\bi've\b"), "i have"),
)

_NLTK_READY = False
_STOPWORDS: frozenset[str] = FALLBACK_STOPWORDS
_LEMMATIZER: WordNetLemmatizer | None = None


_BUNDLED_NLTK_DIR = Path(__file__).resolve().parent.parent.parent / "nltk_data"


def ensure_nltk_resources() -> None:
    """Locate bundled NLTK corpora first; download only in writable non-Vercel envs."""
    global _NLTK_READY, _STOPWORDS, _LEMMATIZER
    if _NLTK_READY:
        return

    if _BUNDLED_NLTK_DIR.exists():
        bundled_str = str(_BUNDLED_NLTK_DIR)
        if bundled_str not in nltk.data.path:
            nltk.data.path.insert(0, bundled_str)

    is_vercel = bool(os.environ.get("VERCEL") or os.environ.get("VERCEL_ENV"))
    for resource_path, package_name in _REQUIRED_NLTK:
        try:
            nltk.data.find(resource_path)
        except LookupError:
            if is_vercel:
                # Avoid slow/read-only network downloads on serverless cold starts.
                continue
            try:
                nltk.download(package_name, quiet=True)
            except Exception:
                # Offline or restricted environments degrade gracefully to fallbacks.
                pass

    try:
        loaded = frozenset(stopwords.words("english")) - NEGATION_WORDS
        _STOPWORDS = loaded
    except Exception:
        _STOPWORDS = FALLBACK_STOPWORDS - NEGATION_WORDS

    try:
        _LEMMATIZER = WordNetLemmatizer()
        _LEMMATIZER.lemmatize("running")
    except Exception:
        _LEMMATIZER = None

    _NLTK_READY = True


def _safe_tokenize(text: str) -> list[str]:
    try:
        return word_tokenize(text)
    except Exception:
        return re.findall(r"[a-z']+", text)


def _safe_lemmatize(token: str) -> str:
    if _LEMMATIZER is None:
        return token
    try:
        return _LEMMATIZER.lemmatize(token)
    except Exception:
        return token


def clean_text(text: str) -> str:
    """Clean text for TF-IDF + Logistic Regression while preserving negations."""
    ensure_nltk_resources()
    if not text:
        return ""

    s = html.unescape(str(text)).lower()
    s = s.replace("\u2019", "'").replace("\u2018", "'")
    s = _HTML_RE.sub(" ", s)
    s = _URL_RE.sub(" ", s)
    s = _MENTION_RE.sub(" ", s)
    s = _HASHTAG_RE.sub(r" \1 ", s)
    for pattern, replacement in _CONTRACTION_PATTERNS:
        s = pattern.sub(replacement, s)
    s = _REPEATED_CHAR_RE.sub(r"\1\1", s)
    s = _NON_ALPHA_KEEP_APOS_RE.sub(" ", s)
    s = _MULTI_SPACE_RE.sub(" ", s).strip()

    raw_tokens = _safe_tokenize(s)
    tokens: list[str] = []
    for tok in raw_tokens:
        tok = tok.strip("'")
        if not tok:
            continue
        is_negation = tok in NEGATION_WORDS
        if not is_negation and (len(tok) < 2 or tok in _STOPWORDS):
            continue
        lemma = tok if is_negation else _safe_lemmatize(tok)
        if lemma:
            tokens.append(lemma)
    return " ".join(tokens)


def extract_keywords(cleaned_text: str, top_n: int = 5) -> list[str]:
    """Extract informative unigrams and bigrams from preprocessed text."""
    ensure_nltk_resources()
    if not cleaned_text:
        return []

    tokens = [
        tok
        for tok in cleaned_text.split()
        if len(tok) >= 3
        and tok not in _STOPWORDS
        and tok not in KEYWORD_FILLER
        and tok not in NEGATION_WORDS
    ]
    if not tokens:
        return []

    unigram_counts = Counter(tokens)
    bigram_counts: Counter[str] = Counter()
    for i in range(len(tokens) - 1):
        a, b = tokens[i], tokens[i + 1]
        if a != b:
            bigram_counts[f"{a} {b}"] += 1

    # Prioritize repeated bigrams, then most frequent unigrams.
    selected: list[str] = []
    for phrase, count in bigram_counts.most_common(top_n):
        if count >= 2 and phrase not in selected:
            selected.append(phrase)

    for word, _ in unigram_counts.most_common(top_n * 2):
        if len(selected) >= top_n:
            break
        if word not in selected:
            selected.append(word)

    return selected[:top_n]
