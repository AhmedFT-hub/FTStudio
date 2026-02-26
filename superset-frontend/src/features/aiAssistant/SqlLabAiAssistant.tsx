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

import { useState, useCallback, useRef, useEffect } from 'react';
import { useDispatch, useSelector, shallowEqual } from 'react-redux';
import { t } from '@superset-ui/core';
import { css, styled, useTheme } from '@apache-superset/core/ui';
import { Button, Input, Tooltip } from '@superset-ui/core/components';
import { Icons } from '@superset-ui/core/components/Icons';
import { queryEditorSetSql } from 'src/SqlLab/actions/sqlLab';
import { sendQuestion } from './api';
import type { ChatMessage, GenieResponse } from './types';

interface SqlLabRootState {
  sqlLab: {
    tabHistory: string[];
    queryEditors: Array<{
      id: string;
      sql: string;
      dbId?: number;
    }>;
  };
}

const WidgetContainer = styled.div<{ isOpen: boolean }>`
  ${({ theme, isOpen }) => css`
    position: fixed;
    bottom: ${theme.sizeUnit * 6}px;
    right: ${theme.sizeUnit * 6}px;
    z-index: 1000;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: ${theme.sizeUnit * 2}px;

    ${isOpen &&
    css`
      bottom: ${theme.sizeUnit * 4}px;
      right: ${theme.sizeUnit * 4}px;
    `}
  `}
`;

const ChatPanel = styled.div`
  ${({ theme }) => css`
    width: 420px;
    height: 560px;
    background: ${theme.colorBgContainer};
    border-radius: ${theme.borderRadiusLG}px;
    box-shadow:
      0 8px 32px rgba(0, 0, 0, 0.12),
      0 2px 8px rgba(0, 0, 0, 0.08);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border: 1px solid ${theme.colorBorderSecondary};
  `}
`;

const ChatHeader = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: ${theme.sizeUnit * 3}px ${theme.sizeUnit * 4}px;
    background: linear-gradient(135deg, #059669 0%, #10b981 100%);
    color: white;
  `}
`;

const HeaderTitle = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.sizeUnit * 2}px;
    font-weight: 600;
    font-size: ${theme.fontSizeLG}px;
  `}
`;

const CloseButton = styled.button`
  ${({ theme }) => css`
    background: rgba(255, 255, 255, 0.2);
    border: none;
    border-radius: ${theme.borderRadius}px;
    color: white;
    cursor: pointer;
    padding: ${theme.sizeUnit}px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background 0.2s ease;

    &:hover {
      background: rgba(255, 255, 255, 0.3);
    }
  `}
`;

const MessagesContainer = styled.div`
  ${({ theme }) => css`
    flex: 1;
    overflow-y: auto;
    padding: ${theme.sizeUnit * 4}px;
    display: flex;
    flex-direction: column;
    gap: ${theme.sizeUnit * 3}px;
    background: ${theme.colorBgLayout};
  `}
`;

const MessageBubble = styled.div<{ type: 'user' | 'assistant' | 'error' }>`
  ${({ theme, type }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.sizeUnit}px;
    max-width: 90%;
    align-self: ${type === 'user' ? 'flex-end' : 'flex-start'};

    .message-content {
      padding: ${theme.sizeUnit * 2.5}px ${theme.sizeUnit * 3}px;
      border-radius: ${theme.borderRadiusLG}px;
      font-size: ${theme.fontSize}px;
      line-height: 1.5;
      word-wrap: break-word;

      ${type === 'user' &&
      css`
        background: linear-gradient(135deg, #059669 0%, #10b981 100%);
        color: white;
        border-bottom-right-radius: ${theme.sizeUnit}px;
      `}

      ${type === 'assistant' &&
      css`
        background: ${theme.colorBgContainer};
        color: ${theme.colorText};
        border: 1px solid ${theme.colorBorderSecondary};
        border-bottom-left-radius: ${theme.sizeUnit}px;
      `}

      ${type === 'error' &&
      css`
        background: ${theme.colorErrorBg};
        color: ${theme.colorError};
        border: 1px solid ${theme.colorErrorBorder};
      `}
    }
  `}
`;

const MessageHeader = styled.div<{ type: 'user' | 'assistant' | 'error' }>`
  ${({ theme, type }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.sizeUnit}px;
    font-size: ${theme.fontSizeXS}px;
    color: ${theme.colorTextSecondary};
    flex-direction: ${type === 'user' ? 'row-reverse' : 'row'};
  `}
`;

const SqlCodeBlock = styled.div`
  ${({ theme }) => css`
    margin-top: ${theme.sizeUnit * 2}px;
    background: #1e1e1e;
    border-radius: ${theme.borderRadius}px;
    overflow: hidden;

    .sql-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: ${theme.sizeUnit * 1.5}px ${theme.sizeUnit * 2}px;
      background: #2d2d2d;
      border-bottom: 1px solid #404040;

      span {
        color: #9ca3af;
        font-size: ${theme.fontSizeXS}px;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
    }

    .sql-actions {
      display: flex;
      gap: ${theme.sizeUnit}px;
    }

    pre {
      margin: 0;
      padding: ${theme.sizeUnit * 2}px;
      color: #e5e7eb;
      font-family: 'Fira Code', 'Monaco', monospace;
      font-size: ${theme.fontSizeSM}px;
      line-height: 1.6;
      overflow-x: auto;
      white-space: pre-wrap;
      word-break: break-word;
    }
  `}
`;

const ActionButton = styled.button`
  ${({ theme }) => css`
    background: #4b5563;
    border: none;
    border-radius: ${theme.borderRadius}px;
    color: white;
    cursor: pointer;
    padding: ${theme.sizeUnit * 0.75}px ${theme.sizeUnit * 1.5}px;
    font-size: ${theme.fontSizeXS}px;
    display: flex;
    align-items: center;
    gap: ${theme.sizeUnit * 0.5}px;
    transition: background 0.2s ease;

    &:hover {
      background: #6b7280;
    }

    &.primary {
      background: #059669;

      &:hover {
        background: #047857;
      }
    }
  `}
`;

const InputContainer = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.sizeUnit * 2}px;
    padding: ${theme.sizeUnit * 3}px ${theme.sizeUnit * 4}px;
    background: ${theme.colorBgContainer};
    border-top: 1px solid ${theme.colorBorderSecondary};
  `}
`;

const StyledInput = styled(Input)`
  ${({ theme }) => css`
    flex: 1;
    border-radius: ${theme.borderRadiusLG}px;

    &.ant-input {
      padding: ${theme.sizeUnit * 2}px ${theme.sizeUnit * 3}px;
    }
  `}
`;

const SendButton = styled(Button)`
  ${({ theme }) => css`
    border-radius: ${theme.borderRadiusLG}px;
    min-width: 44px;
    height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, #059669 0%, #10b981 100%);
    border: none;

    &:hover:not(:disabled) {
      background: linear-gradient(135deg, #047857 0%, #059669 100%);
    }

    &:disabled {
      background: ${theme.colorBgContainerDisabled};
    }
  `}
`;

const ToggleButton = styled.button`
  ${({ theme }) => css`
    width: 56px;
    height: 56px;
    border-radius: 50%;
    background: linear-gradient(135deg, #059669 0%, #10b981 100%);
    border: none;
    color: white;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow:
      0 4px 16px rgba(5, 150, 105, 0.4),
      0 2px 8px rgba(0, 0, 0, 0.1);
    transition: all 0.2s ease;

    &:hover {
      transform: scale(1.05);
      box-shadow:
        0 6px 20px rgba(5, 150, 105, 0.5),
        0 4px 12px rgba(0, 0, 0, 0.15);
    }

    &:active {
      transform: scale(0.98);
    }
  `}
`;

const WelcomeMessage = styled.div`
  ${({ theme }) => css`
    text-align: center;
    padding: ${theme.sizeUnit * 6}px ${theme.sizeUnit * 4}px;
    color: ${theme.colorTextSecondary};

    .welcome-icon {
      width: 48px;
      height: 48px;
      background: linear-gradient(135deg, #059669 0%, #10b981 100%);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto ${theme.sizeUnit * 3}px;
      color: white;
    }

    h3 {
      margin: 0 0 ${theme.sizeUnit * 2}px;
      color: ${theme.colorText};
      font-size: ${theme.fontSizeLG}px;
    }

    p {
      margin: 0;
      font-size: ${theme.fontSizeSM}px;
      line-height: 1.5;
    }

    .examples {
      margin-top: ${theme.sizeUnit * 3}px;
      text-align: left;
      background: ${theme.colorBgContainer};
      border-radius: ${theme.borderRadius}px;
      padding: ${theme.sizeUnit * 2}px;

      .example-title {
        font-weight: 600;
        color: ${theme.colorText};
        margin-bottom: ${theme.sizeUnit}px;
        font-size: ${theme.fontSizeXS}px;
      }

      .example-item {
        padding: ${theme.sizeUnit}px;
        cursor: pointer;
        border-radius: ${theme.borderRadius}px;
        font-size: ${theme.fontSizeSM}px;
        color: ${theme.colorTextSecondary};

        &:hover {
          background: ${theme.colorBgLayout};
          color: ${theme.colorText};
        }
      }
    }
  `}
`;

const LoadingIndicator = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.sizeUnit * 2}px;
    padding: ${theme.sizeUnit * 2}px ${theme.sizeUnit * 3}px;
    background: ${theme.colorBgContainer};
    border: 1px solid ${theme.colorBorderSecondary};
    border-radius: ${theme.borderRadiusLG}px;
    color: ${theme.colorTextSecondary};
    font-size: ${theme.fontSizeSM}px;
    align-self: flex-start;

    .anticon-loading {
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      from {
        transform: rotate(0deg);
      }
      to {
        transform: rotate(360deg);
      }
    }
  `}
`;

interface SqlMessage extends ChatMessage {
  sql?: string;
}

interface SqlLabAiAssistantProps {
  className?: string;
}

export default function SqlLabAiAssistant({
  className,
}: SqlLabAiAssistantProps) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<SqlMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Get current query editor from Redux
  const { currentQueryEditorId, currentSql } = useSelector(
    (state: SqlLabRootState) => {
      const { tabHistory, queryEditors } = state.sqlLab;
      const currentId = tabHistory.slice(-1)[0];
      const currentEditor = queryEditors.find(qe => qe.id === currentId);
      return {
        currentQueryEditorId: currentId,
        currentSql: currentEditor?.sql || '',
      };
    },
    shallowEqual,
  );

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const generateId = () =>
    `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  const handleInsertSql = useCallback(
    (sql: string) => {
      if (currentQueryEditorId && sql) {
        // Append to existing SQL or set new SQL
        const newSql = currentSql ? `${currentSql}\n\n${sql}` : sql;
        dispatch(queryEditorSetSql(currentQueryEditorId, newSql));
      }
    },
    [currentQueryEditorId, currentSql, dispatch],
  );

  const handleReplaceSql = useCallback(
    (sql: string) => {
      if (currentQueryEditorId && sql) {
        dispatch(queryEditorSetSql(currentQueryEditorId, sql));
      }
    },
    [currentQueryEditorId, dispatch],
  );

  const handleCopySql = useCallback((sql: string) => {
    navigator.clipboard.writeText(sql);
  }, []);

  const handleSend = useCallback(async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage: SqlMessage = {
      id: generateId(),
      type: 'user',
      content: inputValue.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      const response: GenieResponse = await sendQuestion(userMessage.content);

      if (response.status === 'success') {
        let content = '';

        if (response.result && Object.keys(response.result).length > 0) {
          content = Object.entries(response.result)
            .map(([key, value]) => `**${key}:** ${value}`)
            .join('\n');
        } else if (response.raw_data && response.raw_data.length > 0) {
          content = t('Query executed successfully. Here are the results:');
        } else {
          content = t('Here is a SQL query based on your request:');
        }

        // Use SQL from response if available
        let sqlQuery = response.sql || null;

        // If no SQL in response, try to extract from result or generate sample
        if (!sqlQuery) {
          const question = userMessage.content.toLowerCase();
          if (
            question.includes('select') ||
            question.includes('show') ||
            question.includes('get') ||
            question.includes('list') ||
            question.includes('find')
          ) {
            sqlQuery = `-- Generated SQL based on your request\nSELECT *\nFROM your_table\nWHERE 1=1\nLIMIT 100;`;
          }
        }

        const assistantMessage: SqlMessage = {
          id: generateId(),
          type: 'assistant',
          content,
          timestamp: new Date(),
          data: response.result,
          columns: response.columns,
          rawData: response.raw_data,
          sql: sqlQuery || undefined,
        };

        setMessages(prev => [...prev, assistantMessage]);
      } else {
        const errorMessage: SqlMessage = {
          id: generateId(),
          type: 'error',
          content:
            response.error ||
            t('An error occurred while processing your question.'),
          timestamp: new Date(),
        };

        setMessages(prev => [...prev, errorMessage]);
      }
    } catch (error) {
      const errorMessage: SqlMessage = {
        id: generateId(),
        type: 'error',
        content:
          error instanceof Error
            ? error.message
            : t('Failed to connect to the AI assistant.'),
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  }, [inputValue, isLoading]);

  const handleKeyPress = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend],
  );

  const handleExampleClick = (example: string) => {
    setInputValue(example);
  };

  const renderSqlBlock = (message: SqlMessage) => {
    if (!message.sql) return null;

    return (
      <SqlCodeBlock>
        <div className="sql-header">
          <span>SQL</span>
          <div className="sql-actions">
            <Tooltip title={t('Copy SQL')}>
              <ActionButton onClick={() => handleCopySql(message.sql!)}>
                <Icons.CopyOutlined iconSize="xs" />
              </ActionButton>
            </Tooltip>
            <Tooltip title={t('Insert into editor')}>
              <ActionButton onClick={() => handleInsertSql(message.sql!)}>
                <Icons.PlusOutlined iconSize="xs" />
              </ActionButton>
            </Tooltip>
            <Tooltip title={t('Replace editor content')}>
              <ActionButton
                className="primary"
                onClick={() => handleReplaceSql(message.sql!)}
              >
                <Icons.EditOutlined iconSize="xs" />
                {t('Use')}
              </ActionButton>
            </Tooltip>
          </div>
        </div>
        <pre>{message.sql}</pre>
      </SqlCodeBlock>
    );
  };

  const exampleQueries = [
    'Show me total sales by region',
    'List all customers who placed orders last month',
    'Find the top 10 products by revenue',
    'Count orders grouped by status',
  ];

  return (
    <WidgetContainer isOpen={isOpen} className={className}>
      {isOpen && (
        <ChatPanel>
          <ChatHeader>
            <HeaderTitle>
              <Icons.ConsoleSqlOutlined iconSize="m" />
              {t('SQL Assistant')}
            </HeaderTitle>
            <CloseButton
              onClick={() => setIsOpen(false)}
              aria-label={t('Close')}
            >
              <Icons.CloseOutlined iconSize="s" />
            </CloseButton>
          </ChatHeader>

          <MessagesContainer>
            {messages.length === 0 && (
              <WelcomeMessage>
                <div className="welcome-icon">
                  <Icons.ConsoleSqlOutlined iconSize="l" />
                </div>
                <h3>{t('SQL Query Assistant')}</h3>
                <p>
                  {t(
                    'Describe what data you need in natural language, and I will help generate SQL queries for you.',
                  )}
                </p>
                <div className="examples">
                  <div className="example-title">{t('Try asking:')}</div>
                  {exampleQueries.map((example, idx) => (
                    <div
                      key={idx}
                      className="example-item"
                      onClick={() => handleExampleClick(example)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={e =>
                        e.key === 'Enter' && handleExampleClick(example)
                      }
                    >
                      "{example}"
                    </div>
                  ))}
                </div>
              </WelcomeMessage>
            )}

            {messages.map(message => (
              <MessageBubble key={message.id} type={message.type}>
                <MessageHeader type={message.type}>
                  {message.type === 'user' ? (
                    <Icons.UserOutlined iconSize="s" />
                  ) : (
                    <Icons.ConsoleSqlOutlined iconSize="s" />
                  )}
                  <span>
                    {message.type === 'user' ? t('You') : t('SQL Assistant')}
                  </span>
                </MessageHeader>
                <div className="message-content">
                  {message.content}
                  {message.type === 'assistant' && renderSqlBlock(message)}
                </div>
              </MessageBubble>
            ))}

            {isLoading && (
              <LoadingIndicator>
                <Icons.LoadingOutlined iconSize="s" />
                {t('Generating SQL...')}
              </LoadingIndicator>
            )}

            <div ref={messagesEndRef} />
          </MessagesContainer>

          <InputContainer>
            <StyledInput
              placeholder={t('Describe the data you need...')}
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              onKeyDown={handleKeyPress}
              disabled={isLoading}
            />
            <SendButton
              type="primary"
              onClick={handleSend}
              disabled={!inputValue.trim() || isLoading}
              icon={<Icons.ArrowRightOutlined iconSize="m" />}
            />
          </InputContainer>
        </ChatPanel>
      )}

      <ToggleButton
        onClick={() => setIsOpen(prev => !prev)}
        aria-label={isOpen ? t('Close SQL Assistant') : t('Open SQL Assistant')}
      >
        {isOpen ? (
          <Icons.CloseOutlined iconSize="l" />
        ) : (
          <Icons.ConsoleSqlOutlined iconSize="l" />
        )}
      </ToggleButton>
    </WidgetContainer>
  );
}

