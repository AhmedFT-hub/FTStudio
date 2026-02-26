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
import { useState, useEffect, useMemo } from 'react';
import { styled, css, useTheme } from '@apache-superset/core/ui';
import { getUrlParam } from 'src/utils/urlUtils';
import { Tooltip, Grid, Row, Col, Image } from '@superset-ui/core/components';
import { GenericLink } from 'src/components';
import { NavLink, useLocation, useHistory } from 'react-router-dom';
import { Typography } from '@superset-ui/core/components/Typography';
import { useUiConfig } from 'src/components/UiConfigContext';
import { URL_PARAMS } from 'src/constants';
import { Segmented } from 'antd';
import { LayoutDashboard, ChartPie, Database } from 'lucide-react';
import {
  MenuObjectChildProps,
  MenuObjectProps,
  MenuData,
} from 'src/types/bootstrapTypes';
import RightMenu from './RightMenu';

interface MenuProps {
  data: MenuData;
  isFrontendRoute?: (path?: string) => boolean;
}

const StyledHeader = styled.header`
  ${({ theme }) => css`
    background-color: ${theme.colorBgContainer};
    border-bottom: 1px solid ${theme.colorBorderSecondary};
    padding: 0 ${theme.sizeUnit * 4}px;
    z-index: 10;

    &:nth-last-of-type(2) nav {
      margin-bottom: 2px;
    }

    .caret {
      display: none;
    }
  `}
`;

const StyledBrandText = styled.div`
  ${({ theme }) => css`
    border-left: 1px solid ${theme.colorBorderSecondary};
    border-right: 1px solid ${theme.colorBorderSecondary};
    height: 100%;
    color: ${theme.colorText};
    padding-left: ${theme.sizeUnit * 4}px;
    padding-right: ${theme.sizeUnit * 4}px;
    font-size: ${theme.fontSizeLG}px;
    float: left;
    display: flex;
    flex-direction: column;
    justify-content: center;

    span {
      max-width: ${theme.sizeUnit * 58}px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    @media (max-width: 1127px) {
      display: none;
    }
  `}
`;

const SegmentedWrapper = styled.div`
  ${() => css`
    margin: 0;
    padding: 0;
    padding-left: 40px;
    display: inline-flex;
    position: relative;
    left: 0;
    right: 0;
  `}
`;

const StyledSegmented = styled(Segmented)`
  ${({ theme }) => css`
    display: inline-flex;
    justify-content: center;
    align-items: center;
    gap: 0;
    padding: ${theme.sizeUnit * 0.8}px;
    padding-right: ${theme.sizeUnit * 0.8}px !important;
    background-color: #f8f8f9;
    border: none;
    border-radius: ${theme.sizeUnit * 1.6}px;
    margin: 0 !important;
    width: auto;
    max-width: fit-content;
    min-width: fit-content;
    box-sizing: border-box;

    .ant-segmented-group {
      margin: 0 !important;
      padding: 0 !important;
      display: flex;
      align-items: center;
    }

    .ant-segmented-item-group {
      margin: 0 !important;
      padding: 0 !important;
      display: flex;
      align-items: center;
    }

    .ant-segmented-item-group-list {
      gap: 0;
        display: flex;
        align-items: center;
    }

    .ant-segmented-item {
      height: 26px;
      min-height: 26px;
      padding: 8px 8px !important;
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
      text-align: center;
      flex-shrink: 0;
      box-sizing: border-box;
      width: auto;
      min-width: fit-content;
    }

    .ant-segmented-item-label {
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      width: 100%;
      height: 100%;
      white-space: nowrap;
      gap: ${theme.sizeUnit * 0.5}px;
    }

    .ant-segmented-item + .ant-segmented-item {
      margin-left: 0 !important;
    }

    .ant-segmented-item-label svg {
      flex-shrink: 0;
      display: block;
      margin: 0;
      padding: 0;
      align-self: center;
    }

    .ant-segmented-item-label > * {
      display: flex;
      align-items: center;
      line-height: 1;
    }

    .ant-segmented-item-selected {
      background-color: #ffffff !important;
      color: #434f64 !important;
      font-weight: 500 !important;
      box-shadow: 0px 4px 4px 0px rgba(0, 0, 0, 0.08) !important;
      padding: 8px 8px !important;
      height: 26px !important;
      min-height: 26px !important;
      box-sizing: border-box !important;
      width: auto !important;
      min-width: fit-content !important;
    }

    .ant-segmented-item-selected .ant-segmented-item-label {
      color: #434f64 !important;
      }

    .ant-segmented-item:hover:not(.ant-segmented-item-selected) {
      color: #434f64;
    }

    .ant-segmented-item:hover:not(.ant-segmented-item-selected) .ant-segmented-item-label {
      color: #434f64;
    }
  `}
`;

const StyledBrandWrapper = styled.div<{ margin?: string }>`
  ${({ margin }) => css`
    height: ${margin ? 'auto' : '100%'};
    margin: ${margin ?? 0};
  `}
`;

const StyledBrandLink = styled(GenericLink)`
  ${({ theme }) => css`
    align-items: center;
    display: flex;
    height: 100%;
    justify-content: center;

    &:focus {
      border-color: transparent;
    }

    &:focus-visible {
      border-color: ${theme.colorPrimaryText};
    }
  `}
`;

const StyledRow = styled(Row)`
  height: 100%;
`;

const StyledCol = styled(Col)`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: ${theme.sizeUnit * 4}px;
    position: relative;
    padding-right: 0 !important;
    margin-right: 0 !important;
    width: 100%;
  `}
`;

const StyledImage = styled(Image)`
  object-fit: contain;
`;

const { useBreakpoint } = Grid;

export function Menu({
  data: {
    menu,
    brand,
    navbar_right: navbarRight,
    settings,
    environment_tag: environmentTag,
  },
  isFrontendRoute = () => false,
}: MenuProps) {
  const screens = useBreakpoint();
  const uiConfig = useUiConfig();
  const theme = useTheme();
  const history = useHistory();
  const location = useLocation();

  enum Paths {
    Explore = '/explore',
    Dashboard = '/dashboard',
    Chart = '/chart',
    Datasets = '/tablemodelview',
    SqlLab = '/sqllab',
    SavedQueries = '/savedqueryview',
  }

  const [selectedValue, setSelectedValue] = useState<string>('');
  
  useEffect(() => {
    const path = location.pathname;
    switch (true) {
      case path.startsWith(Paths.Dashboard):
        setSelectedValue('Dashboards');
        break;
      case path.startsWith(Paths.Chart) || path.startsWith(Paths.Explore):
        setSelectedValue('Charts');
        break;
      case path.startsWith(Paths.Datasets):
        setSelectedValue('Datasets');
        break;
      case path.startsWith(Paths.SqlLab) || path.startsWith(Paths.SavedQueries):
        setSelectedValue('SQL');
        break;
      default:
        setSelectedValue('');
    }
  }, [location.pathname]);

  // Map labels to icons
  const getIconForLabel = (label: string) => {
    const labelLower = label.toLowerCase();
    if (labelLower.includes('dashboard') || labelLower === 'dashboards' || labelLower === 'vistas') {
      return <LayoutDashboard size={14} />;
    }
    if (labelLower.includes('chart') || labelLower === 'charts' || labelLower === 'widgets') {
      return <ChartPie size={14} />;
    }
    if (labelLower.includes('dataset') || labelLower === 'datasets' || labelLower === 'sources') {
      return <Database size={14} />;
    }
    return null;
  };

  // Build Segmented options from menu items
  const segmentedOptions = useMemo(() => {
    const options = menu
      .map(item => {
        // If item has a direct URL, use it
        if (item.url) {
      return {
            label: item.label,
            value: item.label,
            url: item.url,
            isFrontendRoute: isFrontendRoute(item.url),
            icon: getIconForLabel(item.label),
      };
    }
        // If item has childs, use the first child's URL
        if (item.childs && item.childs.length > 0) {
          const firstChild = item.childs.find(
            (child): child is MenuObjectChildProps =>
              typeof child !== 'string' && child.url
          );
          if (firstChild && typeof firstChild !== 'string') {
      return {
              label: item.label,
              value: item.label,
              url: firstChild.url || '',
              isFrontendRoute: isFrontendRoute(firstChild.url),
              icon: getIconForLabel(item.label),
      };
    }
        }
        return null;
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
    
    return options;
  }, [menu, isFrontendRoute]);

  const handleSegmentedChange = (value: string) => {
    try {
      const option = segmentedOptions.find(opt => opt.value === value);
      if (option) {
        setSelectedValue(value);
        if (option.isFrontendRoute) {
          history.push(option.url);
        } else {
          window.location.href = option.url;
        }
      } else {
        // Fallback: just set the value if option not found
        setSelectedValue(value);
      }
    } catch (error) {
      console.error('Error in handleSegmentedChange:', error);
      // Prevent breaking - just update the selected value
      setSelectedValue(value);
    }
  };

  const renderBrand = () => {
    let link;
    if (theme.brandLogoUrl) {
      link = (
        <StyledBrandWrapper margin={theme.brandLogoMargin}>
          <StyledBrandLink to="/dashboard/list/">
            <StyledImage
              preview={false}
              src={theme.brandLogoUrl}
              alt={theme.brandLogoAlt || 'Apache Superset'}
              height={theme.brandLogoHeight}
            />
          </StyledBrandLink>
        </StyledBrandWrapper>
      );
    } else if (isFrontendRoute(window.location.pathname)) {
      // ---------------------------------------------------------------------------------
      // TODO: deprecate this once Theme is fully rolled out
      // Kept as is for backwards compatibility with the old theme system / superset_config.py
      link = (
        <GenericLink className="navbar-brand" to="/dashboard/list/">
          <StyledImage preview={false} src={brand.icon} alt={brand.alt} />
        </GenericLink>
      );
    } else {
      link = (
        <Typography.Link
          className="navbar-brand"
          href="/dashboard/list/"
          tabIndex={-1}
        >
          <StyledImage preview={false} src={brand.icon} alt={brand.alt} />
        </Typography.Link>
      );
    }
    // ---------------------------------------------------------------------------------
    return <>{link}</>;
  };

  // Hide main header when viewing a dashboard or chart detail page (but not on list pages)
  // Use window.location.pathname to get the full pathname (not affected by Router basename)
  // NOTE: This check must be AFTER all hooks are called (React rules of hooks)
  const standalone = getUrlParam(URL_PARAMS.standalone);
  const fullPathname = window.location.pathname;
  
  // Check for dashboard pages
  const isDashboardListPage = fullPathname.includes('/dashboard/list');
  const isDashboardDetailPage = 
    fullPathname.includes('/superset/dashboard/') ||
    (fullPathname.match(/\/dashboard\/\d+/) && !isDashboardListPage) || // Matches /dashboard/11, /dashboard/123, etc.
    (fullPathname.startsWith('/dashboard/') && !isDashboardListPage && !fullPathname.startsWith('/dashboard/list'));
  
  // Check for chart/explore pages (exclude chart list page)
  const isChartListPage = fullPathname.includes('/chart/list');
  const isChartDetailPage = 
    fullPathname.includes('/explore/') ||
    fullPathname.includes('/superset/explore/') ||
    fullPathname.includes('/chart/add') ||
    fullPathname.includes('/superset/chart/add') ||
    (fullPathname.startsWith('/chart/') && !isChartListPage && !fullPathname.startsWith('/chart/list'));
  
  // Conditional render instead of early return to avoid hooks violation
  if (standalone || uiConfig.hideNav) {
    return <></>;
  }
  
  if (isDashboardDetailPage || isChartDetailPage) {
    return null;
  }

  return (
    <StyledHeader className="top" id="main-menu" role="navigation">
      <StyledRow>
        <StyledCol md={16} xs={24}>
          <Tooltip
            id="brand-tooltip"
            placement="bottomLeft"
            title={brand.tooltip}
            arrow={{ pointAtCenter: true }}
          >
            {renderBrand()}
          </Tooltip>
          {brand.text && (
            <StyledBrandText>
              <span>{brand.text}</span>
            </StyledBrandText>
          )}
          <SegmentedWrapper>
            <StyledSegmented<string>
              data-test="navbar-top"
              options={segmentedOptions.length > 0 
                ? segmentedOptions.map(opt => ({
                    label: opt.label,
                    value: opt.value,
                    icon: opt.icon,
                  }))
                : [{ label: 'Dashboards', value: 'Dashboards', icon: <LayoutDashboard size={14} /> }]
              }
              value={selectedValue || undefined}
              onChange={handleSegmentedChange}
            />
          </SegmentedWrapper>
        </StyledCol>
        <Col md={8} xs={24}>
          <RightMenu
            align={screens.md ? 'flex-end' : 'flex-start'}
            settings={settings}
            navbarRight={navbarRight}
            isFrontendRoute={isFrontendRoute}
            environmentTag={environmentTag}
          />
        </Col>
      </StyledRow>
    </StyledHeader>
  );
}

// transform the menu data to reorganize components
export default function MenuWrapper({ data, ...rest }: MenuProps) {
  const newMenuData = {
    ...data,
  };
  // Menu items that should go into settings dropdown
  const settingsMenus = {
    Data: true,
    Security: true,
    Manage: true,
  };

  // Cycle through menu.menu to build out cleanedMenu and settings
  const cleanedMenu: MenuObjectProps[] = [];
  const settings: MenuObjectProps[] = [];
  newMenuData.menu.forEach((item: any) => {
    if (!item) {
      return;
    }

    const children: (MenuObjectProps | string)[] = [];
    const newItem = {
      ...item,
    };

    // Filter childs
    if (item.childs) {
      item.childs.forEach((child: MenuObjectChildProps | string) => {
        if (typeof child === 'string') {
          children.push(child);
        } else if ((child as MenuObjectChildProps).label) {
          children.push(child);
        }
      });

      newItem.childs = children;
    }

    if (!settingsMenus.hasOwnProperty(item.name)) {
      cleanedMenu.push(newItem);
    } else {
      settings.push(newItem);
    }
  });

  newMenuData.menu = cleanedMenu;
  newMenuData.settings = settings;

  return <Menu data={newMenuData} {...rest} />;
}
