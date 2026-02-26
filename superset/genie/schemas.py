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
"""Schemas for Genie API."""
from marshmallow import fields, Schema


class ChatRequestSchema(Schema):
    """Schema for chat request."""

    question = fields.String(
        required=True,
        metadata={"description": "The natural language question to ask"},
    )
    max_retries = fields.Integer(
        load_default=10,
        metadata={"description": "Maximum number of retries for polling"},
    )
    retry_interval = fields.Integer(
        load_default=2,
        metadata={"description": "Interval between retries in seconds"},
    )


class ChatResponseSchema(Schema):
    """Schema for chat response."""

    status = fields.String(metadata={"description": "Response status"})
    question = fields.String(metadata={"description": "The original question"})
    message_id = fields.String(metadata={"description": "Genie message ID"})
    attachment_id = fields.String(metadata={"description": "Genie attachment ID"})
    result = fields.Dict(metadata={"description": "Query result data"})
    raw_data = fields.List(
        fields.List(fields.String()),
        metadata={"description": "Raw data array"},
    )
    columns = fields.List(
        fields.String(),
        metadata={"description": "Column names from the query result"},
    )
    error = fields.String(metadata={"description": "Error message if failed"})


class StatusResponseSchema(Schema):
    """Schema for status response."""

    configured = fields.Boolean(
        metadata={"description": "Whether Genie is configured"}
    )
    enabled = fields.Boolean(
        metadata={"description": "Whether Genie is enabled"}
    )

