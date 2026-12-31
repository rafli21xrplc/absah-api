import {
  CompleteFollowupRequest,
  CreatePointEntryRequest,
  CreatePointEvidenceRequest,
  CreatePointEvidenceResponse,
  CreatePointRuleRequest,
  EarlyWarningList,
  EarlyWarningsQuery,
  CreatePointThresholdRequest,
  FollowupTask,
  FollowupTaskIdParam,
  FollowupTaskList,
  FollowupTasksQuery,
  PointEntry,
  PointEntryIdParam,
  PointEvidenceLink,
  PointRule,
  PointRuleIdParam,
  PointRuleList,
  PointRulesQuery,
  PointThreshold,
  PointThresholdIdParam,
  PointThresholdList,
  PointThresholdsQuery,
  PointStudentList,
  PointStudentParam,
  PointStudentQuery,
  ReversePointEntryRequest,
  StudentPoints,
  UpdatePointRuleRequest,
  UpdatePointThresholdRequest,
} from '@absah/contracts';
import { Router } from 'express';
import { auditContext } from '../../../shared/audit';
import { requireCap } from '../../../shared/capability';
import { getActor } from '../../../shared/context';
import { sendContract } from '../../../shared/http';
import { idempotent, replayAllowedBy } from '../../../shared/idempotency';
import type { ObjectStorage } from '../../../shared/storage';
import { resolveContext, type Auth } from '../../platform';
import { listEarlyWarnings } from '../application/early-warning';
import { assertCanCompleteFollowup, completeFollowup, listFollowups } from '../application/followups';
import { createPointThreshold, listPointThresholds, updatePointThreshold } from '../application/thresholds';
import { createPointEvidence, findPointStudents, pointEvidenceLink, recordPointEntry, reversePointEntry, studentPoints } from '../application/point-entries';
import { createPointRule, listPointRules, updatePointRule } from '../application/point-rules';
import { todayOf } from './clock';
import { canManagePointRules, canManageThresholds, canRecordPoints, canReversePoints } from '../domain/policies';


/** Discipline points (KSW-01 rules, KSW-02 entries, KSW-03 thresholds and follow-up tasks; early warnings follow), behind student.points. */
export function pointsRouter(auth: Auth, storage: ObjectStorage): Router {
  const router = Router();
  const points = [resolveContext(auth, { school: 'required' }), requireCap('student.points')];
  const earlyWarning = [resolveContext(auth, { school: 'required' }), requireCap('student.early_warning')];

  router.get('/point-rules', ...points, async (req, res) => {
    sendContract(res, PointRuleList, await listPointRules(getActor(req), PointRulesQuery.parse(req.query).all ?? false));
  });
  router.post('/point-rules', ...points, idempotent({ authorizeReplay: replayAllowedBy(canManagePointRules) }), async (req, res) => {
    const actor = getActor(req);
    sendContract(res, PointRule, await createPointRule(actor, auditContext(req, actor), CreatePointRuleRequest.parse(req.body)), 201);
  });
  router.put('/point-rules/:ruleId', ...points, idempotent({ authorizeReplay: replayAllowedBy(canManagePointRules) }), async (req, res) => {
    const actor = getActor(req);
    const { ruleId } = PointRuleIdParam.parse(req.params);
    sendContract(res, PointRule, await updatePointRule(actor, auditContext(req, actor), ruleId, UpdatePointRuleRequest.parse(req.body)));
  });

  router.get('/point-entries/students', ...points, async (req, res) => {
    sendContract(res, PointStudentList, await findPointStudents(getActor(req), PointStudentQuery.parse(req.query).q));
  });
  router.post('/point-entries/evidence', ...points, idempotent({ authorizeReplay: replayAllowedBy(canRecordPoints) }), async (req, res) => {
    sendContract(res, CreatePointEvidenceResponse, await createPointEvidence(getActor(req), storage, CreatePointEvidenceRequest.parse(req.body)), 201);
  });
  router.post('/point-entries', ...points, idempotent({ authorizeReplay: replayAllowedBy(canRecordPoints) }), async (req, res) => {
    const actor = getActor(req);
    sendContract(res, PointEntry, await recordPointEntry(actor, auditContext(req, actor), storage, todayOf(req), CreatePointEntryRequest.parse(req.body)), 201);
  });
  router.post('/point-entries/:entryId/reverse', ...points, idempotent({ authorizeReplay: replayAllowedBy(canReversePoints) }), async (req, res) => {
    const actor = getActor(req);
    const { entryId } = PointEntryIdParam.parse(req.params);
    sendContract(res, PointEntry, await reversePointEntry(actor, auditContext(req, actor), todayOf(req), entryId, ReversePointEntryRequest.parse(req.body)), 201);
  });
  router.get('/point-entries/:entryId/evidence', ...points, async (req, res) => {
    sendContract(res, PointEvidenceLink, await pointEvidenceLink(getActor(req), storage, PointEntryIdParam.parse(req.params).entryId));
  });
  router.get('/students/:enrollmentId/points', ...points, async (req, res) => {
    sendContract(res, StudentPoints, await studentPoints(getActor(req), PointStudentParam.parse(req.params).enrollmentId));
  });

  router.get('/point-thresholds', ...points, async (req, res) => {
    sendContract(res, PointThresholdList, await listPointThresholds(getActor(req), PointThresholdsQuery.parse(req.query).all ?? false));
  });
  router.post('/point-thresholds', ...points, idempotent({ authorizeReplay: replayAllowedBy(canManageThresholds) }), async (req, res) => {
    const actor = getActor(req);
    sendContract(res, PointThreshold, await createPointThreshold(actor, auditContext(req, actor), CreatePointThresholdRequest.parse(req.body)), 201);
  });
  router.put('/point-thresholds/:thresholdId', ...points, idempotent({ authorizeReplay: replayAllowedBy(canManageThresholds) }), async (req, res) => {
    const actor = getActor(req);
    const { thresholdId } = PointThresholdIdParam.parse(req.params);
    sendContract(res, PointThreshold, await updatePointThreshold(actor, auditContext(req, actor), thresholdId, UpdatePointThresholdRequest.parse(req.body)));
  });
  router.get('/followup-tasks', ...points, async (req, res) => {
    sendContract(res, FollowupTaskList, await listFollowups(getActor(req), FollowupTasksQuery.parse(req.query).status));
  });
  const completeWrite = idempotent({ authorizeReplay: (req) => assertCanCompleteFollowup(getActor(req), FollowupTaskIdParam.parse(req.params).taskId) });
  router.post('/followup-tasks/:taskId/complete', ...points, completeWrite, async (req, res) => {
    const actor = getActor(req);
    const { taskId } = FollowupTaskIdParam.parse(req.params);
    sendContract(res, FollowupTask, await completeFollowup(actor, auditContext(req, actor), taskId, CompleteFollowupRequest.parse(req.body)));
  });

  router.get('/early-warnings', ...earlyWarning, async (req, res) => {
    sendContract(res, EarlyWarningList, await listEarlyWarnings(getActor(req), todayOf(req), EarlyWarningsQuery.parse(req.query)));
  });

  return router;
}
