import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  getDashboardStats, getZones, getZoneDetail, getSensors, getWorkers,
  getPermits, createPermit, evaluatePermit, approvePermit, suspendPermit,
  getMaintenance, getEquipment, getRiskPredictions, getIncidents, getAlerts, getMetrics,
  simulateWhatIf,
} from '../controllers/dataController.js';

const router = Router();
router.use(authenticate);
router.get('/dashboard', getDashboardStats);
router.get('/zones', getZones);
router.get('/zones/:id', getZoneDetail);
router.get('/sensors', getSensors);
router.get('/workers', getWorkers);
router.get('/permits', getPermits);
router.post('/permits', createPermit);
router.post('/permits/:id/evaluate', evaluatePermit);
router.post('/permits/:id/approve', approvePermit);
router.post('/permits/:id/suspend', suspendPermit);
router.get('/maintenance', getMaintenance);
router.get('/equipment', getEquipment);
router.get('/predictions', getRiskPredictions);
router.get('/incidents', getIncidents);
router.get('/alerts', getAlerts);
router.get('/metrics', getMetrics);
router.post('/what-if', simulateWhatIf);
export default router;
