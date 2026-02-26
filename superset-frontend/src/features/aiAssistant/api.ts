/**
 * Licensed to the Apache Software Foundation (ASF) under one
 * or more contributor license agreements.  See the NOTICE file
 * distributed with this work for additional information
 * regarding copyright ownership.  The ASF licenses this file
 * to you under the Apache License, Version 2.0 (the
 * "License"); you may not use this file except in compliance
 * with the License.  You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
 * KIND, either express or implied.  See the License for the
 * specific language governing permissions and limitations
 * under the License.
 */

import { SupersetClient } from '@superset-ui/core';
import type { GenieResponse, GenieStatus } from './types';

export async function checkGenieStatus(): Promise<GenieStatus> {
  try {
    const response = await SupersetClient.get({
      endpoint: '/api/v1/genie/status',
    });
    return response.json.result as GenieStatus;
  } catch (error) {
    console.error('Failed to check Genie status:', error);
    return { configured: false, enabled: false };
  }
}

export async function sendQuestion(question: string): Promise<GenieResponse> {
  try {
    const response = await SupersetClient.post({
      endpoint: '/api/v1/genie/chat',
      jsonPayload: { question },
    });
    // Handle both direct response and wrapped response
    const data = response.json;
    if (data.result) {
      return data.result as GenieResponse;
    }
    return data as GenieResponse;
  } catch (error: unknown) {
    console.error('Failed to send question:', error);
    
    // Handle specific error cases
    if (error && typeof error === 'object') {
      const err = error as Record<string, unknown>;
      
      // Check for 401 unauthorized
      if (err.status === 401 || (err.error && String(err.error).includes('401'))) {
        return {
          status: 'error',
          error: 'Please log in to use the AI Assistant.',
        };
      }
      
      // Check for network errors
      if (err.message && String(err.message).includes('fetch')) {
        return {
          status: 'error', 
          error: 'Network error. Please check your connection.',
        };
      }
      
      // Check for API error response
      if (err.message) {
        return {
          status: 'error',
          error: String(err.message),
        };
      }
    }
    
    // Fallback error message
    return {
      status: 'error',
      error: 'Failed to connect. Please make sure you are logged in.',
    };
  }
}

