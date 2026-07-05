import { Div, Text, Caption, Spacing } from '@vkontakte/vkui';
import { REGIONS, REGION_SHORT, type Region } from '../lib/regions';

type Props = {
  onSelect: (region: Region) => void;
};

export function RegionSelectionPanel({ onSelect }: Props) {
  return (
    <Div style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <Text weight="2" style={{ fontSize: 22, marginBottom: 8, color: 'var(--vkui--color_text_primary)' }}>
          Выберите регион
        </Text>
        <Caption style={{ color: 'var(--vkui--color_text_secondary)', fontSize: 14 }}>
          Поиск попутчиков по Оренбуржью, Южному Уралу и Башкортостану
        </Caption>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {REGIONS.map((region) => (
          <RegionCard
            key={region}
            region={region}
            shortName={REGION_SHORT[region]}
            onClick={() => onSelect(region)}
          />
        ))}
      </div>

      <Spacing size={32} />
    </Div>
  );
}

type RegionCardProps = {
  region: Region;
  shortName: string;
  onClick: () => void;
};

function RegionCard({ region, shortName, onClick }: RegionCardProps) {
  return (
    <button
      onClick={onClick}
      style={{
        width: '100%',
        padding: '16px 20px',
        borderRadius: 14,
        border: 'none',
        cursor: 'pointer',
        background: 'var(--vkui--color_background_secondary)',
        boxShadow: '0 2px 12px rgba(0, 0, 0, 0.08)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-2px)';
        e.currentTarget.style.boxShadow = '0 4px 20px rgba(0, 0, 0, 0.12)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = '0 2px 12px rgba(0, 0, 0, 0.08)';
      }}
    >
      <div style={{ textAlign: 'left' }}>
        <Text weight="2" style={{ fontSize: 17, color: 'var(--vkui--color_text_primary)' }}>
          {shortName}
        </Text>
        <Caption style={{ color: 'var(--vkui--color_text_secondary)' }}>
          {region}
        </Caption>
      </div>
      <div style={{ color: 'var(--vkui--color_icon_secondary)' }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M9 18l6-6-6-6" />
        </svg>
      </div>
    </button>
  );
}
