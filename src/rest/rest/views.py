import logging, os

from pymongo import MongoClient
from pymongo.errors import PyMongoError
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from .services import TodoService

logger = logging.getLogger(__name__)

mongo_uri = 'mongodb://' + os.environ["MONGO_HOST"] + ':' + os.environ["MONGO_PORT"]
db = MongoClient(mongo_uri)['test_db']

DB_ERROR_MESSAGE = "Something went wrong on our side. Please try again later."


class TodoListView(APIView):
    """GET /todos — list all todos. POST /todos — create one."""

    todo_service = TodoService(db)

    def get(self, request):
        try:
            todos = self.todo_service.get_all_todos()
        except PyMongoError:
            logger.exception("Failed to fetch todos")
            return Response(
                {"error": DB_ERROR_MESSAGE},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
        return Response({"todos": todos}, status=status.HTTP_200_OK)

    def post(self, request):
        try:
            todo = self.todo_service.create_todo(request.data)
        except ValueError as exc:
            # Client sent a bad payload — their fault, tell them why.
            logger.warning("Rejected invalid todo payload: %s", exc)
            return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        except PyMongoError:
            # DB failure — our fault, log details but keep the response generic.
            logger.exception("Failed to create todo")
            return Response(
                {"error": DB_ERROR_MESSAGE},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
        return Response({"todo": todo}, status=status.HTTP_201_CREATED)
