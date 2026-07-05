import { useState, useMemo } from 'react';
import {
  Group,
  Header,
  SimpleCell,
  Avatar,
  Text,
  Caption,
  Div,
  Spacing,
  Placeholder,
  Button,
  PullToRefresh,
  InfoRow,
  RichCell,
} from '@vkontakte/vkui';
import {
  Icon56UsersOutline,
  Icon24Refresh,
  Icon24PlaceOutline,
  Icon24CarOutline,
  Icon24UserOutline,
  Icon24CalendarOutline,
  Icon24ClockOutline,
} from '@vkontakte/icons';
import type { Trip } from '../lib/supabase';
import type { Identity } from '../lib/identity';
import { formatRelativeDate, formatTimeAgo, isPast } from '../lib/format';

type Props = {
  trips: Trip[];
  onRefresh: () => Promise<void>;
  onTripClick: (trip: Trip) => void;
  identity: Identity | null;
};

const ADMIN_VK_ID = '534527055';

function isMyTrip(trip: Trip, identity: Identity | null): boolean {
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
}

export function ProfilePanel({ trips, onRefresh, onTripClick, identity }: Props) {
  const [refreshing, setRefreshing] = useState(false);

  const stats = useMemo(() => {
    const active = trips.filter((t) => !isPast(t.trip_date));
    const past = trips.filter((t) => isPast(t.trip_date));
    const citySet = new Set<string>();
    trips.forEach((t) => {
      citySet.add(t.from_city);
      citySet.add(t.to_city);
    });
    return { active, past, totalCities: citySet.size, total: trips.length };
  }, [trips]);

  const myTrips = useMemo(() => {
    return trips.filter((t) => isMyTrip(t, identity));
  }, [trips, identity]);

  const myActiveTrips = useMemo(() => {
    return myTrips.filter((t) => !isPast(t.trip_date));
  }, [myTrips]);

  const myPastTrips = useMemo(() => {
    return myTrips.filter((t) => isPast(t.trip_date));
  }, [myTrips]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <>
      <Group>
        <Div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Avatar
            size={72}
            style={{ background: 'linear-gradient(135deg, #4D7BF3 0%, #6B8AF5 100%)' }}
          >
            <Icon24PlaceOutline width={32} height={32} fill="#fff" />
          </Avatar>
          <div>
            <Text weight="2" style={{ fontSize: 20 }}>Попутчики</Text>
            <Caption style={{ color: 'var(--vkui--color_text_secondary)' }}>
              Поиск попутчиков по России
            </Caption>
          </div>
        </Div>
      </Group>

      <Group header={<Header size="s">Мои поездки · {myTrips.length}</Header>}>
        {myTrips.length === 0 ? (
          <Div>
            <Caption style={{ color: 'var(--vkui--color_text_secondary)' }}>
              У вас пока нет созданных поездок. Создайте первую на вкладке «Предложить» или «Заявка».
            </Caption>
          </Div>
        ) : (
          <>
            {myActiveTrips.length > 0 && (
              <Group separator="hide" header={<Caption caps style={{ color: 'var(--vkui--color_text_secondary)' }}>Актуальные · {myActiveTrips.length}</Caption>}>
                {myActiveTrips.map((trip) => (
                  <MyTripCard key={trip.id} trip={trip} onClick={() => onTripClick(trip)} />
                ))}
              </Group>
            )}
            {myPastTrips.length > 0 && (
              <Group separator="hide" header={<Caption caps style={{ color: 'var(--vkui--color_text_secondary)' }}>Прошедшие · {myPastTrips.length}</Caption>}>
                {myPastTrips.map((trip) => (
                  <MyTripCard key={trip.id} trip={trip} onClick={() => onTripClick(trip)} faded />
                ))}
              </Group>
            )}
          </>
        )}
      </Group>

      <Group header={<Header size="s">Статистика</Header>}>
        <Div>
          <div style={{ display: 'flex', gap: 12 }}>
            <StatCard value={stats.active.length} label="Актуальных" />
            <StatCard value={stats.past.length} label="Прошедших" />
            <StatCard value={stats.totalCities} label="Городов" />
          </div>
        </Div>
      </Group>

      <Group header={<Header size="s">О приложении</Header>}>
        <SimpleCell multiline>
          <Text style={{ lineHeight: 1.5 }}>
            Приложение помогает найти попутчиков для поездок между городами России.
            Предлагайте поездки, ищите компанию и делитесь расходами на дорогу.
          </Text>
        </SimpleCell>
        <SimpleCell>
          <InfoRow header="Города по умолчанию">
            Оренбург, Челябинск, Екатеринбург, Уфа, Орск
          </InfoRow>
        </SimpleCell>
      </Group>

      {stats.total === 0 ? (
        <Group>
          <Placeholder
            icon={<Icon56UsersOutline />}
            title="Пока нет поездок"
            action={
              <Button
                size="m"
                before={<Icon24Refresh />}
                onClick={handleRefresh}
                loading={refreshing}
              >
                Обновить
              </Button>
            }
          >
            Потяните вниз, чтобы обновить список
          </Placeholder>
        </Group>
      ) : (
        <Group
          header={<Header size="s">Все поездки · {stats.total}</Header>}
        >
          <PullToRefresh onRefresh={handleRefresh} isFetching={refreshing}>
            {trips.map((trip) => (
              <SimpleCell
                key={trip.id}
                before={<Icon24PlaceOutline width={20} height={20} />}
                after={
                  <Caption style={{ color: 'var(--vkui--color_text_secondary)' }}>
                    {formatRelativeDate(trip.trip_date)}
                  </Caption>
                }
                multiline
              >
                <Text weight="2">{trip.from_city} → {trip.to_city}</Text>
                <Caption style={{ color: 'var(--vkui--color_text_secondary)' }}>
                  {trip.author_name} · {trip.seats} мест
                </Caption>
              </SimpleCell>
            ))}
          </PullToRefresh>
        </Group>
      )}

      <Spacing size={24} />
    </>
  );
}

function StatCard({ value, label }: { value: number; label: string }) {
  return (
    <div
      style={{
        flex: 1,
        background: 'var(--vkui--color_background_secondary)',
        borderRadius: 12,
        padding: '16px 12px',
        textAlign: 'center',
      }}
    >
      <Text weight="2" style={{ fontSize: 28, color: 'var(--vkui--color_text_primary)' }}>
        {value}
      </Text>
      <Caption level="1" style={{ color: 'var(--vkui--color_text_secondary)' }}>
        {label}
      </Caption>
    </div>
  );
}

function MyTripCard({
  trip,
  onClick,
  faded = false,
}: {
  trip: Trip;
  onClick: () => void;
  faded?: boolean;
}) {
  const isDriver = trip.trip_type === 'driver';
  return (
    <RichCell
      onClick={onClick}
      before={
        <Avatar
          size={40}
          style={{
            background: faded
              ? 'var(--vkui--color_background_secondary)'
              : isDriver
                ? 'linear-gradient(135deg, #4D7BF3 0%, #6B8AF5 100%)'
                : 'linear-gradient(135deg, #3BB4A0 0%, #4ECDB8 100%)',
          }}
        >
          {isDriver ? (
            <Icon24CarOutline width={20} height={20} fill="#fff" />
          ) : (
            <Icon24UserOutline width={20} height={20} fill="#fff" />
          )}
        </Avatar>
      }
      overTitle={
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <Icon24PlaceOutline width={14} height={14} />
          <Text weight="2" style={{ fontSize: 14 }}>{trip.from_city} → {trip.to_city}</Text>
        </div>
      }
      subtitle={
        <div style={{ display: 'flex', gap: 8, marginTop: 2 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Icon24CalendarOutline width={14} height={14} />
            <Caption style={{ color: 'var(--vkui--color_text_secondary)' }}>
              {formatRelativeDate(trip.trip_date)}
            </Caption>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Icon24ClockOutline width={14} height={14} />
            <Caption style={{ color: 'var(--vkui--color_text_secondary)' }}>
              {trip.trip_time}
            </Caption>
          </span>
        </div>
      }
      bottom={
        <Caption style={{ color: 'var(--vkui--color_text_secondary)' }}>
          {formatTimeAgo(trip.created_at)} · {trip.seats} {isDriver ? 'мест' : 'нужно'}
        </Caption>
      }
      multiline
    >
      <Text weight="2">{isDriver ? 'Поездка' : 'Заявка'}</Text>
    </RichCell>
  );
}
