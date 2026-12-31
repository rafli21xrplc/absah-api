import { LiaisonMessageParam, LiaisonSettings, LiaisonStudentList, LiaisonStudentParam, LiaisonStudentQuery, LiaisonThread, LiaisonThreadList, PostLiaisonMessageRequest, UpdateLiaisonSettingsRequest } from '@absah/contracts';
import { Router } from 'express';
import { auditContext } from '../../../shared/audit';
import { requireCap } from '../../../shared/capability';
import { getActor } from '../../../shared/context';
import { sendContract } from '../../../shared/http';
import { idempotent } from '../../../shared/idempotency';
import { resolveContext, type Auth } from '../../platform';
import { assertCanPost, assertCanRetract, assertSettingsAdmin, findStudents, getSettings, getThread, listThreads, postMessage, readThread, retract, updateSettings } from '../application/liaison';

const postWrite = idempotent({ authorizeReplay: (req) => assertCanPost(getActor(req), LiaisonStudentParam.parse(req.params).studentId) });
const retractWrite = idempotent({ authorizeReplay: (req) => assertCanRetract(getActor(req), LiaisonMessageParam.parse(req.params).messageId) });
const settingsWrite = idempotent({ authorizeReplay: (req) => assertSettingsAdmin(getActor(req)) });

/** Buku penghubung (ORT-07): orang tua in the PWA, wali kelas and guru mapel on the staff web. */
export function liaisonRouter(auth: Auth): Router {
  const router = Router();
  const guard = [resolveContext(auth, { school: 'required' }), requireCap('portal.liaison')];

  router.get('/liaison/threads', ...guard, async (req, res) => {
    sendContract(res, LiaisonThreadList, await listThreads(getActor(req)));
  });
  router.get('/liaison/students', ...guard, async (req, res) => {
    sendContract(res, LiaisonStudentList, await findStudents(getActor(req), LiaisonStudentQuery.parse(req.query).q));
  });
  router.get('/liaison/students/:studentId', ...guard, async (req, res) => {
    const actor = getActor(req);
    sendContract(res, LiaisonThread, await getThread(actor, auditContext(req, actor), LiaisonStudentParam.parse(req.params).studentId));
  });
  router.post('/liaison/students/:studentId/messages', ...guard, postWrite, async (req, res) => {
    const actor = getActor(req);
    const { studentId } = LiaisonStudentParam.parse(req.params);
    sendContract(res, LiaisonThread, await postMessage(actor, auditContext(req, actor), studentId, PostLiaisonMessageRequest.parse(req.body)));
  });
  // Marking read twice is harmless, so no Idempotency-Key.
  router.post('/liaison/students/:studentId/read', ...guard, async (req, res) => {
    await readThread(getActor(req), LiaisonStudentParam.parse(req.params).studentId);
    res.status(204).end();
  });
  router.post('/liaison/messages/:messageId/retract', ...guard, retractWrite, async (req, res) => {
    const actor = getActor(req);
    sendContract(res, LiaisonThread, await retract(actor, auditContext(req, actor), LiaisonMessageParam.parse(req.params).messageId));
  });
  router.get('/liaison/settings', ...guard, async (req, res) => {
    sendContract(res, LiaisonSettings, await getSettings(getActor(req)));
  });
  router.put('/liaison/settings', ...guard, settingsWrite, async (req, res) => {
    const actor = getActor(req);
    sendContract(res, LiaisonSettings, await updateSettings(actor, auditContext(req, actor), UpdateLiaisonSettingsRequest.parse(req.body)));
  });

  return router;
}
