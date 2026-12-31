import { CounselingNote, CounselingNoteIdParam, CounselingNoteList, CounselingNotesQuery, CreateCounselingNoteRequest, PointStudentList, PointStudentQuery } from '@absah/contracts';
import { Router } from 'express';
import { auditContext } from '../../../shared/audit';
import { requireCap } from '../../../shared/capability';
import { getActor } from '../../../shared/context';
import { sendContract } from '../../../shared/http';
import { idempotent } from '../../../shared/idempotency';
import { resolveContext, type Auth } from '../../platform';
import { assertCounselingWriter, completeCounselingFollowUp, findCounselingStudents, listCounselingNotes, recordCounselingNote } from '../application/counseling';
import { todayOf } from './clock';

// A replayed answer carries the note: whoever is no longer guru BK must not get it back.
const writerWrite = idempotent(undefined, { authorizeReplay: (req) => assertCounselingWriter(getActor(req)) });

/** BK notes (KSW-05), behind student.counseling. */
export function counselingRouter(auth: Auth): Router {
  const router = Router();
  const bk = [resolveContext(auth, { school: 'required' }), requireCap('student.counseling')];

  router.get('/counseling-notes/students', ...bk, async (req, res) => {
    sendContract(res, PointStudentList, await findCounselingStudents(getActor(req), PointStudentQuery.parse(req.query).q));
  });
  router.get('/counseling-notes', ...bk, async (req, res) => {
    const actor = getActor(req);
    sendContract(res, CounselingNoteList, await listCounselingNotes(actor, auditContext(req, actor), CounselingNotesQuery.parse(req.query)));
  });
  router.post('/counseling-notes', ...bk, writerWrite, async (req, res) => {
    const actor = getActor(req);
    sendContract(res, CounselingNote, await recordCounselingNote(actor, auditContext(req, actor), todayOf(req), CreateCounselingNoteRequest.parse(req.body)), 201);
  });
  router.post('/counseling-notes/:noteId/complete', ...bk, writerWrite, async (req, res) => {
    const actor = getActor(req);
    sendContract(res, CounselingNote, await completeCounselingFollowUp(actor, auditContext(req, actor), CounselingNoteIdParam.parse(req.params).noteId));
  });

  return router;
}
