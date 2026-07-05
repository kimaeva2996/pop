import { useState, useCallback, useEffect } from 'react';
import vkBridge from '@vkontakte/vk-bridge';
import {
  AppRoot,
  SplitLayout,
  SplitCol,
  Epic,
  Tabbar,
  TabbarItem,
  View,
  Panel,
  PanelHeader,
  Snackbar,
  Avatar,
  ScreenSpinner,
  PanelHeaderBack,
} from '@vkontakte/vkui';
import { Icon28NewsfeedOutline, Icon28AddSquareOutline, Icon28UserCircleOutline } from '@vkontakte/icons';
import '@vkontakte/vkui/dist/vkui.css';

import type { Trip, City } from './lib/supabase';
import { fetchTrips, fetchCities } from './lib/api';
import { resolveIdentity, type Identity } from './lib/identity';
import { CreateTripPanel } from './panels/CreateTripPanel';
import { CreatePassengerTripPanel } from './panels/CreatePassengerTripPanel';
import { ProfilePanel } from './panels/ProfilePanel';
import { RoleSelectionPanel, type UserRole } from './panels/RoleSelectionPanel';
import { RegionSelectionPanel } from './panels/RegionSelectionPanel';
import { RoutesPanel } from './panels/RoutesPanel';
import { RouteTripsPanel } from './panels/RouteTripsPanel';
import { TripDetailsModal } from './modals/TripDetailsModal';
import { EditTripModal } from './modals/EditTripModal';
import { type Region } from './lib/regions';

type SnackbarData = { type: 'success' | 'error'; text: string } | null;

const PANELS = {
  role: 'role',
  region: 'region',
  routes: 'routes',
  routeTrips: 'routeTrips',
  create: 'create',
  profile: 'profile',
} as const;

type ActivePanel = typeof PANELS[keyof typeof PANELS];

const ADMIN_VK_ID = '534527055';

function App() {
  // Навигация
  const [activePanel, setActivePanel] = useState<ActivePanel>(PANELS.role);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<Region | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<{ from: string; to: string } | null>(null);

  // Данные
  const [trips, setTrips] = useState<Trip[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(true);

  // UI состояние
  const [snackbar, setSnackbar] = useState<SnackbarData>(null);
  const [activeTrip, setActiveTrip] = useState<Trip | null>(null);
  const [showTripModal, setShowTripModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [identity, setIdentity] = useState<Identity | null>(null);

  const showSnackbar = useCallback((type: 'success' | 'error', text: string) => {
    setSnackbar({ type, text });
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [tripsData, citiesData] = await Promise.all([fetchTrips(), fetchCities()]);
      setTrips(tripsData);
      setCities(citiesData);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Ошибка загрузки данных';
      showSnackbar('error', message);
    } finally {
      setLoading(false);
    }
  }, [showSnackbar]);

  useEffect(() => {
    vkBridge.send('VKWebAppInit').catch(() => {});
    loadAll();
    resolveIdentity().then(setIdentity);
  }, [loadAll]);

  // Обработчики навигации
  const handleRoleSelect = useCallback((role: UserRole) => {
    setUserRole(role);
    setActivePanel(PANELS.region);
  }, []);

  const handleRegionSelect = useCallback((region: Region) => {
    setSelectedRegion(region);
    setActivePanel(PANELS.routes);
  }, []);

  const handleRouteSelect = useCallback((fromCity: string, toCity: string) => {
    setSelectedRoute({ from: fromCity, to: toCity });
    setActivePanel(PANELS.routeTrips);
  }, []);

  const handleBack = useCallback(() => {
    switch (activePanel) {
      case PANELS.region:
        setActivePanel(PANELS.role);
        break;
      case PANELS.routes:
        setActivePanel(PANELS.region);
        setSelectedRegion(null);
        break;
      case PANELS.routeTrips:
        setActivePanel(PANELS.routes);
        setSelectedRoute(null);
        break;
      case PANELS.create:
        if (selectedRoute) {
          setActivePanel(PANELS.routeTrips);
        } else if (selectedRegion) {
          setActivePanel(PANELS.routes);
        } else {
          setActivePanel(PANELS.region);
        }
        break;
      case PANELS.profile:
        setActivePanel(PANELS.region);
        break;
      default:
        setActivePanel(PANELS.region);
    }
  }, [activePanel, selectedRoute, selectedRegion]);

  const handleOpenCreateTrip = useCallback(() => {
    setActivePanel(PANELS.create);
  }, []);

  // Обработчики данных
  const handleTripCreated = useCallback((trip: Trip) => {
    setTrips((prev) => [trip, ...prev]);
    if (selectedRoute) {
      setActivePanel(PANELS.routeTrips);
    } else if (selectedRegion) {
      setActivePanel(PANELS.routes);
    } else {
      setActivePanel(PANELS.region);
    }
  }, [selectedRoute, selectedRegion]);

  const showSuccessSnackbar = useCallback((text: string) => {
    setSnackbar({ type: 'success', text });
    setTimeout(() => setSnackbar(null), 3000);
  }, []);

  const handleTripDeleted = useCallback((id: string) => {
    setTrips((prev) => prev.filter((t) => t.id !== id));
    setShowTripModal(false);
    setActiveTrip(null);
  }, []);

  const handleTripEdited = useCallback((updated: Trip) => {
    setTrips((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    setShowEditModal(false);
    setShowTripModal(false);
    setActiveTrip(null);
    showSuccessSnackbar('Изменения сохранены');
  }, [showSuccessSnackbar]);

  const handleEditTrip = useCallback(() => {
    setShowTripModal(false);
    setShowEditModal(true);
  }, []);

  const handleCityAdded = useCallback((city: City) => {
    setCities((prev) => {
      if (prev.some((c) => c.name === city.name)) return prev;
      return [...prev, city];
    });
  }, []);

  const openTripDetails = useCallback((trip: Trip) => {
    setActiveTrip(trip);
    setShowTripModal(true);
  }, []);

  const isTripOwner = useCallback((trip: Trip | null): boolean => {
    if (!trip) return false;
    if (!identity) return false;
    if (identity.vkId === ADMIN_VK_ID) return true;
    if (trip.author_vk_id && identity.key) {
      return trip.author_vk_id === identity.key;
    }
    if (identity.vkId) {
      const match = /vk\.com\/id(\d+)/i.exec(trip.contact);
      return match ? match[1] === identity.vkId : false;
    }
    return false;
  }, [identity]);


  const getPanelTitle = () => {
    switch (activePanel) {
      case PANELS.role:
        return 'ТыГыДыК';
      case PANELS.region:
        return 'Выберите регион';
      case PANELS.routes:
        return selectedRegion || 'Направления';
      case PANELS.routeTrips:
        return selectedRoute ? `${selectedRoute.from} → ${selectedRoute.to}` : 'Поездки';
      case PANELS.create:
        return userRole === 'driver' ? 'Новая поездка' : 'Новая заявка';
      case PANELS.profile:
        return 'Профиль';
      default:
        return 'ТыГыДыК';
    }
  };

  const showBackButton = activePanel !== PANELS.role;

  const renderActivePanel = () => {
    switch (activePanel) {
      case PANELS.role:
        return (
          <RoleSelectionPanel onSelect={handleRoleSelect} />
        );

      case PANELS.region:
        return (
          <RegionSelectionPanel onSelect={handleRegionSelect} />
        );

      case PANELS.routes:
        if (!selectedRegion) return null;
        return (
          <RoutesPanel
            region={selectedRegion}
            onSelectRoute={handleRouteSelect}
            onCreateTrip={handleOpenCreateTrip}
          />
        );

      case PANELS.routeTrips:
        if (!selectedRoute) return null;
        return (
          <RouteTripsPanel
            fromCity={selectedRoute.from}
            toCity={selectedRoute.to}
            onTripClick={openTripDetails}
            onCreateTrip={handleOpenCreateTrip}
            onBack={handleBack}
          />
        );

      case PANELS.create:
        return userRole === 'driver' ? (
          <CreateTripPanel
            cities={cities}
            initialFromCity={selectedRoute?.from}
            initialToCity={selectedRoute?.to}
            initialRegion={selectedRegion || undefined}
            onCreated={handleTripCreated}
            onCityAdded={handleCityAdded}
            onError={(msg) => showSnackbar('error', msg)}
            onSuccess={showSuccessSnackbar}
          />
        ) : (
          <CreatePassengerTripPanel
            cities={cities}
            initialFromCity={selectedRoute?.from}
            initialToCity={selectedRoute?.to}
            initialRegion={selectedRegion || undefined}
            onCreated={handleTripCreated}
            onCityAdded={handleCityAdded}
            onError={(msg) => showSnackbar('error', msg)}
            onSuccess={showSuccessSnackbar}
          />
        );

      case PANELS.profile:
        return (
          <ProfilePanel
            trips={trips}
            onRefresh={loadAll}
            onTripClick={openTripDetails}
            identity={identity}
          />
        );

      default:
        return null;
    }
  };

  return (
    <AppRoot>
      <div className="app-container">
        <SplitLayout
          popout={loading && activePanel === PANELS.role ? <ScreenSpinner state="loading" /> : null}
          modal={
            showEditModal ? (
              <EditTripModal
                trip={activeTrip}
                isOpen={showEditModal}
                onClose={() => {
                  setShowEditModal(false);
                  setShowTripModal(true);
                }}
                onSaved={handleTripEdited}
                onError={(msg) => showSnackbar('error', msg)}
              />
            ) : (
              <TripDetailsModal
                trip={activeTrip}
                isOpen={showTripModal}
                isOwner={isTripOwner(activeTrip)}
                onClose={() => {
                  setShowTripModal(false);
                  setActiveTrip(null);
                }}
                onDeleted={handleTripDeleted}
                onEdit={handleEditTrip}
              />
            )
          }
        >
          <SplitCol>
            {activePanel === PANELS.role ? (
              <View id="main" activePanel={PANELS.role}>
                <Panel id={PANELS.role}>
                  <PanelHeader>{getPanelTitle()}</PanelHeader>
                  {renderActivePanel()}
                </Panel>
              </View>
            ) : (
              <Epic
                activeStory="main"
                tabbar={
                  <Tabbar>
                    <TabbarItem
                      selected={activePanel === PANELS.region || activePanel === PANELS.routes || activePanel === PANELS.routeTrips}
                      onClick={() => {
                        setActivePanel(PANELS.region);
                        setSelectedRegion(null);
                        setSelectedRoute(null);
                      }}
                      label="Поиск"
                    >
                      <Icon28NewsfeedOutline />
                    </TabbarItem>
                    <TabbarItem
                      selected={activePanel === PANELS.create}
                      onClick={handleOpenCreateTrip}
                      label={userRole === 'driver' ? 'Предложить' : 'Заявка'}
                    >
                      <Icon28AddSquareOutline />
                    </TabbarItem>
                    <TabbarItem
                      selected={activePanel === PANELS.profile}
                      onClick={() => setActivePanel(PANELS.profile)}
                      label="Профиль"
                    >
                      <Icon28UserCircleOutline />
                    </TabbarItem>
                  </Tabbar>
                }
              >
                <View id="main" activePanel={activePanel}>
                  <Panel id={activePanel}>
                    <PanelHeader
                      before={
                        showBackButton ? (
                          <PanelHeaderBack onClick={handleBack} />
                        ) : undefined
                      }
                    >
                      {getPanelTitle()}
                    </PanelHeader>
                    {renderActivePanel()}
                  </Panel>
                </View>
              </Epic>
            )}
          </SplitCol>

          {snackbar && (
            <Snackbar
              onClose={() => setSnackbar(null)}
              onClosed={() => setSnackbar(null)}
              before={
                <Avatar
                  style={{
                    background:
                      snackbar.type === 'error'
                        ? 'var(--vkui--color_background_negative)'
                        : 'var(--vkui--color_background_positive)',
                  }}
                />
              }
            >
              {snackbar.text}
            </Snackbar>
          )}
        </SplitLayout>
      </div>
    </AppRoot>
  );
}

export default App;
