import { useState, useEffect } from 'react';
import {
  ModalRoot,
  ModalPage,
  ModalPageHeader,
  Group,
  FormItem,
  Input,
  Textarea,
  Button,
  Div,
  Spacing,
  CustomSelect,
  DateInput,
  FormLayoutGroup,
  PanelHeaderClose,
} from '@vkontakte/vkui';
import { Icon24CheckCircleOutline } from '@vkontakte/icons';
import type { Trip, TripUpdate } from '../lib/supabase';
import { updateTrip } from '../lib/api';

type Props = {
  trip: Trip | null;
  isOpen: boolean;
  onClose: () => void;
  onSaved: (trip: Trip) => void;
  onError: (msg: string) => void;
};

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = ['00', '15', '30', '45'];
const TIME_OPTIONS = HOURS.flatMap((h) => MINUTES.map((m) => ({ value: `${h}:${m}`, label: `${h}:${m}` })));

function dateToISO(date: Date | null | undefined): string {
  if (!date) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isoToDate(iso: string): Date | undefined {
  if (!iso) return undefined;
  const date = new Date(iso + 'T00:00:00');
  return isNaN(date.getTime()) ? undefined : date;
}

export function EditTripModal({ trip, isOpen, onClose, onSaved, onError }: Props) {
  const [tripDate, setTripDate] = useState('');
  const [tripTime, setTripTime] = useState('');
  const [seats, setSeats] = useState('1');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!trip) return;
    setTripDate(trip.trip_date);
    setTripTime(trip.trip_time);
    setSeats(String(trip.seats));
    setPrice(trip.price ?? '');
    setDescription(trip.description ?? '');
  }, [trip]);

  if (!trip) return null;

  const isDriver = trip.trip_type === 'driver';

  const handleSave = async () => {
    setSaving(true);
    try {
      const patch: TripUpdate = {
        trip_date: tripDate,
        trip_time: tripTime,
        seats: parseInt(seats, 10) || trip.seats,
        description: description.trim() || null,
      };
      if (isDriver) {
        patch.price = price.trim() || null;
      }
      const updated = await updateTrip(trip.id, patch);
      onSaved(updated);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Не удалось сохранить изменения';
      onError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalRoot activeModal={isOpen ? 'trip-edit' : null} onClose={onClose}>
      <ModalPage
        id="trip-edit"
        onClose={onClose}
        header={
          <ModalPageHeader before={<PanelHeaderClose onClick={onClose} />}>
            {isDriver ? 'Редактировать поездку' : 'Редактировать заявку'}
          </ModalPageHeader>
        }
      >
        <Group>
          <FormItem top="Маршрут">
            <Input value={`${trip.from_city} → ${trip.to_city}`} disabled />
          </FormItem>

          <FormItem top="Дата поездки">
            <DateInput
              value={isoToDate(tripDate)}
              onChange={(date) => setTripDate(dateToISO(date))}
              disablePast
              clearFieldLabel="Очистить дату"
              showCalendarLabel="Открыть календарь"
            />
          </FormItem>

          <FormItem top="Время отправления">
            <CustomSelect
              value={tripTime}
              onChange={(e) => setTripTime(e.target.value)}
              placeholder="Выберите время"
              searchable
              options={TIME_OPTIONS}
              emptyText="Выберите час и минуты"
            />
          </FormItem>

          <FormLayoutGroup mode="horizontal">
            <FormItem top={isDriver ? 'Мест' : 'Мест нужно'}>
              <Input
                type="number"
                min={1}
                max={20}
                value={seats}
                onChange={(e) => setSeats(e.target.value)}
              />
            </FormItem>
            {isDriver && (
              <FormItem top="Цена за место (₽)">
                <Input
                  type="text"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Напр. 500 или пусто"
                />
              </FormItem>
            )}
          </FormLayoutGroup>

          <FormItem top="Комментарий">
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Маршрут, условия, дополнительные детали…"
              rows={3}
            />
          </FormItem>
        </Group>

        <Group>
          <Div>
            <Button
              size="l"
              stretched
              loading={saving}
              onClick={handleSave}
              before={<Icon24CheckCircleOutline />}
              style={{
                background: isDriver ? '#2688EB' : '#2FA84F',
                color: '#fff',
              }}
            >
              Сохранить изменения
            </Button>
          </Div>
        </Group>
        <Spacing size={24} />
      </ModalPage>
    </ModalRoot>
  );
}
