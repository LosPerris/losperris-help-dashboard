'use client';

import { useT } from '@/components/I18nProvider';
import { SearchableDropdown } from './Dropdown';
import { Icons } from './Icons';

type Ch = { id: string; name: string; type: number };
type Role = { id: string; name: string; color?: number };

function roleHex(color?: number) {
  if (!color) return '#99aab5';
  return `#${color.toString(16).padStart(6, '0')}`;
}

function RoleSwatch({ color }: { color?: number }) {
  return (
    <span
      className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
      style={{ background: roleHex(color) }}
    />
  );
}

function ChannelIcon({ type }: { type: number }) {
  if (type === 2) return <Icons.volume size={14} />;
  if (type === 4) return <Icons.folder size={14} />;
  return <Icons.hash size={14} />;
}

export function ChannelSelect({
  label,
  value,
  onChange,
  channels,
  types,
  hint,
  subtitle,
  allowEmpty = true,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  channels: Ch[];
  types?: number[];
  hint?: string;
  subtitle?: string;
  allowEmpty?: boolean;
}) {
  const t = useT();
  const list = types ? channels.filter((c) => types.includes(c.type)) : channels;
  const selected = list.find((c) => c.id === value);

  function typeLabel(type: number) {
    if (type === 2) return t('channels.typeVoice');
    if (type === 4) return t('channels.typeCategory');
    if (type === 5) return t('channels.typeAnnouncements');
    return t('channels.typeText');
  }

  return (
    <SearchableDropdown
      label={label}
      subtitle={subtitle}
      hint={hint}
      value={value}
      display={selected ? `#${selected.name}` : ''}
      leading={<ChannelIcon type={selected?.type ?? 0} />}
      placeholder={t('channels.chooseChannel')}
      searchPlaceholder={t('channels.searchChannels')}
      allowEmpty={allowEmpty}
      onChange={onChange}
      options={list.map((c) => ({
        id: c.id,
        primary: `#${c.name}`,
        secondary: typeLabel(c.type),
        icon: <ChannelIcon type={c.type} />,
      }))}
    />
  );
}

export function RoleSelect({
  label,
  value,
  onChange,
  roles,
  hint,
  subtitle,
  allowEmpty = true,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  roles: Role[];
  hint?: string;
  subtitle?: string;
  allowEmpty?: boolean;
}) {
  const t = useT();
  const selected = roles.find((r) => r.id === value);

  return (
    <SearchableDropdown
      label={label}
      subtitle={subtitle}
      hint={hint}
      value={value}
      display={selected ? `@${selected.name}` : ''}
      leading={<RoleSwatch color={selected?.color} />}
      placeholder={t('channels.chooseRole')}
      searchPlaceholder={t('channels.searchRoles')}
      allowEmpty={allowEmpty}
      onChange={onChange}
      options={roles.map((r) => ({
        id: r.id,
        primary: `@${r.name}`,
        secondary: t('channels.role'),
        icon: <RoleSwatch color={r.color} />,
      }))}
    />
  );
}