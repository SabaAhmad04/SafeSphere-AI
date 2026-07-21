import { v4 as uuidv4 } from 'uuid';

export const generateId = (prefix) => {
  return `${prefix}-${Date.now()}-${uuidv4().slice(0, 8)}`;
};

export const formatTimestamp = (date) => {
  return new Date(date).toISOString();
};

export const calculateDistance = (coord1, coord2) => {
  const R = 6371000;
  const dLat = (coord2.lat - coord1.lat) * Math.PI / 180;
  const dLng = (coord2.lng - coord1.lng) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(coord1.lat * Math.PI / 180) * Math.cos(coord2.lat * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

export const getRiskColor = (level) => {
  const colors = {
    safe: '#22c55e',
    low: '#22c55e',
    moderate: '#f59e0b',
    high: '#f97316',
    critical: '#ef4444',
  };
  return colors[level] || colors.safe;
};

export const getRiskBgClass = (level) => {
  const classes = {
    safe: 'bg-green-500/20 text-green-400 border-green-500/30',
    low: 'bg-green-500/20 text-green-400 border-green-500/30',
    moderate: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    high: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    critical: 'bg-red-500/20 text-red-400 border-red-500/30',
  };
  return classes[level] || classes.safe;
};
