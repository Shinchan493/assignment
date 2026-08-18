"""Service layer for todos.

Keeps validation, persistence and serialization out of the HTTP layer: the
view translates HTTP <-> service calls, this class owns everything else.
"""
from datetime import datetime, timezone

MAX_DESCRIPTION_LENGTH = 300


class TodoService:
    """Validation, persistence and serialization of todo documents."""

    def __init__(self, db, collection_name="todos"):
        self._collection = db[collection_name]

    def get_all_todos(self):
        """Return all todos as JSON-serializable dicts, newest first."""
        cursor = self._collection.find().sort("created_at", -1)
        return [self._serialize(doc) for doc in cursor]

    def create_todo(self, data):
        """Validate ``data``, persist it, and return the created todo.

        Raises:
            ValueError: if the payload has no usable description.
        """
        description = self._validate(data)
        doc = {
            "description": description,
            "created_at": datetime.now(timezone.utc),
        }
        result = self._collection.insert_one(doc)
        doc["_id"] = result.inserted_id
        return self._serialize(doc)

    @staticmethod
    def _validate(data):
        """Return the cleaned description or raise ValueError."""
        description = (data or {}).get("description")
        if not isinstance(description, str) or not description.strip():
            raise ValueError("'description' must be a non-empty string.")
        description = description.strip()
        if len(description) > MAX_DESCRIPTION_LENGTH:
            raise ValueError(
                f"'description' must be at most {MAX_DESCRIPTION_LENGTH} characters."
            )
        return description

    @staticmethod
    def _serialize(doc):
        """Map a Mongo document to a plain dict the API can return.

        ObjectId and datetime are not JSON-serializable, so convert both.
        """
        created_at = doc.get("created_at")
        return {
            "id": str(doc["_id"]),
            "description": doc["description"],
            "created_at": created_at.isoformat() if created_at else None,
        }
