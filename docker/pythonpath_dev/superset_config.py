# Licensed to the Apache Software Foundation (ASF) under one
# or more contributor license agreements.  See the NOTICE file
# distributed with this work for additional information
# regarding copyright ownership.  The ASF licenses this file
# to you under the Apache License, Version 2.0 (the
# "License"); you may not use this file except in compliance
# with the License.  You may obtain a copy of the License at
#
#   http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing,
# software distributed under the License is distributed on an
# "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
# KIND, either express or implied.  See the License for the
# specific language governing permissions and limitations
# under the License.
#
# This file is included in the final Docker image and SHOULD be overridden when
# deploying the image to prod. Settings configured here are intended for use in local
# development environments. Also note that superset_config_docker.py is imported
# as a final step as a means to override "defaults" configured here
#
import logging
import os
import sys
from datetime import timedelta

from celery.schedules import crontab
from flask_caching.backends.filesystemcache import FileSystemCache

logger = logging.getLogger()

DATABASE_DIALECT = os.getenv("DATABASE_DIALECT")
DATABASE_USER = os.getenv("DATABASE_USER")
DATABASE_PASSWORD = os.getenv("DATABASE_PASSWORD")
DATABASE_HOST = os.getenv("DATABASE_HOST")
DATABASE_PORT = os.getenv("DATABASE_PORT")
DATABASE_DB = os.getenv("DATABASE_DB")

EXAMPLES_USER = os.getenv("EXAMPLES_USER")
EXAMPLES_PASSWORD = os.getenv("EXAMPLES_PASSWORD")
EXAMPLES_HOST = os.getenv("EXAMPLES_HOST")
EXAMPLES_PORT = os.getenv("EXAMPLES_PORT")
EXAMPLES_DB = os.getenv("EXAMPLES_DB")

# The SQLAlchemy connection string.
SQLALCHEMY_DATABASE_URI = (
    f"{DATABASE_DIALECT}://"
    f"{DATABASE_USER}:{DATABASE_PASSWORD}@"
    f"{DATABASE_HOST}:{DATABASE_PORT}/{DATABASE_DB}"
)

# Use environment variable if set, otherwise construct from components
# This MUST take precedence over any other configuration
SQLALCHEMY_EXAMPLES_URI = os.getenv(
    "SUPERSET__SQLALCHEMY_EXAMPLES_URI",
    (
        f"{DATABASE_DIALECT}://"
        f"{EXAMPLES_USER}:{EXAMPLES_PASSWORD}@"
        f"{EXAMPLES_HOST}:{EXAMPLES_PORT}/{EXAMPLES_DB}"
    ),
)


REDIS_HOST = os.getenv("REDIS_HOST", "redis")
REDIS_PORT = os.getenv("REDIS_PORT", "6379")
REDIS_CELERY_DB = os.getenv("REDIS_CELERY_DB", "0")
REDIS_RESULTS_DB = os.getenv("REDIS_RESULTS_DB", "1")

RESULTS_BACKEND = FileSystemCache("/app/superset_home/sqllab")

CACHE_CONFIG = {
    "CACHE_TYPE": "RedisCache",
    "CACHE_DEFAULT_TIMEOUT": 300,
    "CACHE_KEY_PREFIX": "superset_",
    "CACHE_REDIS_HOST": REDIS_HOST,
    "CACHE_REDIS_PORT": REDIS_PORT,
    "CACHE_REDIS_DB": REDIS_RESULTS_DB,
}
DATA_CACHE_CONFIG = CACHE_CONFIG
THUMBNAIL_CACHE_CONFIG = CACHE_CONFIG


class CeleryConfig:
    broker_url = f"redis://{REDIS_HOST}:{REDIS_PORT}/{REDIS_CELERY_DB}"
    imports = (
        "superset.sql_lab",
        "superset.tasks.scheduler",
        "superset.tasks.thumbnails",
        "superset.tasks.cache",
    )
    result_backend = f"redis://{REDIS_HOST}:{REDIS_PORT}/{REDIS_RESULTS_DB}"
    worker_prefetch_multiplier = 1
    task_acks_late = False
    beat_schedule = {
        "reports.scheduler": {
            "task": "reports.scheduler",
            "schedule": crontab(minute="*", hour="*"),
        },
        "reports.prune_log": {
            "task": "reports.prune_log",
            "schedule": crontab(minute=10, hour=0),
        },
    }


CELERY_CONFIG = CeleryConfig

FEATURE_FLAGS = {
    "ALERT_REPORTS": True,
    "THUMBNAILS": True,
    "THUMBNAILS_SQLA_LISTENERS": True,
    "ENABLE_DASHBOARD_SCREENSHOT_ENDPOINTS": True,
    "ENABLE_DASHBOARD_DOWNLOAD_WEBDRIVER_SCREENSHOT": True,
}
MAPBOX_API_KEY = os.environ.get("MAPBOX_API_KEY", "")
ALERT_REPORTS_NOTIFICATION_DRY_RUN = True

# Webdriver configuration for thumbnails and screenshots
# Use Playwright if available (better for WebGL/DeckGL charts), otherwise fallback to Firefox
WEBDRIVER_TYPE = os.getenv("WEBDRIVER_TYPE", "firefox")  # Options: "firefox", "chrome", "playwright"
WEBDRIVER_BASEURL = f"http://superset_app:8088{os.environ.get('SUPERSET_APP_ROOT', '/').rstrip('/')}/"  # When using docker compose baseurl should be http://superset_nginx{ENV{BASEPATH}}/  # noqa: E501
# The base URL for the email report hyperlinks and frontend-accessible URLs.
# This should match the external URL that browsers can access
WEBDRIVER_BASEURL_USER_FRIENDLY = (
    f"http://localhost:8088/{os.environ.get('SUPERSET_APP_ROOT', '/')}/"
)
# Webdriver options for headless mode (for Selenium/Firefox)
WEBDRIVER_OPTION_ARGS = [
    "--headless",
    "--disable-gpu",
    "--no-sandbox",
    "--disable-dev-shm-usage",
]

# Enable Playwright for better thumbnail support (supports WebGL/DeckGL charts)
# Playwright is now installed in the Docker image (via INCLUDE_FIREFOX=true build arg)
# Playwright supports both Firefox and Chromium browsers
FEATURE_FLAGS.update({
    "PLAYWRIGHT_REPORTS_AND_THUMBNAILS": True,  # Enabled since Playwright is installed
})

# Thumbnail executor configuration
# Use FixedExecutor to always render thumbnails as admin user
# This ensures thumbnails can be generated even in Celery worker context
from superset.tasks.types import FixedExecutor

THUMBNAIL_EXECUTORS = [FixedExecutor("admin")]

# Timeout configurations for dashboard screenshots and thumbnails
# Increase timeouts to prevent screenshot generation failures for slow-loading dashboards

# Web server timeout - prevents 504 errors for long-running screenshot processes
SUPERSET_WEBSERVER_TIMEOUT = 300  # 5 minutes

# Gunicorn timeout (if using Gunicorn as web server)
GUNICORN_TIMEOUT = 300  # 5 minutes

# Screenshot load wait - time Selenium/Playwright waits for dashboard and elements to load
SCREENSHOT_LOAD_WAIT = 120  # 2 minutes (default is 60 seconds)

# Screenshot locate wait - maximum time WebDriver waits to locate specific elements
SCREENSHOT_LOCATE_WAIT = 60  # 1 minute (default is 10 seconds)

# Playwright default timeout for all browser operations (in milliseconds)
SCREENSHOT_PLAYWRIGHT_DEFAULT_TIMEOUT = 180000  # 3 minutes (default is 60 seconds = 60000ms)

# Additional Playwright wait event - wait for network to be idle for better reliability
SCREENSHOT_PLAYWRIGHT_WAIT_EVENT = "networkidle"  # Wait for network to be idle (default is "domcontentloaded")

# Webdriver window sizes for screenshots
# Dashboard screenshots use larger window size, chart screenshots use reasonable size
# Chart screenshots: Use 1600x1200 instead of 3000x1200 to avoid memory issues and improve load times
WEBDRIVER_WINDOW = {
    "dashboard": (1600, 2000),  # Width x Height for dashboard screenshots
    "slice": (1600, 1200),  # Width x Height for chart screenshots (reduced from 3000x1200)
    "pixel_density": 1,  # Pixel density for high-DPI screenshots
}

# Additional Selenium/Playwright screenshot configuration
# Headstart time before taking screenshot (allows page to stabilize)
SCREENSHOT_SELENIUM_HEADSTART = 3  # seconds

# Wait time for chart animations to complete
SCREENSHOT_SELENIUM_ANIMATION_WAIT = 5  # seconds

# Number of retries for Selenium driver cleanup
SCREENSHOT_SELENIUM_RETRIES = 5

# Wait times for error modal handling
SCREENSHOT_WAIT_FOR_ERROR_MODAL_VISIBLE = 5  # seconds
SCREENSHOT_WAIT_FOR_ERROR_MODAL_INVISIBLE = 5  # seconds

# Replace unexpected errors in screenshots with readable messages
SCREENSHOT_REPLACE_UNEXPECTED_ERRORS = True

# Thumbnail error cache TTL - how long to wait before retrying failed thumbnails
# Reduced from default 1 day to 1 hour so failed thumbnails retry sooner
THUMBNAIL_ERROR_CACHE_TTL = int(timedelta(hours=1).total_seconds())

SQLLAB_CTAS_NO_LIMIT = True

GENIE_ENABLED = True

# Databricks Personal Access Token for Genie API (set via env in production)
GENIE_DATABRICKS_TOKEN: str = os.environ.get("GENIE_DATABRICKS_TOKEN", "")

# Genie Space ID from your Databricks workspace
GENIE_SPACE_ID: str = os.environ.get("GENIE_SPACE_ID", "")

# Conversation ID for the Genie session
GENIE_CONVERSATION_ID: str = os.environ.get("GENIE_CONVERSATION_ID", "")

# Databricks instance URL (e.g., "https://your-instance.cloud.databricks.com")
GENIE_DATABRICKS_BASE_URL: str = os.environ.get("GENIE_DATABRICKS_BASE_URL", "")  

log_level_text = os.getenv("SUPERSET_LOG_LEVEL", "INFO")
LOG_LEVEL = getattr(logging, log_level_text.upper(), logging.INFO)

if os.getenv("CYPRESS_CONFIG") == "true":
    # When running the service as a cypress backend, we need to import the config
    # located @ tests/integration_tests/superset_test_config.py
    base_dir = os.path.dirname(__file__)
    module_folder = os.path.abspath(
        os.path.join(base_dir, "../../tests/integration_tests/")
    )
    sys.path.insert(0, module_folder)
    from superset_test_config import *  # noqa

    sys.path.pop(0)

#
# Optionally import superset_config_docker.py (which will have been included on
# the PYTHONPATH) in order to allow for local settings to be overridden
#
try:
    import superset_config_docker
    from superset_config_docker import *  # noqa: F403

    logger.info(
        "Loaded your Docker configuration at [%s]", superset_config_docker.__file__
    )
except ImportError:
    logger.info("Using default Docker config...")
