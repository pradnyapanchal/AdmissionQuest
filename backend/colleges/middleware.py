from .serializers import clear_aq_request_display_cache


class DisplayCountsRequestCacheMiddleware:
    """Clear per-request display-count memoization at the start and end of every HTTP request."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        clear_aq_request_display_cache()
        try:
            return self.get_response(request)
        finally:
            clear_aq_request_display_cache()
