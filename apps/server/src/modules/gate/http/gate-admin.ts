import { Arrival, ArrivalBoard, Visitor, VisitorIdParam, VisitorList, VisitorPhotoLink, VisitorsQuery, BindCardDeviceRequest, CardDeviceKeys, GateToday, ManualArrivalRequest, DeviceIdParam, KioskDevice, KioskDeviceList, KioskIdParam, KioskPairing, MyCards } from '@absah/contracts';
import { Router, type Request } from 'express';
import { auditContext } from '../../../shared/audit';
import { requireCap } from '../../../shared/capability';
import { getActor, getCtx } from '../../../shared/context';
import { sendContract } from '../../../shared/http';
import type { ObjectStorage } from '../../../shared/storage';
import { idempotent } from '../../../shared/idempotency';
import { schoolDate } from '../../../shared/school-date';
import { resolveContext, type Auth } from '../../platform';
import { arrivalBoard, assertMayRecordArrivals, gateToday, recordManualArrival } from '../application/arrivals';
import { assertCardHolder, bindCardDevice, getDeviceKeys, getMyCards } from '../application/cards';
import { assertKioskManager, createPairing, getKiosks, revoke } from '../application/kiosks';
import { assertMayManageVisitors, leaveVisitor, listVisitors, visitorPhotoLink } from '../application/visitors';

function schoolClock(req: Request) {
  const ctx = getCtx(req);
  const timezone = ctx.memberships.find((m) => m.schoolId === ctx.schoolId)?.timezone ?? 'Asia/Jakarta';
  return { timezone, today: schoolDate(timezone), holder: ctx.caps['card.holder'] ?? 'student' };
}

/** Kiosk management (admin), card binding (holders) and piket (GRB-05/06); all behind gate.enabled. */
export function gateRouter(auth: Auth, storage: ObjectStorage): Router {
  const router = Router();
  const gate = [resolveContext(auth, { school: 'required' }), requireCap('gate.enabled')];
  const kioskWrite = idempotent({ authorizeReplay: (req) => assertKioskManager(getActor(req)) });
  const arrivalWrite = idempotent({ authorizeReplay: (req) => assertMayRecordArrivals(getActor(req)) });
  const visitorWrite = idempotent({ authorizeReplay: (req) => assertMayManageVisitors(getActor(req)) });

  const pairingWrite = idempotent({ authorizeReplay: (req) => assertKioskManager(getActor(req)), answer: 'once' });
  const bindWrite = idempotent({
    authorizeReplay: (req) => assertCardHolder(getActor(req), schoolClock(req).holder, BindCardDeviceRequest.parse(req.body).studentId),
  });

  router.post('/gate/kiosks/pairings', ...gate, pairingWrite, async (req, res) => {
    const actor = getActor(req);
    sendContract(res, KioskPairing, await createPairing(actor, auditContext(req, actor)));
  });
  router.get('/gate/kiosks', ...gate, async (req, res) => {
    sendContract(res, KioskDeviceList, await getKiosks(getActor(req)));
  });
  router.post('/gate/kiosks/:kioskId/revoke', ...gate, kioskWrite, async (req, res) => {
    const actor = getActor(req);
    sendContract(res, KioskDevice, await revoke(actor, auditContext(req, actor), KioskIdParam.parse(req.params).kioskId));
  });

  router.get('/cards/mine', ...gate, async (req, res) => {
    sendContract(res, MyCards, await getMyCards(getActor(req), schoolClock(req).holder));
  });
  router.post('/cards/devices', ...gate, bindWrite, async (req, res) => {
    const actor = getActor(req);
    const { timezone, today, holder } = schoolClock(req);
    sendContract(res, CardDeviceKeys, await bindCardDevice(actor, auditContext(req, actor), holder, timezone, today, BindCardDeviceRequest.parse(req.body)));
  });
  router.get('/cards/devices/:deviceId/keys', ...gate, async (req, res) => {
    const { timezone, today } = schoolClock(req);
    sendContract(res, CardDeviceKeys, await getDeviceKeys(getActor(req), timezone, today, DeviceIdParam.parse(req.params).deviceId));
  });

  router.post('/gate/arrivals', ...gate, arrivalWrite, async (req, res) => {
    const actor = getActor(req);
    sendContract(res, Arrival, await recordManualArrival(actor, auditContext(req, actor), schoolClock(req).timezone, ManualArrivalRequest.parse(req.body)));
  });
  router.get('/gate/board', ...gate, async (req, res) => {
    sendContract(res, ArrivalBoard, await arrivalBoard(getActor(req), schoolClock(req).timezone));
  });
  router.get('/gate/today', ...gate, async (req, res) => {
    sendContract(res, GateToday, await gateToday(getActor(req), schoolClock(req).timezone));
  });

  const visitors = [...gate, requireCap('gate.visitors')];
  router.get('/visitors', ...visitors, async (req, res) => {
    sendContract(res, VisitorList, await listVisitors(getActor(req), schoolClock(req).timezone, VisitorsQuery.parse(req.query)));
  });
  router.get('/visitors/:visitorId/photo', ...visitors, async (req, res) => {
    const actor = getActor(req);
    sendContract(res, VisitorPhotoLink, await visitorPhotoLink(actor, auditContext(req, actor), storage, VisitorIdParam.parse(req.params).visitorId));
  });
  router.patch('/visitors/:visitorId/leave', ...visitors, visitorWrite, async (req, res) => {
    const actor = getActor(req);
    sendContract(res, Visitor, await leaveVisitor(actor, auditContext(req, actor), VisitorIdParam.parse(req.params).visitorId));
  });

  return router;
}
