from celery import Celery
from app.config import settings
from app.agents.graph import investigation_graph

celery_app = Celery("vykronis_ai", broker=settings.redis_url, backend=settings.redis_url)
celery_app.conf.task_serializer = "json"
celery_app.conf.result_serializer = "json"
celery_app.conf.accept_content = ["json"]
celery_app.conf.task_time_limit = settings.ai_request_timeout_seconds


@celery_app.task(name="vykronis.run_investigation", bind=True, max_retries=2)
def run_investigation_task(self, payload: dict) -> dict:
    try:
        result = investigation_graph.invoke(payload)
        return dict(result)
    except Exception as exc:
        raise self.retry(exc=exc, countdown=5)
