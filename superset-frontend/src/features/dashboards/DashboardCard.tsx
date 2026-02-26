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
import { useEffect, useState } from 'react';
import { Link, useHistory } from 'react-router-dom';
import {
  isFeatureEnabled,
  FeatureFlag,
  t,
  SupersetClient,
} from '@superset-ui/core';
import rison from 'rison';
import { styled, css } from '@apache-superset/core/ui';
import {
  Dropdown,
  Button,
  FaveStar,
  PublishedLabel,
  ListViewCard,
} from '@superset-ui/core/components';
import { MenuItem } from '@superset-ui/core/components/Menu';
import { Icons } from '@superset-ui/core/components/Icons';
import { Dashboard } from 'src/views/CRUD/types';
import { assetUrl } from 'src/utils/assetUrl';
import { ensureAppRoot } from 'src/utils/pathUtils';
import parseCookie from 'src/utils/parseCookie';
import { FacePile } from 'src/components';

const StyledCard = styled.a`
  ${({ theme }) => css`
    background-color: #ffffff;
    border: 1px solid #ced1d7;
    border-radius: 14px;
    cursor: pointer;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    position: relative;
    text-decoration: none;
    color: inherit;
    width: 100%;
    height: 100%;
    transition: box-shadow 0.2s ease, transform 0.2s ease, border-color 0.2s ease;

    &:hover {
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
      transform: translateY(-2px);
      border-color: #a8acb3;
    }
  `}
`;

const CardWrapper = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: flex-end;
    overflow: hidden;
    position: relative;
    border-radius: inherit;
    width: 100%;
    height: 100%;
  `}
`;

const CardImage = styled.div<{ imageUrl?: string | null }>`
  ${({ imageUrl }) => css`
    height: 123px;
    width: 100%;
    background-color: #f6f5fa;
    background-image: ${imageUrl ? `url(${imageUrl})` : 'none'};
    background-size: cover;
    background-position: center;
    background-repeat: no-repeat;
    position: relative;
    overflow: hidden;
    flex-shrink: 0;
    
    img {
      position: absolute;
      height: 331.91%;
      left: -1.69%;
      top: -7.51%;
      width: 103.36%;
      max-width: none;
      object-fit: cover;
      pointer-events: none;
      display: block;
    }
  `}
`;

const CardContent = styled.div`
  ${({ theme }) => css`
    background-color: #f8f8f9;
    border-top: 1px solid #ced1d7;
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 7px;
    flex-shrink: 0;
    width: 100%;
    box-sizing: border-box;
  `}
`;

const CardHeader = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    flex-shrink: 0;
  `}
`;

const CardTitle = styled.p`
  ${({ theme }) => css`
    font-family: 'Inter', sans-serif;
    font-weight: 600;
    font-size: 16px;
    line-height: 1.4;
    color: #434f64;
    margin: 0;
    flex: 1 0 0;
    min-width: 0;
    min-height: 0;
    white-space: pre-wrap;
  `}
`;

const StatusBadge = styled.div<{ isPublished: boolean }>`
  ${({ isPublished }) => css`
    background-color: ${isPublished ? '#dfffe8' : '#f0f1f7'};
    color: ${isPublished ? '#00763d' : '#434f64'};
    padding: 2px 6px;
    border-radius: 4px;
    font-family: 'Inter', sans-serif;
    font-weight: 600;
    font-size: 10px;
    line-height: 1.4;
    flex-shrink: 0;
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: center;
  `}
`;

const CardDivider = styled.div`
  ${({ theme }) => css`
    height: 0;
    width: 100%;
    padding-left: 0;
    padding-right: 36px;
    flex-shrink: 0;
    box-sizing: border-box;
  `}
`;

const CardFooter = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    flex-shrink: 0;
  `}
`;

const LastUpdated = styled.p`
  ${({ theme }) => css`
    font-family: 'Inter', sans-serif;
    font-weight: 400;
    font-size: 11px;
    line-height: 1.4;
    color: #5f697b;
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    width: 195px;
  `}
`;

const ActionsContainer = styled.div`
  ${({ theme }) => css`
    display: flex;
    gap: 10px;
    align-items: center;
    flex-shrink: 0;
  `}
`;

const ActionButton = styled.button`
  ${({ theme }) => css`
    border: 1px solid #ced1d7;
    border-radius: 100px;
    width: 40px;
    height: 40px;
    min-width: 40px;
    min-height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: transparent;
    cursor: pointer;
    padding: 0;
    gap: 8px;
    transition: background-color 0.2s ease;
    flex-shrink: 0;

    &:hover {
      background-color: rgba(67, 79, 100, 0.05);
    }
  `}
`;

const FavoriteButton = styled.div`
  ${({ theme }) => css`
    position: absolute;
    top: 12px;
    right: 12px;
    width: 40px;
    height: 40px;
    min-width: 40px;
    min-height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 100px;
    cursor: pointer;
    background-color: transparent;
    transition: background-color 0.2s ease;
    z-index: 2;
    padding: 12px 24px;
    gap: 8px;
    box-sizing: border-box;

    &:hover {
      background-color: rgba(67, 79, 100, 0.05);
    }
  `}
`;

const OverflowMenuButton = styled.div`
  ${({ theme }) => css`
    width: 40px;
    height: 40px;
    min-width: 40px;
    min-height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 100px;
    cursor: pointer;
    background-color: transparent;
    transition: background-color 0.2s ease;

    &:hover {
      background-color: rgba(67, 79, 100, 0.05);
    }
  `}
`;

interface DashboardCardProps {
  isChart?: boolean;
  dashboard: Dashboard;
  hasPerm: (name: string) => boolean;
  bulkSelectEnabled: boolean;
  loading: boolean;
  openDashboardEditModal?: (d: Dashboard) => void;
  saveFavoriteStatus: (id: number, isStarred: boolean) => void;
  favoriteStatus: boolean;
  userId?: string | number;
  showThumbnails?: boolean;
  handleBulkDashboardExport: (dashboardsToExport: Dashboard[]) => void;
  onDelete: (dashboard: Dashboard) => void;
}

function DashboardCard({
  dashboard,
  hasPerm,
  bulkSelectEnabled,
  userId,
  openDashboardEditModal,
  favoriteStatus,
  saveFavoriteStatus,
  showThumbnails,
  handleBulkDashboardExport,
  onDelete,
}: DashboardCardProps) {
  const history = useHistory();
  const canEdit = hasPerm('can_write');
  const canDelete = hasPerm('can_write');
  const canExport = hasPerm('can_export');
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null | undefined>(
    dashboard.thumbnail_url || undefined
  );
  const [thumbnailBlobUrl, setThumbnailBlobUrl] = useState<string | null>(null);
  const [fetchingThumbnail, setFetchingThumbnail] = useState<boolean>(false);

  // Cleanup blob URL on unmount
  useEffect(() => {
    return () => {
      if (thumbnailBlobUrl) {
        URL.revokeObjectURL(thumbnailBlobUrl);
      }
    };
  }, [thumbnailBlobUrl]);

  // Sync thumbnailUrl state when dashboard.thumbnail_url prop changes
  useEffect(() => {
    const newThumbnailUrl = dashboard.thumbnail_url || undefined;
    if (newThumbnailUrl !== thumbnailUrl) {
      // Reset blob URL when thumbnail URL changes
      if (thumbnailBlobUrl) {
        URL.revokeObjectURL(thumbnailBlobUrl);
        setThumbnailBlobUrl(null);
      }
      setThumbnailUrl(newThumbnailUrl);
      setFetchingThumbnail(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dashboard.thumbnail_url]);

  useEffect(() => {
    // Always fetch thumbnail if available
    // Only fetch once per dashboard.id - don't refetch if already fetched or currently fetching
    // Check if we have a thumbnailUrl (from props or API) but haven't fetched the blob yet
    if (
      dashboard.id &&
      thumbnailUrl &&
      !thumbnailBlobUrl &&
      !fetchingThumbnail
    ) {
      // Try to fetch thumbnail if feature flag is enabled
      if (showThumbnails ?? isFeatureEnabled(FeatureFlag.Thumbnails)) {
        setFetchingThumbnail(true);

        // Use thumbnailUrl from props (dashboard.thumbnail_url) or fetch from API
        const apiThumbnailUrl = thumbnailUrl;
        if (apiThumbnailUrl) {
          // Poll the thumbnail endpoint until it's ready (200) or timeout
          // The thumbnail endpoint will automatically trigger cache_dashboard_thumbnail.delay()
          // if the thumbnail doesn't exist yet (returns 202)
          const thumbnailEndpoint = apiThumbnailUrl.includes('?')
            ? apiThumbnailUrl
            : `${apiThumbnailUrl}?q=${rison.encode({})}`;

          const pollThumbnail = async (
            endpoint: string,
            attempts = 0,
            maxAttempts = 15,
          ): Promise<void> => {
            // Ensure we have CSRF token
            await SupersetClient.getCSRFToken();

            // Get JWT access token from cookies for Authorization header
            const cookies = parseCookie();

            // Try common JWT cookie names (check bootstrap config for actual name)
            const jwtAccessToken =
              cookies['access_token'] ||
              cookies['access_token_cookie'] ||
              cookies['jwt_access_token'] ||
              '';

            // Build headers with Authorization if JWT token is available
            const headers: Record<string, string> = {};
            if (jwtAccessToken) {
              headers.Authorization = `Bearer ${jwtAccessToken}`;
            }

            return SupersetClient.request({
              endpoint,
              method: 'GET',
              parseMethod: 'raw',
              credentials: 'include', // Include cookies for authentication
              headers, // Include Authorization header with JWT token
            })
              .then(async (response) => {
                if (response.status === 200) {
                  // Thumbnail is ready, fetch as blob
                  const blob = await response.blob();
                  // Verify blob is not empty
                  if (blob.size === 0) {
                    console.warn('[DashboardCard] Thumbnail blob is empty for dashboard', dashboard.id);
                    setFetchingThumbnail(false);
                    setThumbnailUrl(null);
                    return Promise.resolve();
                  }
                  console.log(`[DashboardCard] Thumbnail ready for dashboard ${dashboard.id}, size: ${blob.size} bytes`);
                  const blobUrl = URL.createObjectURL(blob);
                  setThumbnailBlobUrl(blobUrl);
                  setFetchingThumbnail(false);
                  return Promise.resolve();
                } else if (response.status === 202 && attempts < maxAttempts) {
                  // Still generating, extract image_url from response and use it for polling
                  // The 202 response includes an image_url with the correct cache_key as digest
                  try {
                    // For 202 responses, parse JSON to get image_url
                    const text = await response.text();
                    const json = JSON.parse(text);
                    const imageUrlFromResponse = json?.image_url;
                    const taskStatus = json?.task_status;
                    console.log(`[DashboardCard] Thumbnail polling (attempt ${attempts + 1}/${maxAttempts}):`, {
                      dashboardId: dashboard.id,
                      status: taskStatus,
                      imageUrl: imageUrlFromResponse,
                      endpoint,
                    });
                    if (imageUrlFromResponse) {
                      // Use the image_url from the response (has correct cache_key)
                      // Convert to relative path if it's absolute
                      const relativeImageUrl = imageUrlFromResponse.startsWith('http')
                        ? new URL(imageUrlFromResponse).pathname
                        : imageUrlFromResponse;
                      const newEndpoint = relativeImageUrl.includes('?')
                        ? relativeImageUrl
                        : `${relativeImageUrl}?q=${rison.encode({})}`;
                      // Update thumbnailUrl state with the correct URL
                      setThumbnailUrl(relativeImageUrl);
                      // Wait before retrying with the new endpoint
                      await new Promise((resolve) => {
                        setTimeout(resolve, 2000); // Wait 2 seconds before retry
                      });
                      return pollThumbnail(newEndpoint, attempts + 1, maxAttempts);
                    }
                  } catch (e) {
                    // If we can't parse JSON, continue with original endpoint
                    console.warn('[DashboardCard] Failed to parse 202 response:', e);
                  }
                  // Fallback: continue polling with same endpoint
                  await new Promise((resolve) => {
                    setTimeout(resolve, 2000);
                  });
                  return pollThumbnail(endpoint, attempts + 1, maxAttempts);
                } else if (response.status === 404 && attempts < maxAttempts) {
                  // Not found - try to trigger generation on first few attempts
                  if (attempts < 2) {
                    try {
                      // Try to trigger thumbnail generation via cache_dashboard_screenshot
                      // This will queue the thumbnail generation task
                      await SupersetClient.post({
                        endpoint: `/api/v1/dashboard/${dashboard.id}/cache_dashboard_screenshot/`,
                        postPayload: { q: rison.encode({}) },
                      });
                      // Wait a bit longer after triggering generation
                      await new Promise((resolve) => {
                        setTimeout(resolve, 3000);
                      });
                    } catch (e) {
                      console.warn('Failed to trigger thumbnail generation:', e);
                      // Wait before retry even if trigger failed
                      await new Promise((resolve) => {
                        setTimeout(resolve, 2000);
                      });
                    }
                  } else {
                    // Wait before retry for subsequent attempts
                    await new Promise((resolve) => {
                      setTimeout(resolve, 2000);
                    });
                  }
                  return pollThumbnail(endpoint, attempts + 1, maxAttempts);
                } else if (response.status === 302 && attempts < maxAttempts) {
                  // Redirect - follow the redirect URL
                  const redirectUrl = response.headers.get('Location');
                  if (redirectUrl) {
                    const relativeRedirectUrl = redirectUrl.startsWith('http')
                      ? new URL(redirectUrl).pathname
                      : redirectUrl;
                    const redirectEndpoint = relativeRedirectUrl.includes('?')
                      ? relativeRedirectUrl
                      : `${relativeRedirectUrl}?q=${rison.encode({})}`;
                    setThumbnailUrl(relativeRedirectUrl);
                    await new Promise((resolve) => {
                      setTimeout(resolve, 1000);
                    });
                    return pollThumbnail(redirectEndpoint, attempts + 1, maxAttempts);
                  }
                }
                // Max attempts reached or other status
                setFetchingThumbnail(false);
                return Promise.resolve();
              })
              .catch(async (error) => {
                // Check if this is a Response object with status info
                if (error instanceof Response) {
                  // If it was redirected but still failed, check the final URL
                  if (error.status === 404 && attempts < maxAttempts) {
                    // Try to trigger generation on first attempt
                    if (attempts === 0) {
                      try {
                        await SupersetClient.post({
                          endpoint: `/api/v1/dashboard/${dashboard.id}/cache_dashboard_screenshot/`,
                          postPayload: { q: rison.encode({}) },
                        });
                      } catch (e) {
                        console.warn('Failed to trigger thumbnail generation:', e);
                      }
                    }
                    // Wait and retry
                    await new Promise((resolve) => {
                      setTimeout(resolve, 2000);
                    });
                    return pollThumbnail(endpoint, attempts + 1, maxAttempts);
                  }
                }
                console.warn('Failed to fetch thumbnail:', error);
                setFetchingThumbnail(false);
                setThumbnailUrl(null); // Set to null to prevent retrying
                return Promise.resolve();
              });
          };

          pollThumbnail(thumbnailEndpoint).catch(() => {
            // Error already handled in pollThumbnail
          });
        } else {
          // No thumbnail_url in API response
          setThumbnailUrl(null);
          setFetchingThumbnail(false);
        }
      } else {
        // Feature flag not enabled, use fallback image
        setThumbnailUrl(null);
        setFetchingThumbnail(false);
      }
    }
    // Depend on dashboard.id and thumbnailUrl to refetch when thumbnail URL changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dashboard.id, thumbnailUrl]);

  const menuItems: MenuItem[] = [];

  if (canEdit && openDashboardEditModal) {
    menuItems.push({
      key: 'edit',
      label: (
        <div
          role="button"
          tabIndex={0}
          className="action-button"
          onClick={() => openDashboardEditModal(dashboard)}
          data-test="dashboard-card-option-edit-button"
        >
          <Icons.EditOutlined iconSize="l" data-test="edit-alt" /> {t('Edit')}
        </div>
      ),
    });
  }

  if (canExport) {
    menuItems.push({
      key: 'export',
      label: (
        <div
          role="button"
          tabIndex={0}
          onClick={() => handleBulkDashboardExport([dashboard])}
          className="action-button"
          data-test="dashboard-card-option-export-button"
        >
          <Icons.UploadOutlined iconSize="l" /> {t('Export')}
        </div>
      ),
    });
  }

  if (canDelete) {
    menuItems.push({
      key: 'delete',
      label: (
        <div
          role="button"
          tabIndex={0}
          className="action-button"
          onClick={() => onDelete(dashboard)}
          data-test="dashboard-card-option-delete-button"
        >
          <Icons.DeleteOutlined iconSize="l" /> {t('Delete')}
        </div>
      ),
    });
  }

  const handleCardClick = (e: React.MouseEvent) => {
    if (!bulkSelectEnabled) {
      e.preventDefault();
      history.push(dashboard.url);
    }
  };

  const handleActionClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
  };

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (userId) {
      saveFavoriteStatus(dashboard.id, !favoriteStatus);
    }
  };

  const fallbackImage = assetUrl(
    '/static/assets/images/dashboard-card-fallback.svg',
  );
  // Use blob URL if available (for authenticated images), otherwise use direct URL or fallback
  const imageUrl = thumbnailBlobUrl || (thumbnailUrl
    ? thumbnailUrl.startsWith('http')
      ? thumbnailUrl
      : ensureAppRoot(thumbnailUrl)
    : fallbackImage);

  return (
    <StyledCard
      href={bulkSelectEnabled ? undefined : dashboard.url}
      onClick={handleCardClick}
    >
      <CardWrapper>
        <CardImage imageUrl={imageUrl}>
          <img
            src={imageUrl}
            alt=""
            onError={(e) => {
              // Fallback if image fails to load
              const target = e.target as HTMLImageElement;
              if (target.src !== fallbackImage) {
                target.src = fallbackImage;
                target.classList.add('loaded');
              }
            }}
            onLoad={(e) => {
              // Show image when loaded
              const target = e.target as HTMLImageElement;
              target.classList.add('loaded');
            }}
          />
        </CardImage>
        <CardContent>
          <CardHeader>
            <CardTitle>{dashboard.dashboard_title}</CardTitle>
            <StatusBadge isPublished={dashboard.published}>
              {dashboard.published ? t('Published') : t('Draft')}
            </StatusBadge>
          </CardHeader>
          <CardDivider />
          <CardFooter>
            <LastUpdated>
              {t('Last updated on %s', dashboard.changed_on_delta_humanized)}
            </LastUpdated>
            <ActionsContainer>
              <OverflowMenuButton
                onClick={handleActionClick}
                data-test="dashboard-card-overflow-menu"
              >
                <Dropdown menu={{ items: menuItems }} trigger={['hover', 'click']}>
                  <Button buttonSize="xsmall" buttonStyle="link">
                    <Icons.MoreOutlined iconSize="m" />
                  </Button>
                </Dropdown>
              </OverflowMenuButton>
            </ActionsContainer>
          </CardFooter>
        </CardContent>
        {userId && (
          <FavoriteButton
            onClick={handleFavoriteClick}
            data-test="dashboard-card-favorite"
          >
            <FaveStar
              itemId={dashboard.id}
              saveFaveStar={saveFavoriteStatus}
              isStarred={favoriteStatus}
            />
          </FavoriteButton>
        )}
      </CardWrapper>
    </StyledCard>
  );
}

export default DashboardCard;
