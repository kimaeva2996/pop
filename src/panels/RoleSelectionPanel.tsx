import type { ReactNode } from 'react';
import { Div, Text, Caption, Spacing } from '@vkontakte/vkui';
import { Icon24CarOutline, Icon24UserOutline } from '@vkontakte/icons';

export type UserRole = 'driver' | 'passenger';

type Props = {
  onSelect: (role: UserRole) => void;
};

export function RoleSelectionPanel({ onSelect }: Props) {
  return (
    <Div style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center', marginBottom: 36 }}>
        <Text weight="2" style={{ fontSize: 26, marginBottom: 8, color: 'var(--vkui--color_text_primary)' }}>
          ТыГыДыК
        </Text>
        <Caption style={{ color: 'var(--vkui--color_text_secondary)', fontSize: 14 }}>
          Поиск попутчиков
        </Caption>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 1, borderRadius: 12, overflow: 'hidden', border: '1px solid var(--vkui--color_separator_primary)' }}>
        <RoleCell
          icon={<Icon24CarOutline width={24} height={24} />}
          title="Поездки"
          onClick={() => onSelect('driver')}
        />
        <div style={{ height: 1, background: 'var(--vkui--color_separator_primary)' }} />
        <RoleCell
          icon={<Icon24UserOutline width={24} height={24} />}
          title="Ищу машину"
          onClick={() => onSelect('passenger')}
        />
      </div>

      <Spacing size={40} />
    </Div>
  );
}

type RoleCellProps = {
  icon: ReactNode;
  title: string;
  onClick: () => void;
};

function RoleCell({ icon, title, onClick }: RoleCellProps) {
  return (
    <button
      onClick={onClick}
      style={{
        width: '100%',
        padding: '16px 20px',
        border: 'none',
        cursor: 'pointer',
        background: 'var(--vkui--color_background)',
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        textAlign: 'left',
        transition: 'background 0.15s ease',
      }}
      onTouchStart={(e) => {
        e.currentTarget.style.background = 'var(--vkui--color_background_secondary)';
      }}
      onTouchEnd={(e) => {
        e.currentTarget.style.background = 'var(--vkui--color_background)';
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = 'var(--vkui--color_background_secondary)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = 'var(--vkui--color_background)';
      }}
    >
      <div style={{ color: 'var(--vkui--color_icon_secondary)', flexShrink: 0 }}>
        {icon}
      </div>
      <Text weight="3" style={{ fontSize: 17, color: 'var(--vkui--color_text_primary)', flex: 1 }}>
        {title}
      </Text>
      <div style={{ color: 'var(--vkui--color_icon_tertiary)' }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M9 18l6-6-6-6" />
        </svg>
      </div>
    </button>
  );
}
