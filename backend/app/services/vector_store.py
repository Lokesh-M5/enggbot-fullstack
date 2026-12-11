import chromadb

from sentence_transformers import (
    SentenceTransformer
)

client = chromadb.Client()

collection = client.create_collection(
    name="enggbot_memory"
)

embedding_model = SentenceTransformer(
    "all-MiniLM-L6-v2"
)

def store_memory(text):

    embedding = embedding_model.encode(
        text
    ).tolist()

    collection.add(

        documents=[text],

        embeddings=[embedding],

        ids=[str(hash(text))]

    )

def search_memory(query):

    query_embedding = embedding_model.encode(
        query
    ).tolist()

    results = collection.query(

        query_embeddings=[query_embedding],

        n_results=3

    )

    return results["documents"]