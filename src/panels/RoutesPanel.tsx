import { useState, useEffect } from 'react';
import {
  Group,
  Header,
  RichCell,
  Avatar,
  Button,
  Placeholder,
  PullToRefresh,
  Text,
  Caption,
  Spacing,
  Div,
} from '@vkontakte/vkui';
import {
  Icon24PlaceOutline,
  Icon56UsersOutline,
  Icon24AddCircleOutline,
} from '@vkontakte/icons';
import type { Route } from '../lib/supabase';
import { fetchRoutesByRegion } from '../lib/api';
import { REGION_SHORT, type Region } from '../lib/regions';

type Props = {
  region: Region;
  onSelectRoute: (fromCity: string, toCity: string) => void;
  onCreateTrip: () => void;
};

export function RoutesPanel({ region, onSelectRoute, onCreateTrip }: Props) {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadRoutes = async () => {
    try {
      const data = await fetchRoutesByRegion(region);
      setRoutes(data);
    } catch (err) {
      console.error('Failed to load routes:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    loadRoutes();
  }, [region]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadRoutes();
    setRefreshing(false);
  };

  const regionShort = REGION_SHORT[region];

  if (loading) {
    return null;
  }

  return (
    <>
      <Group
        header={<Header size="s">{regionShort}</Header>}
        description={
          <Caption style={{ color: 'var(--vkui--color_text_secondary)' }}>
            Выберите направление или создайте новое
          </Caption>
        }
      >
        {routes.length === 0 ? (
          <Div>
            <Placeholder
              icon={<Icon56UsersOutline />}
              title="Направлений пока нет"
              action={
                <Button
                  size="m"
                  before={<Icon24AddCircleOutline />}
                  onClick={onCreateTrip}
                >
                  Создать поездку
                </Button>
              }
            >
              Станьте первым, кто предложит поездку в этом регионе!
            </Placeholder>
          </Div>
        ) : (
          <PullToRefresh onRefresh={handleRefresh} isFetching={refreshing}>
            {routes.map((route) => (
              <RouteCard
                key={route.id}
                route={route}
                onClick={() => onSelectRoute(route.from_city, route.to_city)}
              />
            ))}
          </PullToRefresh>
        )}
      </Group>

      {routes.length > 0 && (
        <Group separator="hide">
          <Div>
            <Button
              size="l"
              stretched
              mode="secondary"
              before={<Icon24AddCircleOutline />}
              onClick={onCreateTrip}
            >
              Создать поездку
            </Button>
          </Div>
        </Group>
      )}

      <Spacing size={16} />
    </>
  );
}

function RouteCard({ route, onClick }: { route: Route; onClick: () => void }) {
  return (
    <RichCell
      onClick={onClick}
      before={
        <Avatar
          size={44}
          style={{ background: 'linear-gradient(135deg, #4D7BF3 0%, #6B8AF5 100%)' }}
        >
          <Icon24PlaceOutline width={22} height={22} fill="#fff" />
        </Avatar>
      }
      after={
        <Caption style={{ color: 'var(--vkui--color_text_secondary)' }}>
          {route.trips_count} {pluralTrips(route.trips_count)}
        </Caption>
      }
      multiline
    >
      <Text weight="2">{route.from_city} → {route.to_city}</Text>
    </RichCell>
  );
}

function pluralTrips(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return 'поездка';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return 'поездки';
  return 'поездок';
}
