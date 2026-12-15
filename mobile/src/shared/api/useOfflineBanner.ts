import { useSyncExternalStore } from 'react';
import { isOfflineBannerVisible, subscribeConnectivity } from '../../../../shared/api/connectivity';

export const useOfflineBanner = (): boolean =>
  useSyncExternalStore(subscribeConnectivity, isOfflineBannerVisible);
