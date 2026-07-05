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
  Icon24CalendarOutline,
  Icon24PlaceOutline,
  Icon24UserOutline,
  Icon24ClockOutline,
  Icon56UsersOutline,
  Icon24AddCircleOutline,
  Icon24CarOutline,
} from '@vkontakte/icons';
import type { Trip } from '../lib/supabase';
import { fetchTripsByRoute } from '../lib/api';
import { formatRelativeDate, formatTimeAgo, isPast } from '../lib/format';

type ActiveTab = 'driver' | 'passenger';

type Props = {
  fromCity: string;
  toCity: string;
  onTripClick: (trip: Trip) => void;
  onCreateTrip: () => void;
  onBack: () => void;
};

export function RouteTripsPanel({
  fromCity,
  toCity,
  onTripClick,
  onCreateTrip,
}: Props) {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('driver');

  const loadTrips = async () => {
    try {
      const data = await fetchTripsByRoute(fromCity, toCity);
      setTrips(data);
    } catch (err) {
      console.error('Failed to load trips:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    loadTrips();
  }, [fromCity, toCity]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadTrips();
    setRefreshing(false);
  };

  const activeTrips = trips.filter((t) => !isPast(t.trip_date));
  const pastTrips = trips.filter((t) => isPast(t.trip_date));

  const driverCount = trips.filter((t) => t.trip_type === 'driver').length;
  const passengerCount = trips.filter((t) => t.trip_type === 'passenger').length;

  const visibleActive = activeTrips.filter((t) => t.trip_type === activeTab);
  const visiblePast = pastTrips.filter((t) => t.trip_type === activeTab);

  if (loading) {
    return null;
  }

  return (
    <>
      <Group separator="hide">
        <Div style={{ paddingTop: 0 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              marginBottom: 12,
            }}
          >
            <Avatar
              size={48}
              style={{ background: 'linear-gradient(135deg, #4D7BF3 0%, #6B8AF5 100%)' }}
            >
              <Icon24PlaceOutline width={24} height={24} fill="#fff" />
            </Avatar>
            <div>
              <Text weight="2" style={{ fontSize: 18 }}>
                {fromCity} → {toCity}
              </Text>
              <Caption style={{ color: 'var(--vkui--color_text_secondary)' }}>
                {driverCount} {pluralDrivers(driverCount)} · {passengerCount} {pluralPassengers(passengerCount)}
              </Caption>
            </div>
          </div>

          <Button
            size="l"
            stretched
            mode="primary"
            before={<Icon24AddCircleOutline />}
            onClick={onCreateTrip}
          >
            {activeTab === 'driver' ? 'Предложить поездку' : 'Оставить заявку'}
          </Button>
        </Div>
      </Group>

      {/* Вкладки под заголовком */}
      <div
        style={{
          display: 'flex',
          borderBottom: '1px solid var(--vkui--color_separator_primary)',
        }}
      >
        <TabButton
          label={`${driverCount} ${pluralDrivers(driverCount)}`}
          active={activeTab === 'driver'}
          onClick={() => setActiveTab('driver')}
        />
        <TabButton
          label={`${passengerCount} ${pluralPassengers(passengerCount)}`}
          active={activeTab === 'passenger'}
          onClick={() => setActiveTab('passenger')}
        />
      </div>

      {trips.length === 0 ? (
        <Group>
          <Placeholder
            icon={<Icon56UsersOutline />}
            title="Поездок пока нет"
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
            Станьте первым на этом направлении!
          </Placeholder>
        </Group>
      ) : (
        <>
          {visibleActive.length > 0 && (
            <Group
              header={<Header size="s">Актуальные · {visibleActive.length}</Header>}
              separator="hide"
            >
              <PullToRefresh onRefresh={handleRefresh} isFetching={refreshing}>
                {visibleActive.map((trip) => (
                  <TripCard
                    key={trip.id}
                    trip={trip}
                    onClick={() => onTripClick(trip)}
                  />
                ))}
              </PullToRefresh>
            </Group>
          )}

          {visibleActive.length === 0 && (
            <Group>
              <Placeholder
                icon={<Icon56UsersOutline />}
                title={activeTab === 'driver' ? 'Нет поездок водителей' : 'Нет заявок пассажиров'}
                action={
                  <Button size="m" before={<Icon24AddCircleOutline />} onClick={onCreateTrip}>
                    {activeTab === 'driver' ? 'Предложить поездку' : 'Оставить заявку'}
                  </Button>
                }
              >
                {activeTab === 'driver'
                  ? 'Предложите поездку первым!'
                  : 'Оставьте заявку первым!'}
              </Placeholder>
            </Group>
          )}

          {visiblePast.length > 0 && (
            <>
              <Spacing size={12} />
              <Group header={<Header size="s">Прошедшие · {visiblePast.length}</Header>}>
                {visiblePast.map((trip) => (
                  <TripCard
                    key={trip.id}
                    trip={trip}
                    onClick={() => onTripClick(trip)}
                    faded
                  />
                ))}
              </Group>
            </>
          )}
        </>
      )}

      <Spacing size={24} />
    </>
  );
}

function TabButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        flex: 1,
        padding: '14px 8px',
        border: 'none',
        background: 'transparent',
        cursor: 'pointer',
        borderBottom: active ? '2px solid #2688EB' : '2px solid transparent',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'border-color 0.2s ease',
      }}
    >
      <Text
        weight={active ? '2' : '3'}
        style={{
          fontSize: 15,
          color: active ? '#2688EB' : 'var(--vkui--color_text_secondary)',
          transition: 'color 0.2s ease',
        }}
      >
        {label}
      </Text>
    </button>
  );
}

function TripCard({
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
          size={48}
          style={{
            background: faded
              ? 'var(--vkui--color_background_secondary)'
              : isDriver
                ? 'linear-gradient(135deg, #4D7BF3 0%, #6B8AF5 100%)'
                : 'linear-gradient(135deg, #3BB4A0 0%, #4ECDB8 100%)',
          }}
        >
          {isDriver ? (
            <Icon24CarOutline width={24} height={24} fill="#fff" />
          ) : (
            <Icon24UserOutline width={24} height={24} fill="#fff" />
          )}
        </Avatar>
      }
      subtitle={
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 4 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Icon24CalendarOutline width={16} height={16} />
            <Caption style={{ color: 'var(--vkui--color_text_secondary)' }}>
              {formatRelativeDate(trip.trip_date)}
            </Caption>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Icon24ClockOutline width={16} height={16} />
            <Caption style={{ color: 'var(--vkui--color_text_secondary)' }}>
              {trip.trip_time}
            </Caption>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Icon24UserOutline width={16} height={16} />
            <Caption style={{ color: 'var(--vkui--color_text_secondary)' }}>
              {trip.seats} {isDriver ? 'мест' : 'нужно'}
            </Caption>
          </span>
        </div>
      }
      meta={
        trip.price ? (
          <Text weight="2" style={{ color: faded ? 'var(--vkui--color_text_secondary)' : 'var(--vkui--color_text_primary)', fontSize: 15 }}>
            {trip.price} ₽
          </Text>
        ) : undefined
      }
      bottom={
        <Caption style={{ color: 'var(--vkui--color_text_secondary)' }}>
          {trip.author_name} · {formatTimeAgo(trip.created_at)}
        </Caption>
      }
      multiline
    >
      <Text weight="2">{trip.author_name}</Text>
    </RichCell>
  );
}

function pluralDrivers(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return 'водитель';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return 'водителя';
  return 'водителей';
}

function pluralPassengers(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return 'пассажир';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return 'пассажира';
  return 'пассажиров';
}
