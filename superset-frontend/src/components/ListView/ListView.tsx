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
import { t } from '@superset-ui/core';
import { styled, Alert, css } from '@apache-superset/core/ui';
import { useCallback, useEffect, useRef, useState, ReactNode } from 'react';
import { Segmented } from 'antd';
import TableCollection from '@superset-ui/core/components/TableCollection';
import BulkTagModal from 'src/features/tags/BulkTagModal';
import {
  Button,
  Checkbox,
  Icons,
  EmptyState,
  Loading,
  type EmptyStateProps,
} from '@superset-ui/core/components';
import CardCollection from './CardCollection';
import FilterControls from './Filters';
import {
  ListViewFetchDataConfig as FetchDataConfig,
  ListViewFilters as Filters,
  SortColumn,
  ViewModeType,
} from './types';
import { ListViewError, useListViewState } from './utils';

const ListViewStyles = styled.div`
  ${({ theme }) => `
    display: grid;
    text-align: center;
    background-color: ${theme.colorBgLayout};
    padding-top: ${theme.paddingXS}px;
    padding-right: 0;

    .superset-list-view {
      text-align: left;
      border-radius: 4px 0;
      margin: 0 ${theme.sizeUnit * 4}px;
      padding-right: 0;

      /* Prevent endless scrolling in card view */
      &.card-view {
        overflow: hidden;
      }

      .header {
        display: flex !important;
        align-items: center !important;
        position: relative !important;
        background-color: #ffffff !important;
        padding: 16px !important;
        margin-bottom: 16px !important;
        width: 100% !important;
        max-width: 100% !important;
        overflow: visible !important;

        & .controls {
          display: flex !important;
          flex-direction: row !important;
          flex-wrap: nowrap !important;
          align-items: center;
          column-gap: ${theme.sizeUnit * 2}px;
          width: 100%;
          max-width: 100%;
          min-width: 0;
          overflow: visible;
          
          > * {
            flex-shrink: 0;
          }
        }
      }

      .body.empty table {
        margin-bottom: 0;
      }

      .body {
        overflow-x: auto;
        overflow-y: hidden;
        padding-right: 0;

        /* Prevent endless scrolling in card view */
        &.card-view {
          overflow: hidden;
        }
      }

      .ant-empty {
        .ant-empty-image {
          height: auto;
        }
      }
    }

    .pagination-container {
      display: flex;
      flex-direction: column;
      justify-content: center;
      margin-bottom: ${theme.sizeUnit * 4}px;
    }

    .row-count-container {
      margin-top: ${theme.sizeUnit * 2}px;
      color: ${theme.colorText};
    }
  `}
`;

const FullPageLoadingWrapper = styled.div`
  ${({ theme }) => `
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 50vh;
    padding: ${theme.sizeUnit * 16}px;
  `}
`;

const BulkSelectWrapper = styled(Alert)`
  ${({ theme }) => `
    border-radius: 0;
    margin-bottom: 0;
    color: ${theme.colorText};
    background-color: ${theme.colorPrimaryBg};

    .selectedCopy {
      display: inline-block;
      padding: ${theme.sizeUnit * 2}px 0;
    }

    .deselect-all, .tag-btn {
      color: ${theme.colorPrimary};
      margin-left: ${theme.sizeUnit * 4}px;
    }

    .divider {
      margin: ${`${-theme.sizeUnit * 2}px 0 ${-theme.sizeUnit * 2}px ${theme.sizeUnit * 4}px`};
      width: 1px;
      height: ${theme.sizeUnit * 8}px;
      box-shadow: inset -1px 0px 0px ${theme.colorBorder};
      display: inline-flex;
      vertical-align: middle;
      position: relative;
    }

    .ant-alert-close-icon {
      margin-top: ${theme.sizeUnit * 1.5}px;
    }
  `}
`;

const bulkSelectColumnConfig = {
  Cell: ({ row }: any) => (
    <Checkbox {...row.getToggleRowSelectedProps()} id={row.id} />
  ),
  Header: ({ getToggleAllRowsSelectedProps }: any) => (
    <Checkbox
      {...getToggleAllRowsSelectedProps()}
      id="header-toggle-all"
      data-test="header-toggle-all"
    />
  ),
  id: 'selection',
  size: 'sm',
};

const StyledSegmented = styled(Segmented)`
  ${({ theme }) => css`
    background-color: #f8f8f9;
    border: none;
    border-radius: ${theme.sizeUnit * 2}px;
    padding: 0;
    
    .ant-segmented-item {
      height: 32px;
      min-height: 32px;
      padding: 0 !important;
      margin: 0 !important;
      font-size: 14px;
      font-weight: 500;
      font-family: 'Inter', sans-serif;
      line-height: 1.4;
      border-radius: ${theme.sizeUnit}px;
      color: #5f697b;
      background-color: transparent;
      transition: background-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      white-space: nowrap;
      box-sizing: border-box;
    }

    .ant-segmented-item-selected {
      background-color: #ffffff !important;
      color: #434f64 !important;
      font-weight: 500 !important;
      box-shadow: 0px 4px 4px 0px rgba(0, 0, 0, 0.08) !important;
      padding: 0 !important;
    }

    .ant-segmented-item:hover:not(.ant-segmented-item-selected) {
      color: #434f64;
    }
  `}
`;

const ViewModeContainer = styled.div`
  ${({ theme }) => css`
    padding-right: 0;
    display: flex;
    align-items: center;
    white-space: nowrap;
  `}
`;

const EmptyWrapper = styled.div`
  ${({ theme }) => `
    padding: ${theme.sizeUnit * 40}px 0;

    &.table {
      background: ${theme.colorBgContainer};
    }
  `}
`;

const ViewModeToggle = ({
  mode,
  setMode,
}: {
  mode: 'table' | 'card';
  setMode: (mode: 'table' | 'card') => void;
}) => (
  <ViewModeContainer>
    <StyledSegmented
      value={mode}
      onChange={(value) => setMode(value as 'table' | 'card')}
      options={[
        {
          label: <Icons.AppstoreOutlined iconSize="l" />,
          value: 'card',
        },
        {
          label: <Icons.UnorderedListOutlined iconSize="l" />,
          value: 'table',
        },
      ]}
    />
  </ViewModeContainer>
);

export interface ListViewProps<T extends object = any> {
  columns: any[];
  data: T[];
  count: number;
  pageSize: number;
  fetchData: (conf: FetchDataConfig) => any;
  refreshData: () => void;
  addSuccessToast: (msg: string) => void;
  addDangerToast: (msg: string) => void;
  loading: boolean;
  className?: string;
  initialSort?: SortColumn[];
  filters?: Filters;
  bulkActions?: Array<{
    key: string;
    name: ReactNode;
    onSelect: (rows: any[]) => any;
    type?: 'primary' | 'secondary' | 'danger';
  }>;
  bulkSelectEnabled?: boolean;
  disableBulkSelect?: () => void;
  renderBulkSelectCopy?: (selects: any[]) => ReactNode;
  renderCard?: (row: T & { loading: boolean }) => ReactNode;
  defaultViewMode?: ViewModeType;
  highlightRowId?: number;
  showThumbnails?: boolean;
  emptyState?: EmptyStateProps;
  columnsForWrapText?: string[];
  enableBulkTag?: boolean;
  bulkTagResourceName?: string;
  renderControls?: (controls: ReactNode) => ReactNode;
}

export function ListView<T extends object = any>({
  columns,
  data,
  count,
  pageSize: initialPageSize,
  fetchData,
  refreshData,
  loading,
  initialSort = [],
  className = '',
  filters = [],
  bulkActions = [],
  bulkSelectEnabled = false,
  disableBulkSelect = () => {},
  renderBulkSelectCopy = selected => t('%s Selected', selected.length),
  renderCard,
  showThumbnails,
  defaultViewMode = 'card',
  highlightRowId,
  emptyState,
  columnsForWrapText,
  enableBulkTag = false,
  bulkTagResourceName,
  addSuccessToast,
  addDangerToast,
  renderControls,
}: ListViewProps<T>) {
  const {
    getTableProps,
    getTableBodyProps,
    headerGroups,
    rows,
    prepareRow,
    pageCount = 1,
    gotoPage,
    applyFilterValue,
    setSortBy,
    selectedFlatRows,
    toggleAllRowsSelected,
    setViewMode,
    state: { pageIndex, pageSize, internalFilters, sortBy, viewMode },
    query,
  } = useListViewState({
    bulkSelectColumnConfig,
    bulkSelectMode: bulkSelectEnabled && Boolean(bulkActions.length),
    columns,
    count,
    data,
    fetchData,
    initialPageSize,
    initialSort,
    initialFilters: filters,
    renderCard: Boolean(renderCard),
    defaultViewMode,
  });
  const allowBulkTagActions = bulkTagResourceName && enableBulkTag;
  const filterable = Boolean(filters.length);
  if (filterable) {
    const columnAccessors = columns.reduce(
      (acc, col) => ({ ...acc, [col.id || col.accessor]: true }),
      {},
    );
    filters.forEach(f => {
      if (!columnAccessors[f.id]) {
        throw new ListViewError(
          `Invalid filter config, ${f.id} is not present in columns`,
        );
      }
    });
  }

  const filterControlsRef = useRef<{ clearFilters: () => void }>(null);

  const handleClearFilterControls = useCallback(() => {
    if (query.filters) {
      filterControlsRef.current?.clearFilters();
    }
  }, [query.filters]);

  const cardViewEnabled = Boolean(renderCard);
  const [showBulkTagModal, setShowBulkTagModal] = useState<boolean>(false);

  // Render controls externally if renderControls callback is provided
  const renderControlsRef = useRef(renderControls);
  const prevControlsKeyRef = useRef<string>('');

  // Keep ref updated
  useEffect(() => {
    renderControlsRef.current = renderControls;
  }, [renderControls]);

  useEffect(() => {
    if (renderControlsRef.current) {
      // Create a key to detect if controls actually changed
      const controlsKey = JSON.stringify({
        cardViewEnabled,
        filterable,
        filtersLength: filters.length,
        internalFiltersLength: internalFilters.length,
        viewMode,
        sortByLength: sortBy.length,
      });

      // Only update if controls actually changed
      if (controlsKey !== prevControlsKeyRef.current) {
        const controls = (
          <>
            {cardViewEnabled && (
              <ViewModeToggle mode={viewMode} setMode={setViewMode} />
            )}
            <div className="controls" data-test="filters-select">
              {filterable && (
                <FilterControls
                  ref={filterControlsRef}
                  filters={filters}
                  internalFilters={internalFilters}
                  updateFilterValue={applyFilterValue}
                />
              )}
            </div>
          </>
        );
        prevControlsKeyRef.current = controlsKey;
        renderControlsRef.current(controls);
      }
    }
  }, [
    cardViewEnabled,
    filterable,
    filters,
    internalFilters,
    applyFilterValue,
    viewMode,
    sortBy,
  ]);

  useEffect(() => {
    // discard selections if bulk select is disabled
    if (!bulkSelectEnabled) toggleAllRowsSelected(false);
  }, [bulkSelectEnabled, toggleAllRowsSelected]);

  useEffect(() => {
    if (!loading && pageIndex > pageCount - 1 && pageCount > 0) {
      gotoPage(0);
    }
  }, [gotoPage, loading, pageCount, pageIndex]);

  return (
    <ListViewStyles>
      {allowBulkTagActions && (
        <BulkTagModal
          show={showBulkTagModal}
          selected={selectedFlatRows}
          refreshData={refreshData}
          resourceName={bulkTagResourceName}
          addSuccessToast={addSuccessToast}
          addDangerToast={addDangerToast}
          onHide={() => setShowBulkTagModal(false)}
        />
      )}
      <div data-test={className} className={`superset-list-view ${className} ${viewMode === 'card' ? 'card-view' : ''}`}>
        {!renderControls && (
          <div className="header">
            {cardViewEnabled && (
              <ViewModeToggle mode={viewMode} setMode={setViewMode} />
            )}
            <div className="controls" data-test="filters-select">
              {filterable && (
                <FilterControls
                  ref={filterControlsRef}
                  filters={filters}
                  internalFilters={internalFilters}
                  updateFilterValue={applyFilterValue}
                />
              )}
            </div>
          </div>
        )}
        <div className={`body ${rows.length === 0 ? 'empty' : ''} ${viewMode === 'card' ? 'card-view' : ''}`}>
          {bulkSelectEnabled && (
            <BulkSelectWrapper
              data-test="bulk-select-controls"
              type="info"
              closable
              showIcon={false}
              onClose={disableBulkSelect}
              message={
                <>
                  <div className="selectedCopy" data-test="bulk-select-copy">
                    {renderBulkSelectCopy(selectedFlatRows)}
                  </div>
                  {Boolean(selectedFlatRows.length) && (
                    <>
                      <span
                        data-test="bulk-select-deselect-all"
                        style={{ cursor: 'pointer' }}
                        role="button"
                        tabIndex={0}
                        className="deselect-all"
                        onClick={() => toggleAllRowsSelected(false)}
                      >
                        {t('Deselect all')}
                      </span>
                      <div className="divider" />
                      {bulkActions.map(action => (
                        <Button
                          data-test="bulk-select-action"
                          key={action.key}
                          buttonStyle={action.type}
                          cta
                          onClick={() =>
                            action.onSelect(
                              selectedFlatRows.map((r: any) => r.original),
                            )
                          }
                        >
                          {action.name}
                        </Button>
                      ))}
                      {enableBulkTag && (
                        <span
                          data-test="bulk-select-tag-btn"
                          role="button"
                          style={{ cursor: 'pointer' }}
                          tabIndex={0}
                          className="tag-btn"
                          onClick={() => setShowBulkTagModal(true)}
                        >
                          {t('Add Tag')}
                        </span>
                      )}
                    </>
                  )}
                </>
              }
            />
          )}
          {viewMode === 'card' && (
            <CardCollection
              bulkSelectEnabled={bulkSelectEnabled}
              prepareRow={prepareRow}
              renderCard={renderCard}
              rows={rows}
              loading={loading}
              showThumbnails={showThumbnails}
            />
          )}
          {viewMode === 'table' && (
            <>
              {loading && rows.length === 0 ? (
                <FullPageLoadingWrapper>
                  <Loading />
                </FullPageLoadingWrapper>
              ) : (
                <TableCollection
                  getTableProps={getTableProps}
                  getTableBodyProps={getTableBodyProps}
                  prepareRow={prepareRow}
                  headerGroups={headerGroups}
                  setSortBy={setSortBy}
                  rows={rows}
                  columns={columns}
                  loading={loading && rows.length > 0}
                  highlightRowId={highlightRowId}
                  columnsForWrapText={columnsForWrapText}
                  bulkSelectEnabled={bulkSelectEnabled}
                  selectedFlatRows={selectedFlatRows}
                  toggleRowSelected={(rowId, value) => {
                    const row = rows.find((r: any) => r.id === rowId);
                    if (row) {
                      prepareRow(row);
                      (row as any).toggleRowSelected(value);
                    }
                  }}
                  toggleAllRowsSelected={toggleAllRowsSelected}
                  pageIndex={pageIndex}
                  pageSize={pageSize}
                  totalCount={count}
                  onPageChange={newPageIndex => {
                    gotoPage(newPageIndex);
                  }}
                />
              )}
            </>
          )}
          {!loading && rows.length === 0 && (
            <EmptyWrapper className={viewMode} data-test="empty-state">
              {query.filters ? (
                <EmptyState
                  title={t('No results match your filter criteria')}
                  description={t('Try different criteria to display results.')}
                  size="large"
                  image="filter-results.svg"
                  buttonAction={() => handleClearFilterControls()}
                  buttonText={t('clear all filters')}
                />
              ) : (
                <EmptyState
                  {...emptyState}
                  title={emptyState?.title || t('No Data')}
                  size="large"
                  image={emptyState?.image || 'filter-results.svg'}
                />
              )}
            </EmptyWrapper>
          )}
        </div>
      </div>
    </ListViewStyles>
  );
}
