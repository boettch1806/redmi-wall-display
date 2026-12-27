import { Car } from 'lucide-react';
import { useNow } from '../hooks/useNow.js';
import { DASH, show } from '../lib/value.js';
import { haDashboardUrl, leaseStatus } from '../lib/vehicles.js';
import { Panel } from './Panel.jsx';

function Badge({ children, tone = 'quiet' }) {
  const look =
    tone === 'drive'
      ? 'bg-sky-400/20 text-sky-50 border-sky-300/40'
      : tone === 'charge'
        ? 'bg-emerald-400/20 text-emerald-50 border-emerald-300/40'
        : tone === 'warn'
          ? 'bg-amber-400/15 text-amber-50 border-amber-300/40'
          : 'bg-white/10 text-slate-200 border-white/10';
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${look}`}>
      {children}
    </span>
  );
}

function Metric({ label, children }) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] uppercase tracking-wider text-slate-500">{label}</div>
      <div className="mt-0.5 text-sm text-slate-100 tabular-nums leading-snug truncate">{children}</div>
    </div>
  );
}

function LeaseBar({ lease, odometer, now }) {
  const status = leaseStatus(lease, odometer, now);
  if (!status) {
    return <p className="text-sm text-slate-400">{DASH}</p>;
  }
  const fill = Math.round(status.progress * 1000) / 10;
  const mark = Math.round(status.plannedProgress * 1000) / 10;
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-2">
        <span className={`text-sm font-semibold ${status.tone === 'warn' ? 'text-amber-200' : 'text-emerald-200'}`}>
          {status.label}
        </span>
        <span className="text-xs text-slate-500 tabular-nums">{status.budgetText}</span>
      </div>
      <div className="relative mt-1.5 h-1.5 rounded-full bg-white/10" aria-hidden="true">
        <div
          className={`absolute inset-y-0 left-0 rounded-full ${status.tone === 'warn' ? 'bg-amber-300' : 'bg-emerald-300'}`}
          style={{ width: `${Math.max(fill, fill > 0 ? 2 : 0)}%` }}
        />
        <span
          className="absolute top-1/2 h-2.5 w-0.5 -translate-y-1/2 rounded-full bg-white/70"
          style={{ left: `calc(${mark}% - 1px)` }}
        />
      </div>
    </div>
  );
}

function energyLine(vehicle) {
  if (vehicle.kind === 'electric') {
    const bits = [vehicle.batteryText, vehicle.rangeText].filter(Boolean);
    return bits.length ? bits.join(' · ') : DASH;
  }
  const bits = [vehicle.fuelText, vehicle.rangeText].filter(Boolean);
  return bits.length ? bits.join(' · ') : DASH;
}

function VehicleCard({ vehicle, href, now }) {
  const doors = vehicle?.doors || {};
  const charging = vehicle?.charging || {};
  const title = href ? (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-base font-semibold text-slate-50 hover:text-white underline-offset-2 hover:underline"
    >
      {vehicle.label}
    </a>
  ) : (
    <span className="text-base font-semibold text-slate-50">{vehicle.label}</span>
  );

  return (
    <article className="rounded-2xl bg-black/20 px-3.5 py-3 min-w-0 flex flex-col gap-2.5">
      <div className="flex items-start justify-between gap-2 min-w-0">
        <div className="min-w-0">
          {title}
          <div className="text-xs text-slate-400 truncate">{vehicle.name}</div>
        </div>
        <div className="flex flex-wrap justify-end gap-1 shrink-0">
          {vehicle.driving ? <Badge tone="drive">Unterwegs</Badge> : null}
          {charging.active ? <Badge tone="charge">{charging.label || 'Lädt'}</Badge> : null}
          {!charging.active && charging.tone === 'warn' && charging.label ? (
            <Badge tone="warn">{charging.label}</Badge>
          ) : null}
          {vehicle.place ? <Badge>{vehicle.place}</Badge> : null}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Metric label="Stand">{show(vehicle.odometerText)}</Metric>
        <Metric label="Monat">{show(vehicle.monthText)}</Metric>
        <Metric label="Letzte Fahrt">{show(vehicle.lastTrip)}</Metric>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Metric label={vehicle.kind === 'electric' ? 'Akku' : 'Tank'}>{energyLine(vehicle)}</Metric>
        <Metric label="Türen">
          <span className={doors.ok === false ? 'text-amber-200 font-semibold' : doors.ok ? 'text-emerald-200' : undefined}>
            {show(doors.label)}
          </span>
        </Metric>
      </div>

      <LeaseBar lease={vehicle.lease} odometer={vehicle.odometer} now={now} />
    </article>
  );
}

export function FahrtenbuchTile({ vehicles, haUrl, className = '' }) {
  const now = useNow();
  const list = vehicles || [];
  const overview = haDashboardUrl(haUrl, '/fahrten-buch/fahrten');
  return (
    <Panel
      title="Fahrtenbuch"
      icon={Car}
      className={className}
      extra={
        overview ? (
          <a
            href={overview}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-slate-300 hover:text-white"
          >
            Öffnen
          </a>
        ) : null
      }
    >
      {list.length === 0 ? (
        <p className="text-sm text-slate-400">Keine Fahrzeugdaten</p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {list.map((vehicle) => (
            <VehicleCard
              key={vehicle.id}
              vehicle={vehicle}
              href={haDashboardUrl(haUrl, vehicle.logbookPath)}
              now={now}
            />
          ))}
        </div>
      )}
    </Panel>
  );
}
