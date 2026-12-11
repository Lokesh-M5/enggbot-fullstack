"""Small in-process text memory with cosine-ranked TF-IDF retrieval.

Keeping this implementation dependency-free avoids loading a large ML runtime
at API startup on small hosting plans. The public store/search API matches the
previous vector-store module.
"""

import math
import re
import threading
from collections import Counter

_MAX_MEMORIES = 3_000
_TOKEN_PATTERN = re.compile(r"[a-z0-9][a-z0-9+#.-]*", re.IGNORECASE)
_memories: list[tuple[str, Counter[str]]] = []
_memory_lock = threading.Lock()


def _tokens(text: str) -> Counter[str]:
    return Counter(token.lower() for token in _TOKEN_PATTERN.findall(text))


def store_memory(text: str) -> None:
    normalized_text = text.strip()
    terms = _tokens(normalized_text)
    if not normalized_text or not terms:
        return

    with _memory_lock:
        _memories.append((normalized_text, terms))
        if len(_memories) > _MAX_MEMORIES:
            del _memories[: len(_memories) - _MAX_MEMORIES]


def search_memory(query: str) -> list[list[str]]:
    query_terms = _tokens(query)
    if not query_terms:
        return [[]]

    with _memory_lock:
        memories = list(_memories)

    if not memories:
        return [[]]

    document_count = len(memories)
    document_frequency = Counter(
        term
        for _, terms in memories
        for term in terms.keys()
    )

    def inverse_document_frequency(term: str) -> float:
        return math.log((document_count + 1) / (document_frequency[term] + 1)) + 1

    weighted_query = {
        term: count * inverse_document_frequency(term)
        for term, count in query_terms.items()
    }
    query_norm = math.sqrt(sum(weight * weight for weight in weighted_query.values()))

    ranked: list[tuple[float, int, str]] = []
    for index, (text, terms) in enumerate(memories):
        shared_terms = query_terms.keys() & terms.keys()
        if not shared_terms:
            continue

        weighted_document = {
            term: count * inverse_document_frequency(term)
            for term, count in terms.items()
        }
        document_norm = math.sqrt(sum(weight * weight for weight in weighted_document.values()))
        dot_product = sum(weighted_query[term] * weighted_document[term] for term in shared_terms)
        score = dot_product / (query_norm * document_norm) if query_norm and document_norm else 0
        ranked.append((score, index, text))

    ranked.sort(key=lambda result: (result[0], result[1]), reverse=True)
    return [[text for score, _, text in ranked[:3] if score > 0]]
