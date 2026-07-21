import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Rectangle, CircleMarker, Popup, useMap } from 'react-leaflet';
import { useSocket } from '../context/SocketContext.jsx';
import { dataAPI } from '../services/api.js';
import { X, Users, HardHat, Wrench, AlertTriangle, Thermometer, Droplets, Wind } from 'lucide-react';

const ZONE_COORDS = {
  ZA: { center: [-33.86, 151.2], bounds: [[-33.862, 151.197], [-33.858, 151.203]] },
  ZB: { center: [-33.861, 151.205], bounds: [[-33.863, 151.202], [-33.859, 151.208]] },
  ZC: { center: [-33.859, 151.21], bounds: [[-33.861, 151.207], [-33.857, 151.213]] },
  ZD: { center: [-33.862, 151.215], bounds: [[-33.864, 151.212], [-33.86, 151.218]] },
  ZE: { center: [-33.858, 151.22], bounds: [[-33.86, 151.217], [-33.856, 151.223]] },
};

const RISK_COLORS = { safe: '#22c55e', moderate: '#f59e0b', high: '#f97316', critical: '#ef4444' };

function ZoneDetailPanel({ zoneId, onClose }) {
  const [detail, setDetail] = useState(null);
  useEffect(() => {
    if (zoneId) {
      dataAPI.getZoneDetail(zoneId).then(r => setDetail(r.data)).catch(console.error);
    }
  }, [zoneId]);

  if (!detail) return <div className="fixed right-0 top-0 h-full w-96 bg-command-card border-l border-command-border p-4 animate-slide-in"><p className="text-command-muted">Loading...</p></div>;

  const { zone, sensors, workers, permits, maintenance, recentPredictions } = detail;
  return (
    <div className="fixed right-0 top-0 h-full w-96 bg-command-card border-l border-command-border p-4 overflow-y-auto z-50 animate-slide-in">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-white">{zone.name}</h2>
        <button onClick={onClose}><X className="w-5 h-5 text-command-muted hover:text-white" /></button>
      </div>
      <div className={`risk-badge text-sm mb-4 ${zone.currentRiskLevel === 'critical' ? 'risk-critical' : zone.currentRiskLevel === 'high' ? 'risk-high' : zone.currentRiskLevel === 'moderate' ? 'risk-moderate' : 'risk-safe'}`}>
        Risk: {zone.currentRiskScore}% — {zone.currentRiskLevel.toUpperCase()}
      </div>

      <div className="space-y-4">
        <Section title="Sensors" icon={Thermometer}>
          {sensors.map((s, i) => (
            <div key={i} className="flex items-center justify-between text-xs py-1">
              <span className="text-command-muted">{s.name}</span>
              <span className={s.status === 'alarm' ? 'text-red-400 font-bold' : 'text-command-text'}>{s.currentValue}{s.unit}</span>
            </div>
          ))}
        </Section>
        <Section title={`Workers (${workers.length})`} icon={Users}>
          {workers.map((w, i) => (
            <div key={i} className="flex items-center justify-between text-xs py-1">
              <span>{w.name}</span>
              <span className={`text-command-muted ${w.status === 'at_risk' ? 'text-red-400' : ''}`}>{w.status}</span>
            </div>
          ))}
        </Section>
        <Section title={`Active Permits (${permits.length})`} icon={HardHat}>
          {permits.map((p, i) => (
            <div key={i} className="text-xs py-1">
              <p className="text-command-text">{p.permitNumber} — {p.type.replace(/_/g, ' ')}</p>
              <p className="text-command-muted">{p.status}</p>
            </div>
          ))}
        </Section>
        <Section title={`Maintenance (${maintenance.length})`} icon={Wrench}>
          {maintenance.map((m, i) => (
            <div key={i} className="text-xs py-1">
              <p className="text-command-text">{m.equipmentCode} — {m.type}</p>
              <p className="text-command-muted">{m.status}</p>
            </div>
          ))}
        </Section>
        {recentPredictions.length > 0 && (
          <Section title="Recent Risks" icon={AlertTriangle}>
            {recentPredictions.map((p, i) => (
              <div key={i} className="text-xs py-1">
                <p className="text-command-text">{p.riskType.replace(/_/g, ' ')} — {p.riskScore}%</p>
                <p className="text-command-muted">{p.severity}</p>
              </div>
            ))}
          </Section>
        )}
      </div>
    </div>
  );
}

function Section({ title, icon: Icon, children }) {
  return (
    <div className="bg-command-bg rounded-lg p-3">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-3.5 h-3.5 text-command-accent" />
        <span className="text-xs font-semibold text-command-text">{title}</span>
      </div>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

export default function PlantMap() {
  const [zones, setZones] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [selectedZone, setSelectedZone] = useState(null);
  const { sensorData, riskUpdates } = useSocket();

  useEffect(() => {
    dataAPI.getZones().then(r => setZones(r.data)).catch(console.error);
    dataAPI.getWorkers().then(r => setWorkers(r.data)).catch(console.error);
  }, []);

  const getZoneRisk = (zone) => {
    const update = riskUpdates[zone.code];
    return update?.riskLevel || zone.currentRiskLevel || 'safe';
  };

  const getZoneScore = (zone) => {
    const update = riskUpdates[zone.code];
    return update?.riskScore || zone.currentRiskScore || 0;
  };

  return (
    <div className="h-[calc(100vh-8rem)] relative">
      <div className="absolute top-4 left-4 z-[40] card p-3">
        <h3 className="text-sm font-bold text-white mb-2">Plant Zones</h3>
        <div className="space-y-1.5">
          {Object.entries(RISK_COLORS).map(([level, color]) => (
            <div key={level} className="flex items-center gap-2 text-xs">
              <div className="w-3 h-3 rounded" style={{ backgroundColor: color }} />
              <span className="text-command-muted capitalize">{level}</span>
            </div>
          ))}
        </div>
      </div>

      <MapContainer center={[-33.86, 151.21]} zoom={15} className="h-full w-full" zoomControl={false}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; SafeSphere AI" />
        {zones.map((zone) => {
          const coords = ZONE_COORDS[zone.code] || ZONE_COORDS.ZA;
          const risk = getZoneRisk(zone);
          const score = getZoneScore(zone);
          return (
            <Rectangle
              key={zone._id}
              bounds={coords.bounds}
              pathOptions={{
                color: RISK_COLORS[risk],
                fillColor: RISK_COLORS[risk],
                fillOpacity: risk === 'critical' ? 0.4 : 0.2,
                weight: risk === 'critical' ? 3 : 2,
              }}
              eventHandlers={{ click: () => setSelectedZone(zone._id) }}
            >
              <Popup>
                <div className="text-sm">
                  <p className="font-bold">{zone.name}</p>
                  <p className="text-gray-600">Risk: {score}% — {risk.toUpperCase()}</p>
                </div>
              </Popup>
            </Rectangle>
          );
        })}
        {zones.filter(z => getZoneRisk(z) === 'critical').map((zone) => {
          const coords = ZONE_COORDS[zone.code] || ZONE_COORDS.ZA;
          const center = coords.center;
          return (
            <CircleMarker
              key={`pulse-${zone._id}`}
              center={center}
              radius={20}
              pathOptions={{
                color: '#ef4444',
                fillColor: '#ef4444',
                fillOpacity: 0.15,
                weight: 2,
                opacity: 0.6,
                className: 'zone-pulse-critical',
              }}
              eventHandlers={{ click: () => setSelectedZone(zone._id) }}
            />
          );
        })}
        {workers.filter(w => w.location?.lat && w.zone).map((w) => (
          <CircleMarker
            key={w._id}
            center={[w.location.lat, w.location.lng]}
            radius={5}
            pathOptions={{
              color: w.status === 'at_risk' ? '#ef4444' : w.status === 'evacuating' ? '#f59e0b' : '#22c55e',
              fillColor: w.status === 'at_risk' ? '#ef4444' : '#22c55e',
              fillOpacity: 0.8,
            }}
          >
            <Popup><p className="text-sm">{w.name} — {w.status}</p></Popup>
          </CircleMarker>
        ))}
      </MapContainer>

      {selectedZone && <ZoneDetailPanel zoneId={selectedZone} onClose={() => setSelectedZone(null)} />}
    </div>
  );
}
