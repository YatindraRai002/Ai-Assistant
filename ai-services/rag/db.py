import psycopg
from pgvector.psycopg import register_vector
from config import DATABASE_URL


def get_conn() -> psycopg.Connection:
    conn = psycopg.connect(DATABASE_URL, autocommit=True)
    register_vector(conn)
    return conn


def init_db(schema_path: str = "schema.sql") -> None:
    # The extension must exist before register_vector can find the type.
    with psycopg.connect(DATABASE_URL, autocommit=True) as c:
        c.execute("CREATE EXTENSION IF NOT EXISTS vector")
        c.execute(open(schema_path, encoding="utf-8").read())
