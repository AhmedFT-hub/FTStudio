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
import {
  useState,
  useCallback,
  useEffect,
  forwardRef,
  useImperativeHandle,
  type RefObject,
} from 'react';

import { t } from '@superset-ui/core';
import { Select } from 'antd';
import { ListViewFilter as Filter, SelectOption } from '../types';
import type { BaseFilter, FilterHandler } from './types';
import { FilterContainer } from './Base';
import { SELECT_WIDTH } from '../utils';

interface SelectFilterProps extends BaseFilter {
  fetchSelects?: Filter['fetchSelects'];
  name?: string;
  onSelect: (selected: SelectOption | undefined, isClear?: boolean) => void;
  paginate?: boolean;
  selects: Filter['selects'];
  loading?: boolean;
  dropdownStyle?: React.CSSProperties;
}

function SelectFilter(
  {
    Header,
    name,
    fetchSelects,
    initialValue,
    onSelect,
    selects = [],
    loading = false,
    dropdownStyle,
  }: SelectFilterProps,
  ref: RefObject<FilterHandler>,
) {
  const [selectedOption, setSelectedOption] = useState(initialValue);
  const [asyncOptions, setAsyncOptions] = useState<SelectOption[]>([]);
  const [asyncLoading, setAsyncLoading] = useState(false);

  const onChange = (value: any) => {
    if (value === undefined || value === null) {
      onSelect(undefined, true);
      setSelectedOption(undefined);
      return;
    }
    
    let option: SelectOption | undefined;
    if (fetchSelects) {
      // For async selects, find the option from asyncOptions
      option = asyncOptions.find(opt => opt.value === value);
    } else {
      // For regular selects, find from selects array
      option = selects.find(opt => opt.value === value);
    }
    
    if (option) {
      onSelect({ label: option.label, value: option.value });
      setSelectedOption({ label: option.label, value: option.value });
    }
  };

  const onClear = () => {
    onSelect(undefined, true);
    setSelectedOption(undefined);
  };

  useImperativeHandle(ref, () => ({
    clearFilter: () => {
      onClear();
    },
  }));

  // Handle async select search
  const handleSearch = useCallback(
    async (value: string) => {
      if (!fetchSelects) return;
      
      setAsyncLoading(true);
      try {
        const result = await fetchSelects(value, 0, 50);
        setAsyncOptions(result.data);
      } catch (error) {
        console.error('Error fetching selects:', error);
        setAsyncOptions([]);
      } finally {
        setAsyncLoading(false);
      }
    },
    [fetchSelects],
  );

  // Initial load for async selects
  useEffect(() => {
    if (fetchSelects) {
      handleSearch('');
    }
  }, [fetchSelects, handleSearch]);

  const filterLabel = typeof Header === 'string' ? Header : name || t('Filter');
  const placeholder = filterLabel;
  const options = fetchSelects ? asyncOptions : selects;
  const selectValue = selectedOption?.value;

  return (
    <FilterContainer
      data-test="select-filter-container"
      width={SELECT_WIDTH}
      justify="center"
      align="start"
    >
      <Select
          allowClear
          data-test="filters-select"
          onChange={onChange}
          onClear={onClear}
        options={options}
          placeholder={placeholder}
          dropdownStyle={dropdownStyle}
          showSearch
        value={selectValue}
        loading={loading || asyncLoading}
        filterOption={!fetchSelects}
        onSearch={fetchSelects ? handleSearch : undefined}
        style={{ width: '100%' }}
        aria-label={filterLabel}
        />
    </FilterContainer>
  );
}
export default forwardRef(SelectFilter);
