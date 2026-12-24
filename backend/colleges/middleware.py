from .serializers import clear_aq_request_display_cache


class DisplayCountsRequestCacheMiddleware:
    """Clear per-request display-count memoization and normalize proxied /api/ trailing slashes without 301 loops."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        path = request.path_info or ''
        if path.startswith('/api/') and not path.endswith('/'):
            last_seg = path.rsplit('/', 1)[-1]
            if '.' not in last_seg:
                request.path_info = f'{path}/'
                request.META['PATH_INFO'] = request.path_info
        clear_aq_request_display_cache()
        try:
            return self.get_response(request)
        finally:
            clear_aq_request_display_cache()
