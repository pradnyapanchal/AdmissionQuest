# Production Gunicorn configuration for AdmissionQuest Django backend
bind = "0.0.0.0:8002"
workers = 2
worker_class = "gthread"
threads = 4
timeout = 120
graceful_timeout = 30
keepalive = 5
max_requests = 1000
max_requests_jitter = 100
capture_output = True
errorlog = "/tmp/aq_backend.log"
loglevel = "warning"
