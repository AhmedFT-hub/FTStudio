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
"""
Redis utility for storing and retrieving thumbnail images.

This module provides explicit Redis operations for thumbnail storage,
ensuring thumbnails are stored and retrieved from Redis cache.
"""
import base64
import logging
from typing import Optional

from flask import current_app as app
from flask_caching import Cache
from typing import TYPE_CHECKING

from superset import thumbnail_cache

if TYPE_CHECKING:
    from superset.utils.screenshots import ScreenshotCachePayload, ScreenshotCachePayloadType

logger = logging.getLogger(__name__)


def get_redis_client() -> Optional[object]:
    """
    Get the underlying Redis client from the thumbnail cache.

    Returns:
        Redis client if available, None otherwise
    """
    try:
        cache_backend = thumbnail_cache.cache
        # Flask-Caching wraps Redis clients differently depending on backend
        if hasattr(cache_backend, "_write_client"):
            return cache_backend._write_client
        if hasattr(cache_backend, "_read_clients"):
            return cache_backend._read_clients[0] if cache_backend._read_clients else None
        if hasattr(cache_backend, "client"):
            return cache_backend.client
        return None
    except Exception as ex:
        logger.warning("Could not get Redis client: %s", str(ex))
        return None


def is_redis_cache(cache: Cache) -> bool:
    """
    Check if the cache backend is using Redis.

    Args:
        cache: Flask-Caching Cache instance

    Returns:
        True if using Redis, False otherwise
    """
    try:
        cache_type = cache.config.get("CACHE_TYPE", "").lower()
        return "redis" in cache_type
    except Exception:
        return False


def store_thumbnail_in_redis(
    cache_key: str,
    payload: "ScreenshotCachePayload",
    timeout: Optional[int] = None,
) -> bool:
    """
    Store thumbnail in Redis cache.

    Args:
        cache_key: The cache key for the thumbnail
        payload: ScreenshotCachePayload containing the thumbnail image
        timeout: Optional timeout in seconds (uses cache default if None)

    Returns:
        True if successfully stored, False otherwise
    """
    try:
        if not is_redis_cache(thumbnail_cache):
            logger.warning(
                "Thumbnail cache is not configured to use Redis. "
                "Falling back to default cache backend."
            )
            # Fall back to default cache
            thumbnail_cache.set(cache_key, payload.to_dict(), timeout=timeout)
            return True

        # Import here to avoid circular import
        from superset.utils.screenshots import ScreenshotCachePayload

        # Store in Redis via Flask-Caching
        payload_dict = payload.to_dict()
        thumbnail_cache.set(cache_key, payload_dict, timeout=timeout)

        # Verify storage by attempting to retrieve
        stored = thumbnail_cache.get(cache_key)
        if stored:
            logger.info("Successfully stored thumbnail in Redis: %s", cache_key)
            return True
        else:
            logger.warning("Failed to verify thumbnail storage in Redis: %s", cache_key)
            return False
    except Exception as ex:
        logger.error(
            "Error storing thumbnail in Redis for key %s: %s",
            cache_key,
            str(ex),
            exc_info=True,
        )
        # Fall back to default cache
        try:
            thumbnail_cache.set(cache_key, payload.to_dict(), timeout=timeout)
            return True
        except Exception as fallback_ex:
            logger.error(
                "Failed to store thumbnail in fallback cache: %s",
                str(fallback_ex),
                exc_info=True,
            )
            return False


def retrieve_thumbnail_from_redis(cache_key: str) -> Optional["ScreenshotCachePayload"]:
    """
    Retrieve thumbnail from Redis cache.

    Args:
        cache_key: The cache key for the thumbnail

    Returns:
        ScreenshotCachePayload if found, None otherwise
    """
    try:
        if not is_redis_cache(thumbnail_cache):
            logger.debug(
                "Thumbnail cache is not using Redis. "
                "Retrieving from default cache backend."
            )

        payload = thumbnail_cache.get(cache_key)
        if payload is None:
            logger.debug("Thumbnail not found in cache: %s", cache_key)
            return None

        # Import here to avoid circular import
        from superset.utils.screenshots import ScreenshotCachePayload, ScreenshotCachePayloadType

        # Handle different payload formats
        if isinstance(payload, bytes):
            # Legacy format: raw bytes
            return ScreenshotCachePayload(image=payload)
        elif isinstance(payload, ScreenshotCachePayload):
            # Already a ScreenshotCachePayload instance
            return payload
        elif isinstance(payload, dict):
            # Dict format (current standard)
            payload_dict: ScreenshotCachePayloadType = payload
            return ScreenshotCachePayload.from_dict(payload_dict)
        else:
            logger.warning(
                "Unexpected payload type in cache for key %s: %s",
                cache_key,
                type(payload),
            )
            return None
    except Exception as ex:
        logger.error(
            "Error retrieving thumbnail from Redis for key %s: %s",
            cache_key,
            str(ex),
            exc_info=True,
        )
        return None


def delete_thumbnail_from_redis(cache_key: str) -> bool:
    """
    Delete thumbnail from Redis cache.

    Args:
        cache_key: The cache key for the thumbnail

    Returns:
        True if successfully deleted, False otherwise
    """
    try:
        thumbnail_cache.delete(cache_key)
        logger.info("Deleted thumbnail from Redis: %s", cache_key)
        return True
    except Exception as ex:
        logger.error(
            "Error deleting thumbnail from Redis for key %s: %s",
            cache_key,
            str(ex),
            exc_info=True,
        )
        return False


def check_redis_connection() -> bool:
    """
    Check if Redis connection is available.

    Returns:
        True if Redis is available, False otherwise
    """
    try:
        if not is_redis_cache(thumbnail_cache):
            return False

        # Try to get a test key to verify connection
        test_key = "__redis_connection_test__"
        thumbnail_cache.set(test_key, "test", timeout=1)
        result = thumbnail_cache.get(test_key)
        thumbnail_cache.delete(test_key)
        return result == "test"
    except Exception as ex:
        logger.warning("Redis connection check failed: %s", str(ex))
        return False

