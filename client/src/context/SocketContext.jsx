import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { connectSocket, getSocket, disconnectSocket } from '../services/socket.js';

const SocketContext = createContext(null);

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const [connected, setConnected] = useState(false);
  const [sensorData, setSensorData] = useState({});
  const [alerts, setAlerts] = useState([]);
  const [riskUpdates, setRiskUpdates] = useState({});
  const [demoStep, setDemoStep] = useState(null);
  const [emergencyAlert, setEmergencyAlert] = useState(null);
  const [liveEvents, setLiveEvents] = useState([]);
  const socketRef = useRef(null);

  useEffect(() => {
    const s = connectSocket();
    socketRef.current = s;

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);

    const onSensorUpdate = (data) => {
      setSensorData(prev => ({ ...prev, [data.code]: data }));
      setLiveEvents(prev => [{ type: 'sensor', ...data, time: new Date() }, ...prev].slice(0, 50));
    };

    const onRiskDetected = (data) => {
      setRiskUpdates(prev => ({ ...prev, [data.zone.code]: data }));
      setLiveEvents(prev => [{ type: 'risk', ...data, time: new Date() }, ...prev].slice(0, 50));
    };

    const onRiskUpdate = (data) => {
      setRiskUpdates(prev => ({ ...prev, [data.zoneCode]: data }));
    };

    const onAlertCritical = (data) => {
      setAlerts(prev => [data.alert, ...prev].slice(0, 50));
      setEmergencyAlert(data);
      setLiveEvents(prev => [{ type: 'emergency', ...data, time: new Date() }, ...prev].slice(0, 50));
      setTimeout(() => setEmergencyAlert(null), 20000);
    };

    const onDemoStep = (data) => {
      setDemoStep(data);
      setLiveEvents(prev => [{ type: 'demo', ...data, time: new Date() }, ...prev].slice(0, 50));
    };

    const onDemoComplete = () => {
      setDemoStep(null);
      setLiveEvents(prev => [{ type: 'demo', message: 'Demo scenario completed', time: new Date() }, ...prev].slice(0, 50));
    };

    const onPermitActivated = (data) => {
      setLiveEvents(prev => [{ type: 'permit', ...data, time: new Date() }, ...prev].slice(0, 50));
    };

    const onPermitFlagged = (data) => {
      setLiveEvents(prev => [{ type: 'permit_flagged', ...data, time: new Date() }, ...prev].slice(0, 50));
    };

    const onWorkerLocation = (data) => {
      setLiveEvents(prev => [{ type: 'worker', ...data, time: new Date() }, ...prev].slice(0, 50));
    };

    const onMaintenanceStarted = (data) => {
      setLiveEvents(prev => [{ type: 'maintenance', ...data, time: new Date() }, ...prev].slice(0, 50));
    };

    const onEmergencyActivated = (data) => {
      setLiveEvents(prev => [{ type: 'emergency_activated', ...data, time: new Date() }, ...prev].slice(0, 50));
    };

    const onZoneEvacuate = (data) => {
      setLiveEvents(prev => [{ type: 'evacuation', ...data, time: new Date() }, ...prev].slice(0, 50));
    };

    s.on('connect', onConnect);
    s.on('disconnect', onDisconnect);
    s.on('sensor:update', onSensorUpdate);
    s.on('risk:detected', onRiskDetected);
    s.on('risk:update', onRiskUpdate);
    s.on('alert:critical', onAlertCritical);
    s.on('demo:step', onDemoStep);
    s.on('demo:complete', onDemoComplete);
    s.on('permit:activated', onPermitActivated);
    s.on('permit:flagged', onPermitFlagged);
    s.on('worker:location', onWorkerLocation);
    s.on('maintenance:started', onMaintenanceStarted);
    s.on('emergency:activated', onEmergencyActivated);
    s.on('zone:evacuate', onZoneEvacuate);

    if (s.connected) setConnected(true);

    return () => {
      s.off('connect', onConnect);
      s.off('disconnect', onDisconnect);
      s.off('sensor:update', onSensorUpdate);
      s.off('risk:detected', onRiskDetected);
      s.off('risk:update', onRiskUpdate);
      s.off('alert:critical', onAlertCritical);
      s.off('demo:step', onDemoStep);
      s.off('demo:complete', onDemoComplete);
      s.off('permit:activated', onPermitActivated);
      s.off('permit:flagged', onPermitFlagged);
      s.off('worker:location', onWorkerLocation);
      s.off('maintenance:started', onMaintenanceStarted);
      s.off('emergency:activated', onEmergencyActivated);
      s.off('zone:evacuate', onZoneEvacuate);
      disconnectSocket();
      socketRef.current = null;
    };
  }, []);

  const emit = useCallback((event, data) => {
    if (socketRef.current?.connected) socketRef.current.emit(event, data);
  }, []);

  const on = useCallback((event, handler) => {
    const s = socketRef.current;
    if (s) s.on(event, handler);
    return () => { if (s) s.off(event, handler); };
  }, []);

  return (
    <SocketContext.Provider value={{ socket: socketRef.current, connected, sensorData, alerts, riskUpdates, demoStep, emergencyAlert, liveEvents, emit, on }}>
      {children}
    </SocketContext.Provider>
  );
};
