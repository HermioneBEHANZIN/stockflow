from rest_framework import status
from rest_framework.exceptions import APIException
from rest_framework.views import exception_handler


class TenantConflictError(APIException):
    status_code = status.HTTP_409_CONFLICT
    default_detail = "Contexte d'entreprise ambigu ou en conflit."
    default_code = "tenant_conflict"


def stockflow_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return None

    code = getattr(exc, "default_code", None) or getattr(exc, "code", "error")
    if isinstance(response.data, dict):
        response.data.setdefault("code", code)
    return response
