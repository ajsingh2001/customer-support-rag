from dotenv import load_dotenv
import os
import google.generativeai as genai

from langchain_community.document_loaders import PyPDFLoader
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import FAISS
from langchain_text_splitters import RecursiveCharacterTextSplitter

load_dotenv()

# Gemini
genai.configure(
    api_key=os.getenv("GEMINI_API_KEY")
)

model = genai.GenerativeModel(
    "gemini-2.5-flash"
)

# Embeddings
embeddings = HuggingFaceEmbeddings(
    model_name="sentence-transformers/all-MiniLM-L6-v2"
)


def build_vector_db():
    all_docs = []

    for file in os.listdir("data"):
        if file.lower().endswith(".pdf"):
            print("Loading:", file)

            pdf_path = os.path.join(
                "data",
                file
            )

            loader = PyPDFLoader(pdf_path)
            docs = loader.load()

            print(
                "Pages:",
                len(docs)
            )

            all_docs.extend(docs)

    print(
        f"Total Documents Loaded: {len(all_docs)}"
    )

    splitter = RecursiveCharacterTextSplitter(
    chunk_size=1000,
    chunk_overlap=200
)

    chunks = splitter.split_documents(
        all_docs
    )

    print(
        f"Total Chunks: {len(chunks)}"
    )

    db = FAISS.from_documents(
        chunks,
        embeddings
    )

    db.save_local(
        "faiss_index"
    )

    print(
        "FAISS Rebuilt Successfully"
    )


# Create first index if missing
if not os.path.exists("faiss_index"):
    build_vector_db()


def load_db():
    db = FAISS.load_local(
        "faiss_index",
        embeddings,
        allow_dangerous_deserialization=True
    )

    return db


def get_answer(question):

    db = load_db()

    results = db.similarity_search_with_score(
        question,
        k=5
    )

    if not results:

        return {
            "answer": "No information found.",
            "source": None,
            "score": None
        }

    print("\nTOP RESULTS:\n")

    for doc, score in results:

        print("=" * 80)

        print("Score:", score)

        print(
            "Source:",
            doc.metadata["source"]
        )

        print("\nCONTENT:\n")

        print(
            doc.page_content[:1000]
        )

    best_score = float(
        results[0][1]
    )

    context = "\n\n".join(
        [
            f"Source: {doc.metadata['source']}\n{doc.page_content}"
            for doc, score in results
        ]
    )

    prompt = f"""
You are a helpful document assistant.

Use ONLY the provided context.

If the answer exists in the context,
answer it clearly.

If the answer is not present,
say:
"I could not find the answer in the uploaded documents."

Context:
{context}

Question:
{question}
"""

    response = model.generate_content(
        prompt
    )

    source_file = os.path.basename(
        results[0][0].metadata["source"]
    )

    return {
        "answer": response.text,
        "source": source_file,
        "score": best_score
    }