// OpenAPI document built from the Zod contracts. Kept out of index.ts so web/kiosk
// bundles that import contracts do not pull in the generator.
import type { z } from 'zod';
import { OpenAPIRegistry, OpenApiGeneratorV31 } from '@asteasolutions/zod-to-openapi';
import { CounselingNote, CounselingNoteIdParam, CounselingNoteList, CounselingNotesQuery, CreateCounselingNoteRequest } from './student-affairs/counseling';
import { EarlyWarningList, EarlyWarningsQuery } from './student-affairs/early-warning';
import { BillIdParam, BillingClassList, BillsQuery, IssueBillsRequest, IssueBillsResult, MyBillsList, StudentBill, StudentBillList, VoidBillRequest } from './student-billing/bills';
import { MyExams } from './exam/mine';
import { ExamCheckIn, ExamCheckInRequest, ExamScanRequest, RoomAttendance } from './exam/attendance';
import { CreateExamRoomRequest, ExamRoom, ExamRoomIdParam, ExamRoomList, ExamRoomSeatParam, RoomRoster, MyRooms, SeatStudentsRequest, SeatStudentsResult, UpdateExamRoomRequest } from './exam/rooms';
import { EligibilityList, EligibilityQuery } from './exam/eligibility';
import { CreateExamPeriodRequest, ExamPeriod, ExamPeriodIdParam, ExamPeriodList, ExamPeriodsQuery, UpdateExamPeriodRequest } from './exam/periods';
import { BillingRecap, BillingRecapQuery } from './student-billing/recap';
import { InstallmentIdParam, RequestStudentPaymentRequest, StudentPayment } from './student-billing/payments';
import { CreateFeeTypeRequest, FeeType, FeeTypeIdParam, FeeTypeList, FeeTypesQuery, UpdateFeeTypeRequest } from './student-billing/fees';
import { TeacherAttendance, TeacherToday } from './teacher/attendance';
import { TeacherReport, TeacherReportQuery } from './teacher/report';
import { AssignSubstituteRequest, CandidateList, CandidatesQuery, SubstitutionItem, SubstitutionList, SubstitutionsQuery } from './teacher/substitutions';
import { CreateTeacherLeaveRequest, DecideTeacherLeaveRequest, TeacherLeave, TeacherLeaveIdParam, TeacherLeaveList, TeacherLeavesQuery } from './teacher/leave';
import {
  CompleteFollowupRequest,
  CreatePointThresholdRequest,
  FollowupTask,
  FollowupTaskIdParam,
  FollowupTaskList,
  FollowupTasksQuery,
  PointThreshold,
  PointThresholdIdParam,
  PointThresholdList,
  PointThresholdsQuery,
  UpdatePointThresholdRequest,
} from './student-affairs/followup';
import {
  CreatePointEntryRequest,
  CreatePointEvidenceRequest,
  CreatePointEvidenceResponse,
  CreatePointRuleRequest,
  PointEntry,
  PointEntryIdParam,
  PointEvidenceLink,
  PointRule,
  PointRuleIdParam,
  PointRuleList,
  PointRulesQuery,
  PointStudentList,
  PointStudentParam,
  PointStudentQuery,
  ReversePointEntryRequest,
  StudentPoints,
  UpdatePointRuleRequest,
} from './student-affairs/points';
import {
  SchoolCapabilitiesResponse,
  SchoolProfileResponse,
  SchoolSetupResponse,
  SetupStepParam,
  UpdateSetupStepRequest,
  UpdateSchoolCapabilitiesRequest,
  UpdateSchoolProfileRequest,
} from './academic/school-settings';
import {
  CreateImportRequest,
  CreateImportResponse,
  ImportIdParam,
  StudentImportList,
  StudentImportResponse,
} from './academic/imports';
import {
  ClassList,
  ClassListItem,
  EnrollmentIdParam,
  StudentList,
  StudentListItem,
  StudentListQuery,
  UpdateEnrollmentRequest,
} from './academic/registry';
import {
  ClassIdParam,
  CreateSubjectRequest,
  PutScheduleSlotRequest,
  ReplaceSchedulePeriodsRequest,
  SchedulePeriodsResponse,
  ScheduleQuery,
  ScheduleResponse,
  ScheduleSlot,
  SlotIdParam,
  Subject,
  SubjectList,
  TeacherList,
  UpdateClassRequest,
} from './academic/schedule';
import {
  CreateLearningGroupRequest,
  GroupIdParam,
  LearningGroup,
  LearningGroupDetail,
  LearningGroupList,
  ReplaceGroupMembersRequest,
} from './academic/learning-groups';
import {
  CommitScheduleImportRequest,
  CreateScheduleImportRequest,
  CreateScheduleImportResponse,
  ScheduleImportPreview,
  ScheduleImportResult,
  UploadIdParam,
} from './academic/schedule-import';
import {
  Correction,
  CorrectionIdParam,
  CorrectionList,
  CorrectionListQuery,
  CreateCorrectionsRequest,
  DecideCorrectionRequest,
} from './attendance/corrections';
import { JournalQuery, JournalResponse } from './attendance/journal';
import { ClassStudentHours, ClassStudentHoursParams, ClassStudentHoursQuery } from './attendance/student-hours';
import { SessionDetail, SessionIdParam, SubmitSessionRequest, SyncSessionRequest, SyncSessionResult, TodayQuery, TodayResponse } from './attendance/sessions';
import { ErrorBody } from './common';
import { BindCardDeviceRequest, CardDeviceKeys, DeviceIdParam, MyCards } from './gate/cards';
import { Arrival, ArrivalBoard, GateToday, ManualArrivalRequest } from './gate/arrivals';
import { LiaisonMessageParam, LiaisonSettings, LiaisonStudentList, LiaisonStudentParam, LiaisonStudentQuery, LiaisonThread, LiaisonThreadList, PostLiaisonMessageRequest, UpdateLiaisonSettingsRequest } from './portal/liaison';
import { Activity, ActivityIdParam, ActivityList, ActivityMemberList, ActivityRecap, ActivityRecapQuery, ActivityStudentQuery, CreateActivityRequest, OpenActivitySessionRequest, SetActivityMembersRequest, UpdateActivityRequest } from './activity/activities';
import { ClassHabitsParams, ClassHabitsQuery, ClassHabitWeek, HabitDay, HabitJournal, HabitParams, HabitRangeQuery, PutHabitsRequest } from './activity/habits';
import { PklAssessmentExportQuery } from './pkl/assessment';
import { OpenDailyAttendance, OpenDailyAttendanceQuery } from './integration/open';
import { ApiKey, ApiKeyIdParam, ApiKeyList, CreatedApiKey, CreateApiKeyRequest } from './integration/api-keys';
import { CreatedWebhook, CreateWebhookRequest, UpdateWebhookRequest, Webhook, WebhookDeliveryList, WebhookIdParam, WebhookList, WebhookTestQueued } from './integration/webhooks';
import { AlumniFromClassRequest, AlumniFromClassResult, CreateTracerAlumnusRequest, SaveTracerResponseRequest, InviteTracerRequest, InviteTracerResult, TracerClassList, TracerAlumniList, TracerFormContext, TracerAlumniQuery, TracerAlumnus, TracerAlumnusIdParam, TracerRecap } from './pkl/tracer';
import { PKL_NOTE, PKL_PATHS } from './pkl/paths';
import { CreateMemorizationLogRequest, MemorizationLog, MemorizationLogList, MemorizationLogQuery, MemorizationStudentList, MemorizationStudentQuery } from './activity/memorization';
import {
  AddTppkCaseEventRequest,
  CreateTppkCaseRequest,
  CreateTppkReportRequest,
  SetTppkMembersRequest,
  TppkCaseDetail,
  TppkCaseIdParam,
  TppkCaseList,
  TppkCaseNoteRequest,
  TppkCasesQuery,
  TppkChannel,
  TppkCodeParam,
  TppkMemberList,
  TppkReportDetail,
  TppkReportIdParam,
  TppkReportList,
  TppkReportReceipt,
  TppkReportsQuery,
  TppkSchoolParam,
  TppkTrackResponse,
} from './student-affairs/tppk';
import { CreateUksVisitRequest, UksStudentList, UksStudentQuery, UksVisit, UksVisitList, UksVisitsQuery } from './student-affairs/uks';
import { CreateKioskPickupPhotoRequest, KioskUnlistedPickup, KioskUnlistedPickupRequest, LinkHeldPickups, LinkPickupDecisionRequest, PickupEvent, PickupEventActionParam, PickupEventIdParam, PickupEventList, PickupEventsQuery, KioskCheckoutBatch, KioskCheckoutResults, CreatePickupGuardianRequest, CreatePickupPhotoRequest, CreatePickupPhotoResponse, PickupGuardian, PickupGuardianActionParam, PickupGuardianIdParam, PickupGuardianList, PickupGuardiansQuery, PickupPhotoLink } from './gate/pickup';
import { CreateVisitorPhotoRequest, CreateVisitorPhotoResponse, CreateVisitorRequest, Visitor, VisitorPhotoLink, VisitorHostList, VisitorIdParam, VisitorList, VisitorsQuery } from './gate/visitors';
import { NotificationOverview } from './notify/notifications';
import { NotificationPreferences, UpdateNotificationPreferencesRequest } from './notify/preferences';
import { PushConfig, PushStatus, PushSubscribeRequest, PushUnsubscribeRequest } from './push/subscriptions';
import { StudentContacts, StudentIdParam, UpdateStudentContactsRequest } from './academic/contacts';
import { ActionLinkCardRequest, ActionLinkContext, ActionLinkLeave, ActionLinkLeaveRequest, PortalAttendance, PortalAttendanceQuery } from './portal/links';
import { KioskDay, KioskScanBatch, KioskScanResults } from './gate/scans';
import { KioskDevice, KioskDeviceList, KioskHeartbeatRequest, KioskHeartbeatResponse, KioskIdParam, KioskPairing, PairKioskRequest, PairKioskResponse } from './gate/kiosks';
import {
  CreateLeaveAttachmentRequest,
  CreateLeaveAttachmentResponse,
  CreateLeaveRequest,
  DecideLeaveRequest,
  LeaveAttachmentLink,
  LeaveRequest,
  LeaveRequestIdParam,
  LeaveRequestList,
  LeaveRequestListQuery,
  LeaveStudentList,
} from './leave/leave-requests';
import {
  AcceptInvitationRequest,
  AcceptInvitationResponse,
  CreateInvitationRequest,
  InvitationPreviewResponse,
  InvitationResponse,
  InvitationTokenRequest,
} from './platform/invitations';
import { MeContextResponse, MembershipIdParam, SchoolMember, SchoolMembersResponse, UpdateMembershipStatusRequest } from './platform/context';
import { HealthResponse } from './platform/health';
import { CreateWorkspaceExportRequest, WorkspaceExport, WorkspaceExportDownload, WorkspaceExportIdParam, WorkspaceExportList } from './platform/workspace-export';
import { CreateCharacterReportRequest, CreateExportRequest, ExportDownload, ExportIdParam, ExportJob, ExportJobList } from './report/exports';
import { CollectionDashboardList, PrincipalDashboard } from './report/dashboard';
import { MbgDaily, MbgDailyQuery, MbgForecast, MbgForecastQuery, MbgSettings, UpdateMbgSettingsRequest } from './report/mbg';
import { InvoiceDetail, InvoiceIdParam, InvoiceList } from './billing/invoices';
import { CreatePaymentRequest, Payment, PaymentList } from './billing/payments';
import { ClassRecapDetail, ClassRecapList, RecapClassIdParam, ReportPeriodQuery, ReportSemesterList, SessionCompliance } from './report/recap';

export const API_BASE_PATH = '/api/v1';

function buildRegistry(): OpenAPIRegistry {
  const registry = new OpenAPIRegistry();
  // Component names come from each schema's .meta({ id }).
  const errorBody = ErrorBody;
  const healthResponse = HealthResponse;

  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/health`,
    tags: ['platform'],
    summary: 'Liveness check',
    responses: {
      200: { description: 'API is up', content: { 'application/json': { schema: healthResponse } } },
      500: { description: 'Unexpected error', content: { 'application/json': { schema: errorBody } } },
    },
  });

  const errors = (...codes: number[]) =>
    Object.fromEntries(
      codes.map((code) => [code, { description: ERROR_DESCRIPTIONS[code] ?? 'Error', content: { 'application/json': { schema: errorBody } } }]),
    );
  const schoolHeader = {
    name: 'X-School-Id',
    in: 'header' as const,
    description: 'Active school (workspace). Must be a school where the user has an active membership.',
    schema: { type: 'string' as const, format: 'uuid' },
  };
  const idempotencyHeader = {
    name: 'Idempotency-Key',
    in: 'header' as const,
    required: true,
    description: 'One key per user action, reused on retry. Same key with a different body gives 422.',
    schema: { type: 'string' as const, pattern: '^[A-Za-z0-9_\\-:.]{8,128}$' },
  };

  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/me/context`,
    tags: ['platform'],
    summary: 'Current user, their schools, and roles in the active school',
    description: 'X-School-Id is optional here. Admin/operator without TOTP get 403 TWO_FACTOR_REQUIRED when a school is selected.',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: false }],
    responses: {
      200: { description: 'Context', content: { 'application/json': { schema: MeContextResponse } } },
      ...errors(400, 401, 403),
    },
  });

  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/school/members`,
    tags: ['platform'],
    summary: 'Members of the active school (admin, operator, kepsek, wakasek)',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    responses: {
      200: { description: 'Members', content: { 'application/json': { schema: SchoolMembersResponse } } },
      ...errors(400, 401, 403),
    },
  });

  registry.registerPath({
    method: 'patch',
    path: `${API_BASE_PATH}/school/members/{membershipId}`,
    tags: ['platform'],
    summary: 'Activate or suspend a membership (admin)',
    description: 'Idempotent: send Idempotency-Key. Admins cannot change their own membership.',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: {
      params: MembershipIdParam,
      body: { content: { 'application/json': { schema: UpdateMembershipStatusRequest } } },
    },
    responses: {
      200: {
        description: 'Updated membership. Replays carry Idempotent-Replayed: true.',
        content: { 'application/json': { schema: SchoolMember } },
      },
      ...errors(400, 401, 403, 404, 409, 422),
    },
  });

  const adminWrite = (summary: string, path: string, method: 'patch' | 'put', body: typeof UpdateSchoolProfileRequest | typeof UpdateSchoolCapabilitiesRequest, response: typeof SchoolProfileResponse | typeof SchoolCapabilitiesResponse) =>
    registry.registerPath({
      method,
      path: `${API_BASE_PATH}${path}`,
      tags: ['academic'],
      summary,
      description: 'Admin only. Idempotent: send Idempotency-Key. attendance.mode changes apply from tomorrow (school timezone).',
      security: [{ session: [] }],
      parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
      request: { body: { content: { 'application/json': { schema: body } } } },
      responses: {
        200: { description: 'Saved', content: { 'application/json': { schema: response } } },
        ...errors(400, 401, 403, 409, 422),
      },
    });
  adminWrite('Change the school level / madrasah profile', '/school/profile', 'patch', UpdateSchoolProfileRequest, SchoolProfileResponse);
  adminWrite('Override capabilities of the school', '/school/capabilities', 'put', UpdateSchoolCapabilitiesRequest, SchoolCapabilitiesResponse);
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/school/capabilities`,
    tags: ['academic'],
    summary: 'Capability settings of the active school (admin)',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    responses: {
      200: { description: 'Settings', content: { 'application/json': { schema: SchoolCapabilitiesResponse } } },
      ...errors(400, 401, 403),
    },
  });

  const setupResponse = {
    200: { description: 'Wizard progress', content: { 'application/json': { schema: SchoolSetupResponse } } },
  };
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/school/setup`,
    tags: ['academic'],
    summary: 'Setup wizard progress of the active school (admin)',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    responses: { ...setupResponse, ...errors(400, 401, 403) },
  });
  registry.registerPath({
    method: 'put',
    path: `${API_BASE_PATH}/school/setup/steps/{step}`,
    tags: ['academic'],
    summary: 'Mark a wizard step done or skipped (admin)',
    description: 'Naturally idempotent. profile and level cannot be skipped.',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: {
      params: SetupStepParam,
      body: { content: { 'application/json': { schema: UpdateSetupStepRequest } } },
    },
    responses: { ...setupResponse, ...errors(400, 401, 403) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/school/setup/complete`,
    tags: ['academic'],
    summary: 'Finish the setup wizard (admin)',
    description: 'Naturally idempotent (keeps the first completion time). 409 until profile and level are done.',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    responses: { ...setupResponse, ...errors(400, 401, 403, 409) },
  });

  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/school/invitations`,
    tags: ['platform'],
    summary: 'Invite a staff member by email or WhatsApp number (admin)',
    description: 'Returns the invite link once; re-inviting a pending member replaces the link. A resend with the same Idempotency-Key never returns it again: 409 with details.reason = shown_once.',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: CreateInvitationRequest } } } },
    responses: {
      201: { description: 'Invited', content: { 'application/json': { schema: InvitationResponse } } },
      ...errors(400, 401, 403, 409, 422),
    },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/invitations/preview`,
    tags: ['platform'],
    summary: 'Show an invitation before accepting it (public, token in body)',
    request: { body: { content: { 'application/json': { schema: InvitationTokenRequest } } } },
    responses: {
      200: { description: 'Invitation', content: { 'application/json': { schema: InvitationPreviewResponse } } },
      ...errors(400, 404),
    },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/invitations/accept`,
    tags: ['platform'],
    summary: 'Accept an invitation; email accounts without a password choose one, accounts with one must be signed in',
    request: { body: { content: { 'application/json': { schema: AcceptInvitationRequest } } } },
    responses: {
      200: { description: 'Accepted', content: { 'application/json': { schema: AcceptInvitationResponse } } },
      ...errors(400, 401, 403, 404),
    },
  });

  const importResponse = (description: string) => ({
    200: { description, content: { 'application/json': { schema: StudentImportResponse } } },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/imports/dapodik`,
    tags: ['academic'],
    summary: 'Start a Dapodik import: returns a presigned PUT for the .xlsx (admin, operator)',
    description: 'Needs data.source = dapodik. Upload the file to upload.url, then POST /imports/{importId}/parse.',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: CreateImportRequest } } } },
    responses: {
      201: { description: 'Created', content: { 'application/json': { schema: CreateImportResponse } } },
      ...errors(400, 401, 403, 404, 409, 422),
    },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/imports/emis`,
    tags: ['academic'],
    summary: 'Start an EMIS import (madrasah): returns a presigned PUT for the .xlsx (admin, operator)',
    description: 'Needs data.source = emis (AKD-09). Same flow as Dapodik: upload, POST /imports/{importId}/parse, preview, commit. Column layout provisional (TODO(pilot)).',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: CreateImportRequest } } } },
    responses: {
      201: { description: 'Created', content: { 'application/json': { schema: CreateImportResponse } } },
      ...errors(400, 401, 403, 404, 409, 422),
    },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/imports/{importId}/parse`,
    tags: ['academic'],
    summary: 'Queue parsing of the uploaded file, or refresh a ready preview (admin, operator)',
    description: 'Naturally idempotent. Poll GET /imports/{importId} until status is ready or failed.',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { params: ImportIdParam },
    responses: { ...importResponse('Import'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/imports/{importId}/commit`,
    tags: ['academic'],
    summary: 'Apply a ready import in one transaction (admin, operator)',
    description:
      'Creates the academic year and rombel when needed, adds new students, applies changes and flags students missing from the file as calon keluar (never deletes). Committing again returns the result. 409 with details.reason = stale_preview when data changed since the preview: refresh with POST /imports/{importId}/parse.',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: ImportIdParam },
    responses: { ...importResponse('Committed import'), ...errors(400, 401, 403, 404, 409, 422) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/imports/{importId}`,
    tags: ['academic'],
    summary: 'Import status and preview (admin, operator)',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { params: ImportIdParam },
    responses: { ...importResponse('Import with preview'), ...errors(400, 401, 403, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/imports`,
    tags: ['academic'],
    summary: 'Recent imports without preview items (admin, operator)',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    responses: {
      200: { description: 'Imports', content: { 'application/json': { schema: StudentImportList } } },
      ...errors(400, 401, 403),
    },
  });

  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/students`,
    tags: ['academic'],
    summary: 'Students with their rombel in the active year (admin, operator, kepsek, wakasek)',
    description: 'Cursor pagination ordered by name. NIK is never returned.',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: StudentListQuery },
    responses: {
      200: { description: 'Students', content: { 'application/json': { schema: StudentList } } },
      ...errors(400, 401, 403),
    },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/classes`,
    tags: ['academic'],
    summary: 'Rombel of the active academic year with student counts (admin, operator, kepsek, wakasek)',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    responses: {
      200: { description: 'Rombel', content: { 'application/json': { schema: ClassList } } },
      ...errors(400, 401, 403),
    },
  });
  registry.registerPath({
    method: 'patch',
    path: `${API_BASE_PATH}/enrollments/{enrollmentId}`,
    tags: ['academic'],
    summary: 'Settle a calon keluar student: keep, moved or left (admin, operator)',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: {
      params: EnrollmentIdParam,
      body: { content: { 'application/json': { schema: UpdateEnrollmentRequest } } },
    },
    responses: {
      200: { description: 'Student', content: { 'application/json': { schema: StudentListItem } } },
      ...errors(400, 401, 403, 404, 409, 422),
    },
  });

  const json = (schema: z.ZodType, description: string) => ({ description, content: { 'application/json': { schema } } });
  const scheduleRead = (path: string, summary: string, response: z.ZodType, request?: { query?: z.ZodObject }) =>
    registry.registerPath({
      method: 'get',
      path: `${API_BASE_PATH}${path}`,
      tags: ['academic'],
      summary,
      security: [{ session: [] }],
      parameters: [{ ...schoolHeader, required: true }],
      ...(request ? { request } : {}),
      responses: { 200: json(response, 'OK'), ...errors(400, 401, 403) },
    });
  scheduleRead('/subjects', 'Subjects of the school (staff)', SubjectList);
  scheduleRead('/schedule/periods', 'Jam pelajaran per weekday (staff)', SchedulePeriodsResponse);
  scheduleRead('/schedule/teachers', 'Staff who can teach or be wali kelas (schedule managers)', TeacherList);
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/schedule`,
    tags: ['academic'],
    summary: 'Weekly timetable of one rombel, learning group or teacher (staff)',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: ScheduleQuery },
    responses: { 200: json(ScheduleResponse, 'Timetable'), ...errors(400, 401, 403) },
  });
  const scheduleWrite = (method: 'post' | 'put' | 'patch' | 'delete', path: string, summary: string, response: z.ZodType | null, body?: z.ZodType, params?: z.ZodObject, description?: string) =>
    registry.registerPath({
      method,
      path: `${API_BASE_PATH}${path}`,
      tags: ['academic'],
      summary,
      ...(description ? { description } : {}),
      security: [{ session: [] }],
      parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
      request: { ...(params ? { params } : {}), ...(body ? { body: { content: { 'application/json': { schema: body } } } } : {}) },
      responses: { ...(response ? { 200: json(response, 'Saved') } : { 204: { description: 'Deleted' } }), ...errors(400, 401, 403, 404, 409, 422) },
    });
  scheduleWrite('post', '/subjects', 'Add a subject (admin, operator, wakasek)', Subject, CreateSubjectRequest);
  scheduleWrite('put', '/schedule/periods', 'Replace jam pelajaran (admin, operator, wakasek)', SchedulePeriodsResponse, ReplaceSchedulePeriodsRequest, undefined, '409 when a removed period still has lessons.');
  scheduleWrite(
    'put',
    '/schedule/slots',
    'Set the lesson of a rombel or group at a day and period (admin, operator, wakasek)',
    ScheduleSlot,
    PutScheduleSlotRequest,
    undefined,
    '409 SCHEDULE_CONFLICT with details.conflicts (ScheduleConflictDetail[]) when the teacher or any student already has a lesson then.',
  );
  scheduleWrite('delete', '/schedule/slots/{slotId}', 'Remove a lesson (admin, operator, wakasek)', null, undefined, SlotIdParam);
  scheduleWrite('patch', '/classes/{classId}', 'Set the wali kelas of a rombel (admin, operator, wakasek)', ClassListItem, UpdateClassRequest, ClassIdParam);

  scheduleRead('/learning-groups', 'Learning groups of the active year (staff; attendance.learningGroups)', LearningGroupList);
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/learning-groups/{groupId}`,
    tags: ['academic'],
    summary: 'A learning group with its members (staff; attendance.learningGroups)',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { params: GroupIdParam },
    responses: { 200: json(LearningGroupDetail, 'Group'), ...errors(400, 401, 403, 404) },
  });
  scheduleWrite('post', '/learning-groups', 'Create a learning group (admin, operator, wakasek)', LearningGroup, CreateLearningGroupRequest);
  scheduleWrite(
    'put',
    '/learning-groups/{groupId}/members',
    'Replace the members of a learning group (admin, operator, wakasek)',
    LearningGroupDetail,
    ReplaceGroupMembersRequest,
    GroupIdParam,
    '409 SCHEDULE_CONFLICT when a new member already has a lesson at one of the group lesson times.',
  );

  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/schedule/template.xlsx`,
    tags: ['academic'],
    summary: 'Absah schedule template, filled with the current rombel lessons (schedule managers)',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    responses: {
      200: { description: 'Excel workbook', content: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': { schema: { type: 'string', format: 'binary' } } } },
      ...errors(401, 403, 409),
    },
  });
  scheduleWrite('post', '/schedule/imports', 'Presigned upload for a filled schedule template (admin, operator, wakasek)', CreateScheduleImportResponse, CreateScheduleImportRequest);
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/schedule/imports/{uploadId}/preview`,
    tags: ['academic'],
    summary: 'Dry run of a schedule import: lessons, new subjects and per-row errors including clashes',
    description: '400 when the file is not the Absah template; 409 when nothing was uploaded yet. Writes nothing.',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { params: UploadIdParam },
    responses: { 200: json(ScheduleImportPreview, 'Preview'), ...errors(400, 401, 403, 409) },
  });
  scheduleWrite(
    'post',
    '/schedule/imports/{uploadId}/commit',
    'Apply a schedule import in one transaction (admin, operator, wakasek)',
    ScheduleImportResult,
    CommitScheduleImportRequest,
    UploadIdParam,
    'Replaces every lesson of the rombel in the file. 409 stale_preview when the file or school data changed since the preview, 409 has_errors while rows have errors.',
  );

  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/attendance/today`,
    tags: ['attendance'],
    summary: "Today's sessions: mine (teacher, wali kelas) or all (admin, operator, kepsek, wakasek, piket)",
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: TodayQuery },
    responses: { 200: json(TodayResponse, 'Sessions of the school date'), ...errors(400, 401, 403) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/sessions/{sessionId}`,
    tags: ['attendance'],
    summary: 'A session with its students and current statuses',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { params: SessionIdParam },
    responses: { 200: json(SessionDetail, 'Session'), ...errors(401, 403, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/sessions/{sessionId}/submit`,
    tags: ['attendance'],
    summary: 'Fill a session: everyone present except the listed exceptions',
    description:
      'Statuses from izin, UKS or an approved correction are kept. 409 SESSION_LOCKED after 23.59: request a correction instead. Emits attendance.absent_marked for students newly marked A.',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: SessionIdParam, body: { content: { 'application/json': { schema: SubmitSessionRequest } } } },
    responses: { 200: json(SessionDetail, 'Filled session'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/sessions/{sessionId}/sync`,
    tags: ['attendance'],
    summary: 'Send a session filled offline (PRS-08)',
    description: 'Same list as submit plus capturedAt. A session still open is submitted (outcome submitted, session set); one locked meanwhile is not refused: the students whose answer differs from the record become correction requests (outcome correction_requested), skipping izin/UKS rows and those already pending; nothing different gives unchanged. Safe to retry with the same Idempotency-Key.',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: SessionIdParam, body: { content: { 'application/json': { schema: SyncSessionRequest } } } },
    responses: { 200: json(SyncSessionResult, 'Outcome'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/classes/{classId}/student-hours`,
    tags: ['attendance'],
    summary: "Every lesson of a rombel's students on one day, learning groups included (AKD-10)",
    description: 'For the wali kelas of the rombel and for admin, operator, kepsek, wakasek, piket; others 404. date defaults to today (school timezone). Activity sessions are not included.',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { params: ClassStudentHoursParams, query: ClassStudentHoursQuery },
    responses: { 200: json(ClassStudentHours, 'Sessions and per-student statuses'), ...errors(400, 401, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/teaching-journal`,
    tags: ['attendance'],
    summary: 'Jurnal mengajar of one month: per-period sessions with their topic (PRS-09)',
    description: 'A guru sees only their own sessions. admin, kepsek and wakasek may pass teacherId, or omit it for every teacher.',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: JournalQuery },
    responses: { 200: json(JournalResponse, 'Journal entries'), ...errors(400, 401, 403) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/teaching-journal/export.xlsx`,
    tags: ['attendance'],
    summary: 'Excel of one teacher\'s jurnal mengajar for a month',
    description: 'teacherId is required for managers; a guru gets their own.',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: JournalQuery },
    responses: {
      200: { description: 'Excel workbook', content: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': { schema: { type: 'string', format: 'binary' } } } },
      ...errors(400, 401, 403, 404),
    },
  });

  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/sessions/{sessionId}/corrections`,
    tags: ['attendance'],
    summary: 'Ask to correct students in a locked session (whoever may fill it)',
    description: '409 when the session is not locked yet (fill it directly) or a change is already pending.',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: SessionIdParam, body: { content: { 'application/json': { schema: CreateCorrectionsRequest } } } },
    responses: { 200: json(CorrectionList, 'Created requests'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/corrections`,
    tags: ['attendance'],
    summary: 'Correction requests: all for wakasek and kepsek, own requests for others',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: CorrectionListQuery },
    responses: { 200: json(CorrectionList, 'Requests'), ...errors(400, 401, 403) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/corrections/{correctionId}/decide`,
    tags: ['attendance'],
    summary: 'Approve or reject a correction (wakasek, kepsek; not your own request)',
    description: 'Approval writes the status with source manual, which nothing else overrides, and recomputes daily attendance.',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: CorrectionIdParam, body: { content: { 'application/json': { schema: DecideCorrectionRequest } } } },
    responses: { 200: json(Correction, 'Decided'), ...errors(400, 401, 403, 404, 409) },
  });

  const leaveParams = [{ ...schoolHeader, required: true }];
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/leave-requests/students`,
    tags: ['leave'],
    summary: 'Students the caller may request izin for (children, rombel, or all for wakasek/kepsek)',
    security: [{ session: [] }],
    parameters: leaveParams,
    responses: { 200: json(LeaveStudentList, 'Students'), ...errors(401, 403) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/leave-requests/attachments`,
    tags: ['leave'],
    summary: 'Presigned upload for a letter or photo (5 MB, JPEG/PNG/WebP/PDF)',
    security: [{ session: [] }],
    parameters: [...leaveParams, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: CreateLeaveAttachmentRequest } } } },
    responses: { 200: json(CreateLeaveAttachmentResponse, 'Upload'), ...errors(400, 401, 403) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/leave-requests`,
    tags: ['leave'],
    summary: 'Request izin: a parent (pending) or the wali kelas / wakasek / kepsek (approved at once)',
    description: 'At most 30 days, starting at most 7 days back. 409 overlap when the student already has izin on one of the days.',
    security: [{ session: [] }],
    parameters: [...leaveParams, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: CreateLeaveRequest } } } },
    responses: { 200: json(LeaveRequest, 'Created'), ...errors(400, 401, 404, 409) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/leave-requests`,
    tags: ['leave'],
    summary: 'Izin: all for wakasek/kepsek; own, rombel or children for others',
    security: [{ session: [] }],
    parameters: leaveParams,
    request: { query: LeaveRequestListQuery },
    responses: { 200: json(LeaveRequestList, 'Requests'), ...errors(400, 401) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/leave-requests/{leaveRequestId}`,
    tags: ['leave'],
    summary: 'One izin',
    security: [{ session: [] }],
    parameters: leaveParams,
    request: { params: LeaveRequestIdParam },
    responses: { 200: json(LeaveRequest, 'Request'), ...errors(401, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/leave-requests/{leaveRequestId}/attachment`,
    tags: ['leave'],
    summary: 'A 5-minute link to view the attachment',
    security: [{ session: [] }],
    parameters: leaveParams,
    request: { params: LeaveRequestIdParam },
    responses: { 200: json(LeaveAttachmentLink, 'Link'), ...errors(401, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/leave-requests/{leaveRequestId}/decide`,
    tags: ['leave'],
    summary: 'Approve or reject a pending izin (wali kelas, wakasek, kepsek)',
    description: 'Approval fills the sessions in the range with S (sakit) or I (izin), also sessions created later.',
    security: [{ session: [] }],
    parameters: [...leaveParams, idempotencyHeader],
    request: { params: LeaveRequestIdParam, body: { content: { 'application/json': { schema: DecideLeaveRequest } } } },
    responses: { 200: json(LeaveRequest, 'Decided'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/leave-requests/{leaveRequestId}/cancel`,
    tags: ['leave'],
    summary: 'Cancel a pending or approved izin (requester or wali kelas); attendance falls back to the next source',
    security: [{ session: [] }],
    parameters: [...leaveParams, idempotencyHeader],
    request: { params: LeaveRequestIdParam },
    responses: { 200: json(LeaveRequest, 'Cancelled'), ...errors(401, 403, 404, 409) },
  });

  const gateParams = [{ ...schoolHeader, required: true }];
  const gateNote = 'Requires gate.enabled (404 CAPABILITY_DISABLED otherwise).';
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/gate/kiosks/pairings`,
    tags: ['gate'],
    summary: 'One-time pairing code for a new kiosk (admin, operator; 10 minutes)',
    description: `${gateNote} A resend with the same Idempotency-Key never returns it again: 409 with details.reason = shown_once.`,
    security: [{ session: [] }],
    parameters: [...gateParams, idempotencyHeader],
    responses: { 200: json(KioskPairing, 'Code'), ...errors(401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/gate/kiosks`,
    tags: ['gate'],
    summary: 'Kiosk devices with heartbeat state (admin, operator)',
    description: gateNote,
    security: [{ session: [] }],
    parameters: gateParams,
    responses: { 200: json(KioskDeviceList, 'Kiosks'), ...errors(401, 403, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/gate/kiosks/{kioskId}/revoke`,
    tags: ['gate'],
    summary: 'Revoke a kiosk; its token stops working at once',
    description: gateNote,
    security: [{ session: [] }],
    parameters: [...gateParams, idempotencyHeader],
    request: { params: KioskIdParam },
    responses: { 200: json(KioskDevice, 'Revoked'), ...errors(401, 403, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/kiosk/pair`,
    tags: ['kiosk'],
    summary: 'A kiosk claims a pairing code and receives its device token (shown once)',
    description: 'No session. Idempotency-Key is scoped to the school named in the code.',
    parameters: [{ ...idempotencyHeader, required: true }],
    request: { body: { content: { 'application/json': { schema: PairKioskRequest } } } },
    responses: { 200: json(PairKioskResponse, 'Paired'), ...errors(400, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/kiosk/heartbeat`,
    tags: ['kiosk'],
    summary: 'Every minute: queue size and app version',
    security: [{ kiosk: [] }],
    parameters: [{ ...idempotencyHeader, required: true }],
    request: { body: { content: { 'application/json': { schema: KioskHeartbeatRequest } } } },
    responses: { 200: json(KioskHeartbeatResponse, 'Server time'), ...errors(400, 401, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/cards/mine`,
    tags: ['gate'],
    summary: 'Cards the caller holds (card.holder: own card for students, children for parents)',
    description: gateNote,
    security: [{ session: [] }],
    parameters: gateParams,
    responses: { 200: json(MyCards, 'Cards'), ...errors(401, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/cards/devices`,
    tags: ['gate'],
    summary: 'Bind this phone to a card (the previous phone stops working) and get 7 days of keys',
    description: gateNote,
    security: [{ session: [] }],
    parameters: [...gateParams, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: BindCardDeviceRequest } } } },
    responses: { 200: json(CardDeviceKeys, 'Device keys'), ...errors(400, 401, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/cards/devices/{deviceId}/keys`,
    tags: ['gate'],
    summary: 'Fresh day keys while this phone is still the bound device',
    description: gateNote,
    security: [{ session: [] }],
    parameters: gateParams,
    request: { params: DeviceIdParam },
    responses: { 200: json(CardDeviceKeys, 'Device keys'), ...errors(401, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/kiosk/day`,
    tags: ['kiosk'],
    summary: 'Morning download for offline work: day keys (today, tomorrow), late time, bound cards',
    description: 'With gate.pickup also the approved penjemput per card, with 5-minute photo links the kiosk downloads at once (GRB-10); pickup is null otherwise.',
    security: [{ kiosk: [] }],
    responses: { 200: json(KioskDay, 'Day'), ...errors(401, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/kiosk/scans`,
    tags: ['kiosk'],
    summary: 'Queued scans, exactly once per clientEventId (a resent batch gets the stored answers)',
    description:
      'Results per scan: accepted (first arrival of the day, on_time or late; marks attendance with source gate), duplicate, or rejected with a reason (malformed, expired, bad_signature, unknown_card, wrong_device, not_enrolled).',
    security: [{ kiosk: [] }],
    parameters: [{ ...idempotencyHeader, required: true }],
    request: { body: { content: { 'application/json': { schema: KioskScanBatch } } } },
    responses: { 200: json(KioskScanResults, 'Results'), ...errors(400, 401, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/kiosk/checkouts`,
    tags: ['kiosk'],
    summary: 'Queued check-outs with a listed penjemput (GRB-10), exactly once per clientEventId',
    description:
      'Requires gate.pickup (404 CAPABILITY_DISABLED otherwise). Results per check-out: released (emits gate.checked_out; parents get student_picked_up), duplicate (the student was already released that day), or rejected with a card reason or not_authorized (the penjemput was never approved for this student). A penjemput deactivated after the morning sync still counts.',
    security: [{ kiosk: [] }],
    parameters: [{ ...idempotencyHeader, required: true }],
    request: { body: { content: { 'application/json': { schema: KioskCheckoutBatch } } } },
    responses: { 200: json(KioskCheckoutResults, 'Results'), ...errors(400, 401, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/kiosk/pickup-photos`,
    tags: ['kiosk'],
    summary: "A presigned PUT for an unlisted penjemput's photo (JPEG, up to 2 MB)",
    description: 'Requires gate.pickup (404 CAPABILITY_DISABLED otherwise).',
    security: [{ kiosk: [] }],
    parameters: [{ ...idempotencyHeader, required: true }],
    request: { body: { content: { 'application/json': { schema: CreateKioskPickupPhotoRequest } } } },
    responses: { 200: json(CreatePickupPhotoResponse, 'Upload'), ...errors(400, 401, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/kiosk/unlisted-pickups`,
    tags: ['kiosk'],
    summary: 'Hold a student for an unlisted penjemput (name + photo required); online only',
    description: 'Requires gate.pickup. Exactly once per clientEventId. Emits gate.unlisted_pickup (parents get unlisted_pickup with an action link). 400 for an unreadable card or a photo not uploaded; 409 already_released when the student left today.',
    security: [{ kiosk: [] }],
    parameters: [{ ...idempotencyHeader, required: true }],
    request: { body: { content: { 'application/json': { schema: KioskUnlistedPickupRequest } } } },
    responses: { 200: json(KioskUnlistedPickup, 'Held'), ...errors(400, 401, 404, 409) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/kiosk/unlisted-pickups/{pickupEventId}`,
    tags: ['kiosk'],
    summary: 'The held request as the kiosk polls it: held, released (allowed), denied or expired',
    description: 'Requires gate.pickup.',
    security: [{ kiosk: [] }],
    request: { params: PickupEventIdParam },
    responses: { 200: json(KioskUnlistedPickup, 'Request'), ...errors(401, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/gate/arrivals`,
    tags: ['gate'],
    summary: 'Piket enters an arrival without a card scan (reason required, today only)',
    description: `${gateNote} 409 already_arrived when the student is already in.`,
    security: [{ session: [] }],
    parameters: [...gateParams, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: ManualArrivalRequest } } } },
    responses: { 200: json(Arrival, 'Recorded'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/gate/today`,
    tags: ['gate'],
    summary: 'Late arrivals and students not in yet (piket, admin, operator, wakasek, kepsek)',
    description: gateNote,
    security: [{ session: [] }],
    parameters: gateParams,
    responses: { 200: json(GateToday, 'Today'), ...errors(401, 403, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/gate/board`,
    tags: ['gate'],
    summary: 'Live arrival board: per rombel on time, late, not in yet (piket, admin, operator, wakasek, kepsek)',
    description: `${gateNote} Counts only, no names, built to be polled every 5 seconds; names are on GET /gate/today.`,
    security: [{ session: [] }],
    parameters: gateParams,
    responses: { 200: json(ArrivalBoard, 'Board'), ...errors(401, 403, 404) },
  });
  const visitorNote = 'Requires gate.visitors (404 CAPABILITY_DISABLED otherwise).';
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/kiosk/visitor-hosts`,
    tags: ['kiosk'],
    summary: 'Staff a guest can pick as the person they came for (name only)',
    description: visitorNote,
    security: [{ kiosk: [] }],
    responses: { 200: json(VisitorHostList, 'Hosts'), ...errors(401, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/kiosk/visitor-photos`,
    tags: ['kiosk'],
    summary: "A presigned PUT for the guest's photo (JPEG, up to 2 MB); send photoId with POST /kiosk/visitors",
    description: visitorNote,
    security: [{ kiosk: [] }],
    parameters: [{ ...idempotencyHeader, required: true }],
    request: { body: { content: { 'application/json': { schema: CreateVisitorPhotoRequest } } } },
    responses: { 200: json(CreateVisitorPhotoResponse, 'Upload'), ...errors(400, 401, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/kiosk/visitors`,
    tags: ['kiosk'],
    summary: 'A guest signs in at the kiosk (buku tamu); the person they came for is told',
    description: `${visitorNote} Exactly once per clientEventId: a resend returns the stored visit. Emits gate.visitor_arrived when a host is named.`,
    security: [{ kiosk: [] }],
    parameters: [{ ...idempotencyHeader, required: true }],
    request: { body: { content: { 'application/json': { schema: CreateVisitorRequest } } } },
    responses: { 200: json(Visitor, 'Visit'), ...errors(400, 401, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/visitors`,
    tags: ['gate'],
    summary: "The day's guests, newest first (piket, admin, operator, wakasek, kepsek)",
    description: visitorNote,
    security: [{ session: [] }],
    parameters: gateParams,
    request: { query: VisitorsQuery },
    responses: { 200: json(VisitorList, 'Visitors'), ...errors(400, 401, 403, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/visitors/{visitorId}/photo`,
    tags: ['gate'],
    summary: "A 5-minute link to the guest's photo (piket, admin, operator, wakasek, kepsek)",
    description: `${visitorNote} 404 when there is no photo or it was removed 30 days after the guest left.`,
    security: [{ session: [] }],
    parameters: gateParams,
    request: { params: VisitorIdParam },
    responses: { 200: json(VisitorPhotoLink, 'Link'), ...errors(401, 403, 404) },
  });
  registry.registerPath({
    method: 'patch',
    path: `${API_BASE_PATH}/visitors/{visitorId}/leave`,
    tags: ['gate'],
    summary: 'Piket signs a guest out; signing out again changes nothing',
    description: visitorNote,
    security: [{ session: [] }],
    parameters: [...gateParams, idempotencyHeader],
    request: { params: VisitorIdParam },
    responses: { 200: json(Visitor, 'Visit'), ...errors(401, 403, 404) },
  });
  const pickupNote = 'Requires gate.pickup (404 CAPABILITY_DISABLED otherwise). Callers outside the student (not their parent, wali kelas, or admin) get 404.';
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/pickup-guardian-photos`,
    tags: ['gate'],
    summary: "A presigned PUT for a penjemput's photo (JPEG, up to 2 MB); send photoId with the registration",
    description: pickupNote,
    security: [{ session: [] }],
    parameters: [...gateParams, { ...idempotencyHeader, required: true }],
    request: { body: { content: { 'application/json': { schema: CreatePickupPhotoRequest } } } },
    responses: { 200: json(CreatePickupPhotoResponse, 'Upload'), ...errors(400, 401, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/students/{studentId}/pickup-guardians`,
    tags: ['gate'],
    summary: "The student's penjemput in every status (parent, wali kelas, admin, piket)",
    description: pickupNote,
    security: [{ session: [] }],
    parameters: gateParams,
    request: { params: StudentIdParam },
    responses: { 200: json(PickupGuardianList, 'Penjemput'), ...errors(401, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/students/{studentId}/pickup-guardians`,
    tags: ['gate'],
    summary: 'Register a penjemput resmi (GRB-09): pending from a parent, approved from the wali kelas or admin',
    description: `${pickupNote} At most 6 pending or approved per student (409 too_many). The number is encrypted and masked in responses.`,
    security: [{ session: [] }],
    parameters: [...gateParams, { ...idempotencyHeader, required: true }],
    request: { params: StudentIdParam, body: { content: { 'application/json': { schema: CreatePickupGuardianRequest } } } },
    responses: { 201: json(PickupGuardian, 'Registered'), ...errors(400, 401, 404, 409) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/pickup-guardians`,
    tags: ['gate'],
    summary: 'Penjemput by status, oldest first: the admin sees every student, others their own rombel as wali kelas',
    description: pickupNote,
    security: [{ session: [] }],
    parameters: gateParams,
    request: { query: PickupGuardiansQuery },
    responses: { 200: json(PickupGuardianList, 'Queue'), ...errors(400, 401, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/pickup-guardians/{pickupGuardianId}/{action}`,
    tags: ['gate'],
    summary: 'approve or reject a pending penjemput (wali kelas, admin); deactivate a pending or approved one (also the parent)',
    description: `${pickupNote} Repeating an action changes nothing; any other status change is 409. Audited. The photo is removed 30 days after reject or deactivate.`,
    security: [{ session: [] }],
    parameters: [...gateParams, idempotencyHeader],
    request: { params: PickupGuardianActionParam },
    responses: { 200: json(PickupGuardian, 'Penjemput'), ...errors(401, 404, 409) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/pickup-guardians/{pickupGuardianId}/photo`,
    tags: ['gate'],
    summary: "A 5-minute link to the penjemput's photo (the student's wali kelas, piket, admin; audited)",
    description: pickupNote,
    security: [{ session: [] }],
    parameters: gateParams,
    request: { params: PickupGuardianIdParam },
    responses: { 200: json(PickupPhotoLink, 'Link'), ...errors(401, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/pickups`,
    tags: ['gate'],
    summary: "The day's check-outs, held first (gate viewers: all; a wali kelas: own rombel)",
    description: pickupNote,
    security: [{ session: [] }],
    parameters: gateParams,
    request: { query: PickupEventsQuery },
    responses: { 200: json(PickupEventList, 'Check-outs'), ...errors(400, 401, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/pickups/{pickupEventId}/{action}`,
    tags: ['gate'],
    summary: 'allow or deny a held unlisted penjemput (the student\'s wali kelas, admin)',
    description: `${pickupNote} allow releases the student and emits gate.checked_out. The same decision again changes nothing; 409 otherwise (decided, expired, already released). Audited.`,
    security: [{ session: [] }],
    parameters: [...gateParams, idempotencyHeader],
    request: { params: PickupEventActionParam },
    responses: { 200: json(PickupEvent, 'Check-out'), ...errors(401, 404, 409) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/pickups/{pickupEventId}/photo`,
    tags: ['gate'],
    summary: "A 5-minute link to an unlisted penjemput's photo (wali kelas, piket, admin; audited)",
    description: `${pickupNote} Removed 30 days after the request.`,
    security: [{ session: [] }],
    parameters: gateParams,
    request: { params: PickupEventIdParam },
    responses: { 200: json(PickupPhotoLink, 'Link'), ...errors(401, 404) },
  });
  const uksNote = 'petugas_uks only, behind student.uks (404 CAPABILITY_DISABLED otherwise). Notes are encrypted at rest.';
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/uks/students`,
    tags: ['student-affairs'],
    summary: 'Find an active student by name to record a UKS visit',
    description: uksNote,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: UksStudentQuery },
    responses: { 200: json(UksStudentList, 'Students'), ...errors(400, 401, 403, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/uks/visits`,
    tags: ['student-affairs'],
    summary: 'Record a UKS visit: complaint, action and outcome',
    description: `${uksNote} Outcome dipulangkan emits uks.sent_home: the rest of the day is marked S and the parents are told.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: CreateUksVisitRequest } } } },
    responses: { 200: json(UksVisit, 'Recorded'), ...errors(400, 401, 403, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/uks/visits`,
    tags: ['student-affairs'],
    summary: "The day's UKS visits, newest first",
    description: uksNote,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: UksVisitsQuery },
    responses: { 200: json(UksVisitList, 'Visits'), ...errors(400, 401, 403, 404) },
  });
  const pointNote = 'Behind student.points (404 CAPABILITY_DISABLED otherwise). Pelanggaran are negative points, prestasi positive; rules are switched off, never deleted.';
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/point-rules`,
    tags: ['student-affairs'],
    summary: 'Point rules (KSW-01): active ones, all=true adds switched-off ones for admin and wakasek',
    description: `${pointNote} Read: admin, kepsek, wakasek, wali kelas, guru.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: PointRulesQuery },
    responses: { 200: json(PointRuleList, 'Rules'), ...errors(400, 401, 403, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/point-rules`,
    tags: ['student-affairs'],
    summary: 'Create a point rule (admin, wakasek)',
    description: `${pointNote} 409 when the name is taken.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: CreatePointRuleRequest } } } },
    responses: { 201: json(PointRule, 'Created'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'put',
    path: `${API_BASE_PATH}/point-rules/{ruleId}`,
    tags: ['student-affairs'],
    summary: 'Edit or switch off a point rule (admin, wakasek)',
    description: `${pointNote} The kind cannot change; new points keep its sign.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: PointRuleIdParam, body: { content: { 'application/json': { schema: UpdatePointRuleRequest } } } },
    responses: { 200: json(PointRule, 'Updated'), ...errors(400, 401, 403, 404, 409) },
  });
  const entryNote = `${pointNote} Entries are insert-only: a mistake is undone by a reversing entry. The note is encrypted and never audited.`;
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/point-entries/students`,
    tags: ['student-affairs'],
    summary: 'Find an active student by name to record a point entry (admin, wakasek, wali kelas, guru)',
    description: `${entryNote} At most 20, by name; the student registry itself is closed to teachers.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: PointStudentQuery },
    responses: { 200: json(PointStudentList, 'Students'), ...errors(400, 401, 403, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/point-entries/evidence`,
    tags: ['student-affairs'],
    summary: 'Presigned PUT for the evidence of a point entry (admin, wakasek, wali kelas, guru)',
    description: `${entryNote} Photo or PDF up to 5 MB, stored under schools/{id}/ksw/{uuid}.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: CreatePointEvidenceRequest } } } },
    responses: { 201: json(CreatePointEvidenceResponse, 'Upload target'), ...errors(400, 401, 403, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/point-entries`,
    tags: ['student-affairs'],
    summary: 'Record a pelanggaran or prestasi (admin, wakasek, wali kelas, guru)',
    description: `${entryNote} The rule must be active (409 rule_inactive); the date is today or up to 30 days back; the student must be active.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: CreatePointEntryRequest } } } },
    responses: { 201: json(PointEntry, 'Recorded'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/point-entries/{entryId}/reverse`,
    tags: ['student-affairs'],
    summary: 'Reverse a point entry with an opposite entry (admin, wakasek)',
    description: `${entryNote} 409 already_reversed or is_reversal.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: PointEntryIdParam, body: { content: { 'application/json': { schema: ReversePointEntryRequest } } } },
    responses: { 201: json(PointEntry, 'Reversing entry'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/point-entries/{entryId}/evidence`,
    tags: ['student-affairs'],
    summary: 'A 5-minute link to the evidence (admin, kepsek, wakasek, the wali kelas of the class)',
    description: entryNote,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { params: PointEntryIdParam },
    responses: { 200: json(PointEvidenceLink, 'Link'), ...errors(400, 401, 403, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/students/{enrollmentId}/points`,
    tags: ['student-affairs'],
    summary: 'Net points and entries of a student (admin, kepsek, wakasek, the wali kelas of the class)',
    description: `${entryNote} 404 for a wali kelas of another class.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { params: PointStudentParam },
    responses: { 200: json(StudentPoints, 'Totals and entries'), ...errors(400, 401, 403, 404) },
  });
  const tierNote = `${pointNote} Tiers sit on the net pelanggaran points of a student's year; crossing one makes a follow-up task (once per student per tier) and, when the tier asks for it, a generic WhatsApp to the parents. Tiers are switched off, never deleted.`;
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/point-thresholds`,
    tags: ['student-affairs'],
    summary: 'Point thresholds (KSW-03): active ones, all=true adds switched-off ones for admin and wakasek',
    description: `${tierNote} Read: admin, kepsek, wakasek, wali kelas, guru BK.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: PointThresholdsQuery },
    responses: { 200: json(PointThresholdList, 'Tiers'), ...errors(400, 401, 403, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/point-thresholds`,
    tags: ['student-affairs'],
    summary: 'Create a point threshold (admin, wakasek)',
    description: `${tierNote} 409 when a tier with those points exists.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: CreatePointThresholdRequest } } } },
    responses: { 201: json(PointThreshold, 'Created'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'put',
    path: `${API_BASE_PATH}/point-thresholds/{thresholdId}`,
    tags: ['student-affairs'],
    summary: 'Edit or switch off a point threshold (admin, wakasek)',
    description: `${tierNote} A change applies to entries recorded afterwards; existing tasks keep their copy.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: PointThresholdIdParam, body: { content: { 'application/json': { schema: UpdatePointThresholdRequest } } } },
    responses: { 200: json(PointThreshold, 'Updated'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/followup-tasks`,
    tags: ['student-affairs'],
    summary: 'Follow-up tasks (KSW-03): admin, kepsek, wakasek and guru BK see all; a wali kelas the tasks of their class',
    description: `${tierNote} The completion note is encrypted.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: FollowupTasksQuery },
    responses: { 200: json(FollowupTaskList, 'Tasks'), ...errors(400, 401, 403, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/followup-tasks/{taskId}/complete`,
    tags: ['student-affairs'],
    summary: 'Close a follow-up task (admin, wakasek, guru BK, the wali kelas of the class)',
    description: `${tierNote} 409 already_done.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: FollowupTaskIdParam, body: { content: { 'application/json': { schema: CompleteFollowupRequest } } } },
    responses: { 200: json(FollowupTask, 'Closed'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/early-warnings`,
    tags: ['student-affairs'],
    summary: 'Early warnings (KSW-04): admin, kepsek, wakasek and guru BK see all; a wali kelas the warnings of their class',
    description:
      'Behind student.early_warning (404 CAPABILITY_DISABLED otherwise). Raised by the job ksw.early-warning after 18.00 on the school clock: consecutive alpa, repeated late, bolos jam (when attendance is per jam pelajaran) and PKL absence (when PKL is on). The same kind for a student is not repeated within 7 days. Newest first over the last `days` days (default 14).',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: EarlyWarningsQuery },
    responses: { 200: json(EarlyWarningList, 'Warnings'), ...errors(400, 401, 403, 404) },
  });
  const bkNote =
    'Behind student.counseling (404 CAPABILITY_DISABLED otherwise). BK notes are the most private data of the school: only guru BK and admin read them, only guru BK write, and the database enforces it (RLS). The note is encrypted and never appears in the audit log; reads are audited.';
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/counseling-notes`,
    tags: ['student-affairs'],
    summary: 'Write a BK note (guru BK)',
    description: `${bkNote} Date defaults to today, never in the future. followUp none (default) or planned, with an optional followUpOn.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: CreateCounselingNoteRequest } } } },
    responses: { 201: json(CounselingNote, 'Recorded'), ...errors(400, 401, 403, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/counseling-notes/students`,
    tags: ['student-affairs'],
    summary: 'Find an active student by name to write a BK note (guru BK)',
    description: `${bkNote} At most 20, by name; the guru BK does not read the student registry. Nothing about BK is returned.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: PointStudentQuery },
    responses: { 200: json(PointStudentList, 'Students'), ...errors(400, 401, 403, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/counseling-notes`,
    tags: ['student-affairs'],
    summary: 'BK notes, optionally of one student or one follow-up status (guru BK, admin)',
    description: `${bkNote} Newest first, at most 200. 403 for every other role, the wali kelas included.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: CounselingNotesQuery },
    responses: { 200: json(CounselingNoteList, 'Notes'), ...errors(400, 401, 403, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/counseling-notes/{noteId}/complete`,
    tags: ['student-affairs'],
    summary: 'Mark a planned follow-up as done (guru BK)',
    description: `${bkNote} 409 not_planned when the follow-up is not planned.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: CounselingNoteIdParam },
    responses: { 200: json(CounselingNote, 'Done'), ...errors(400, 401, 403, 404, 409) },
  });
  const teacherNote =
    'Behind teacher.attendance (404 CAPABILITY_DISABLED otherwise). Staff who teach (guru, wali kelas, wakasek, piket, guru BK, guru tahfidz) check themselves in; other roles get 403.';
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/teacher-attendance/today`,
    tags: ['teacher'],
    summary: "The caller's own attendance today, and the school start it is compared with (GRU-01)",
    description: teacherNote,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    responses: { 200: json(TeacherToday, 'Today'), ...errors(401, 403, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/teacher-attendance/check-in`,
    tags: ['teacher'],
    summary: 'Check in for the school day (GRU-01)',
    description: `${teacherNote} 201 on the first check-in of the day, 200 with the same record when sent again. 409 not_school_day on a holiday. late is decided once, against the school start of that weekday.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    responses: { 200: json(TeacherAttendance, 'Already checked in'), 201: json(TeacherAttendance, 'Checked in'), ...errors(401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/teacher-attendance/check-out`,
    tags: ['teacher'],
    summary: 'Check out at the end of the day (GRU-01)',
    description: `${teacherNote} 409 not_checked_in without a check-in today; the latest check-out wins.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    responses: { 200: json(TeacherAttendance, 'Checked out'), ...errors(401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/teacher-attendance/report`,
    tags: ['teacher'],
    summary: "Monthly teacher attendance for the kepsek: days present, late, on izin and without a record (GRU-04)",
    description: `${teacherNote} Read by kepsek, wakasek and admin. School days follow the calendar (holidays out, make-up days in) up to today. A day counts as present with a check-in (which wins over an izin), as sakit/izin/dinas with an approved izin, otherwise as noRecord: the school asks, the system does not call it alpa. teacherId adds that teacher's day by day with the times.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: TeacherReportQuery },
    responses: { 200: json(TeacherReport, 'Report'), ...errors(400, 401, 403, 404) },
  });
  const leaveNote = `${teacherNote} A teacher's izin is always pending; the wakasek, kepsek or admin decides, never on their own izin (403). The reason is encrypted and never enters the audit log.`;
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/teacher-leaves`,
    tags: ['teacher'],
    summary: "Teachers' izin: everyone's for the deciders (or their own with mine=true), the caller's own for a teacher (GRU-02)",
    description: leaveNote,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: TeacherLeavesQuery },
    responses: { 200: json(TeacherLeaveList, 'Izin'), ...errors(400, 401, 403, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/teacher-leaves`,
    tags: ['teacher'],
    summary: 'Ask for izin (GRU-02)',
    description: `${leaveNote} Dates follow a student's izin (30 days, 7 days back). 409 overlap with another pending or approved izin of the same teacher.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: CreateTeacherLeaveRequest } } } },
    responses: { 201: json(TeacherLeave, 'Pending izin'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/teacher-leaves/{leaveId}/decide`,
    tags: ['teacher'],
    summary: "Approve or reject a teacher's izin (GRU-02)",
    description: `${leaveNote} 409 already_decided when it was decided before. An approved izin is what makes the teacher's sessions need a substitute.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: TeacherLeaveIdParam, body: { content: { 'application/json': { schema: DecideTeacherLeaveRequest } } } },
    responses: { 200: json(TeacherLeave, 'Decided'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/teacher-leaves/{leaveId}/cancel`,
    tags: ['teacher'],
    summary: 'Withdraw your own izin while pending, or approved and not over (GRU-02)',
    description: `${leaveNote} 404 for another teacher's izin; 409 not_cancellable otherwise.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: TeacherLeaveIdParam },
    responses: { 200: json(TeacherLeave, 'Cancelled'), ...errors(400, 401, 403, 404, 409) },
  });
  const substituteNote = `${teacherNote} Read by wakasek, piket, kepsek and admin; assigned by wakasek, piket and admin. Sessions are the ones the school generated for the day (lessons and daily sessions, not activities or PKL).`;
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/substitutions`,
    tags: ['teacher'],
    summary: "Sessions of a day whose teacher is on approved izin, with or without a substitute (GRU-03)",
    description: `${substituteNote} A session without a substitute stays on the list until one is assigned: it is computed from the approved izin each time.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: SubstitutionsQuery },
    responses: { 200: json(SubstitutionList, 'Substitutions'), ...errors(400, 401, 403, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/substitutions/candidates`,
    tags: ['teacher'],
    summary: 'Teachers free at the time of a session, best first (GRU-03)',
    description: `${substituteNote} Free means no lesson of their own or taken over at that period (or no daily session that date), not on approved izin, not the absent teacher. Order: already checked in, same subject, fewest substitutions this month, name. 409 not_needed when the session's teacher is not on izin.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: CandidatesQuery },
    responses: { 200: json(CandidateList, 'Candidates'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/substitutions`,
    tags: ['teacher'],
    summary: 'Give a session to a substitute (GRU-03)',
    description: `${substituteNote} The session moves to the substitute, who gets a push; changing the substitute later keeps the history. 409 reason: not_needed, session_closed, already_assigned, or why the person cannot (not_a_teacher, is_absent_teacher, on_leave, busy). All assignments of one date are serialized, so one person never gets two sessions at the same time.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: AssignSubstituteRequest } } } },
    responses: { 201: json(SubstitutionItem, 'Assigned'), ...errors(400, 401, 403, 404, 409) },
  });
  const billingNote = 'Tagihan siswa (TGH), behind student.billing. The bendahara and admin manage; kepsek and wakasek read. Money is whole rupiah; a bill is never deleted, only voided.';
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/student-billing/fee-types`,
    tags: ['student-billing'],
    summary: 'Fee types of the school (TGH-01)',
    description: `${billingNote} includeInactive=true also lists the switched-off ones.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: FeeTypesQuery },
    responses: { 200: json(FeeTypeList, 'Fee types'), ...errors(401, 403, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/student-billing/fee-types`,
    tags: ['student-billing'],
    summary: 'Create a fee type (TGH-01)',
    description: `${billingNote} 409 name_taken (ignoring case).`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: CreateFeeTypeRequest } } } },
    responses: { 201: json(FeeType, 'Created'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'patch',
    path: `${API_BASE_PATH}/student-billing/fee-types/{feeTypeId}`,
    tags: ['student-billing'],
    summary: 'Rename, reprice or switch off a fee type (TGH-01)',
    description: `${billingNote} A new amount applies to bills issued afterwards; switching off keeps it for the bills that cite it.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: FeeTypeIdParam, body: { content: { 'application/json': { schema: UpdateFeeTypeRequest } } } },
    responses: { 200: json(FeeType, 'Updated'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/student-billing/issue`,
    tags: ['student-billing'],
    summary: 'Issue bills to a rombel or a grade (TGH-01/02)',
    description: `${billingNote} One bill per active student for the fee type and period; students who already have it are skipped, so repeating the request bills nobody twice. A plan of 2-12 installments adding up to the amount replaces dueOn. 409 fee_type_inactive, no_students.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: IssueBillsRequest } } } },
    responses: { 201: json(IssueBillsResult, 'Issued'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/student-billing/bills`,
    tags: ['student-billing'],
    summary: 'Student bills with their installments (TGH)',
    description: `${billingNote} Soonest due first; overdue=true keeps open bills with an installment unpaid past its date. total counts all matches, items are capped by limit.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: BillsQuery },
    responses: { 200: json(StudentBillList, 'Bills'), ...errors(400, 401, 403, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/student-billing/bills/{billId}/void`,
    tags: ['student-billing'],
    summary: 'Void an unpaid bill (TGH)',
    description: `${billingNote} 409 already_void, has_payments (money paid is a refund, which this does not do).`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: BillIdParam, body: { content: { 'application/json': { schema: VoidBillRequest } } } },
    responses: { 200: json(StudentBill, 'Voided'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/student-billing/mine`,
    tags: ['student-billing'],
    summary: "The bills of the caller's own children, or of the student themself, with the charge to pay (TGH-03)",
    description: `${billingNote} For orang_tua and siswa only (403 for staff). Void bills are left out; each installment carries its latest payment attempt, if any (a pending one past its expiry reads as expired).`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    responses: { 200: json(MyBillsList, 'Bills'), ...errors(401, 403, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/student-billing/installments/{installmentId}/payments`,
    tags: ['student-billing'],
    summary: 'Ask for a VA or QRIS to pay one installment (TGH-03)',
    description: `${billingNote} Stored as requested and answered 202; the worker opens the charge at the gateway, so poll /student-billing/mine. An open attempt of the same method is reused. 404 for an installment that is not the caller's child's; 409 already_paid, bill_void, payments_unavailable.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: InstallmentIdParam, body: { content: { 'application/json': { schema: RequestStudentPaymentRequest } } } },
    responses: { 202: json(StudentPayment, 'Requested'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/student-billing/recap`,
    tags: ['student-billing'],
    summary: 'Payment recap for the bendahara: receipts of a month and what is still owed per rombel (TGH-04)',
    description: `${billingNote} received: payments the gateway confirmed in the month (school clock), by day and method; flagged counts the ones that arrived but counted for nothing (paid_twice, bill_void). bills: every non-void bill as of today, per rombel, with billed, paid, outstanding and overdue rupiah. feeTypeId narrows both. JSON only; there is no spreadsheet export yet.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: BillingRecapQuery },
    responses: { 200: json(BillingRecap, 'Recap'), ...errors(400, 401, 403, 404) },
  });
  const examNote = 'Ujian (UJN), behind exam.enabled. The wakasek and admin manage periods; kepsek and the wali kelas read. Who may sit is computed from live data (attendance and bills) each time, never stored.';
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/exam/periods`,
    tags: ['exam'],
    summary: 'Exam periods, newest first (UJN-01)',
    description: `${examNote} includeClosed=true also lists the closed ones.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: ExamPeriodsQuery },
    responses: { 200: json(ExamPeriodList, 'Periods'), ...errors(401, 403, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/exam/periods`,
    tags: ['exam'],
    summary: 'Create an exam period with its rule in the active academic year (UJN-01/02)',
    description: `${examNote} The rule: minAttendance (percent of the days with a record from attendanceFrom, default the academic year's first day, to the first exam day; sakit and izin count as present unless excusedCounts is false) and/or requirePaid (installments due on or before the first exam day, of feeTypeIds or of every fee type when empty). 409 name_taken, no_active_year.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: CreateExamPeriodRequest } } } },
    responses: { 201: json(ExamPeriod, 'Created'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'patch',
    path: `${API_BASE_PATH}/exam/periods/{periodId}`,
    tags: ['exam'],
    summary: 'Edit an exam period, or close or reopen it (UJN-01/02)',
    description: `${examNote} A changed rule applies at once to who may sit. closed=true closes the period (kept, never deleted).`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: ExamPeriodIdParam, body: { content: { 'application/json': { schema: UpdateExamPeriodRequest } } } },
    responses: { 200: json(ExamPeriod, 'Updated'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/exam/periods/{periodId}/eligibility`,
    tags: ['exam'],
    summary: 'Who may sit the exam, and why not (UJN-02)',
    description: `${examNote} By default only the students who may not sit, each with the reasons: attendance (the student's percent and the minimum) and/or bills (how many installments due by the first exam day are unpaid; never the amount). show=all lists every active student. A wali kelas sees only their own rombel (another rombel's classId is 404); wakasek, kepsek and admin see all, or one with classId. Computed from live data on each call, so it changes the moment a bill is paid or an edit changes the rule. A student with no attendance record is not held to the attendance rule.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { params: ExamPeriodIdParam, query: EligibilityQuery },
    responses: { 200: json(EligibilityList, 'Eligibility'), ...errors(400, 401, 403, 404) },
  });
  const roomNote = `${examNote} Rooms (UJN-03): wakasek and admin arrange; kepsek reads; a room's own pengawas reads that room's seat list.`;
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/exam/periods/{periodId}/rooms`,
    tags: ['exam'],
    summary: 'Rooms of an exam period with how many sit in each (UJN-03)',
    description: `${roomNote} unseated = active students of the academic year with no room yet.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { params: ExamPeriodIdParam },
    responses: { 200: json(ExamRoomList, 'Rooms'), ...errors(401, 403, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/exam/periods/{periodId}/rooms`,
    tags: ['exam'],
    summary: 'Add a room to an exam period (UJN-03)',
    description: `${roomNote} supervisorId must be an active staff member of the school. 409 name_taken, period_closed.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: ExamPeriodIdParam, body: { content: { 'application/json': { schema: CreateExamRoomRequest } } } },
    responses: { 201: json(ExamRoom, 'Created'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'patch',
    path: `${API_BASE_PATH}/exam/rooms/{roomId}`,
    tags: ['exam'],
    summary: 'Rename a room, change its capacity or pengawas (UJN-03)',
    description: `${roomNote} 409 name_taken, or room_full when the new capacity is below the students already seated.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: ExamRoomIdParam, body: { content: { 'application/json': { schema: UpdateExamRoomRequest } } } },
    responses: { 200: json(ExamRoom, 'Updated'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'delete',
    path: `${API_BASE_PATH}/exam/rooms/{roomId}`,
    tags: ['exam'],
    summary: 'Remove a room and its seating (UJN-03)',
    description: roomNote,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: ExamRoomIdParam },
    responses: { 204: { description: 'Removed' }, ...errors(401, 403, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/exam/rooms/{roomId}/students`,
    tags: ['exam'],
    summary: 'The seat list of a room (UJN-03)',
    description: `${roomNote} Wakasek, kepsek, admin, or the room's own pengawas; anyone else 403.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { params: ExamRoomIdParam },
    responses: { 200: json(RoomRoster, 'Roster'), ...errors(401, 403, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/exam/rooms/{roomId}/students`,
    tags: ['exam'],
    summary: 'Seat a whole rombel or named students in a room (UJN-03)',
    description: `${roomNote} Body: {classId} or {enrollmentIds}. Students already in another room of the period are moved; numbers are the lowest free ones in order of student name. 409 room_full (nothing changes) or period_closed; 400 for students who are not active in the period's academic year.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: ExamRoomIdParam, body: { content: { 'application/json': { schema: SeatStudentsRequest } } } },
    responses: { 200: json(SeatStudentsResult, 'Seated'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'delete',
    path: `${API_BASE_PATH}/exam/rooms/{roomId}/students/{enrollmentId}`,
    tags: ['exam'],
    summary: 'Take a student out of a room (UJN-03)',
    description: roomNote,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: ExamRoomSeatParam },
    responses: { 204: { description: 'Removed' }, ...errors(401, 403, 404) },
  });
  const arrivalNote = `${roomNote} Check-in is for wakasek, admin and the room's own pengawas, on an exam day of an open period, for a student seated in this very room and allowed to sit by the period's rule right now. Once per period: a second try answers 200 with the first arrival (duplicate: true) and records nothing. 409 reasons: period_closed, not_exam_day, wrong_room (room says where), not_seated, not_eligible (reasons lists attendance and/or bills), card_rejected (cardReason: malformed, expired, no_key, bad_signature, unknown_card, wrong_device).`;
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/exam/rooms/{roomId}/attendance`,
    tags: ['exam'],
    summary: 'Check a student in by hand (UJN-03)',
    description: arrivalNote,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: ExamRoomIdParam, body: { content: { 'application/json': { schema: ExamCheckInRequest } } } },
    responses: { 200: json(ExamCheckIn, 'Already checked in'), 201: json(ExamCheckIn, 'Checked in'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/exam/rooms/{roomId}/scan`,
    tags: ['exam'],
    summary: 'Check a student in by their card QR (UJN-03)',
    description: `${arrivalNote} The token is the same dynamic QR as the daily card (verified exactly as at the gate: signature, 30-second window, the card's bound phone). Mode ujian needs no second card.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: ExamRoomIdParam, body: { content: { 'application/json': { schema: ExamScanRequest } } } },
    responses: { 200: json(ExamCheckIn, 'Already checked in'), 201: json(ExamCheckIn, 'Checked in'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/exam/rooms/{roomId}/attendance`,
    tags: ['exam'],
    summary: 'Attendance list of a room: who has arrived (UJN-03)',
    description: `${roomNote} Counts seated/present/absent and per seat the arrival (time, qr or manual) and whether the student may sit now. Wakasek, kepsek, admin, or the room's pengawas.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { params: ExamRoomIdParam },
    responses: { 200: json(RoomAttendance, 'Attendance'), ...errors(401, 403, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/exam/mine`,
    tags: ['exam'],
    summary: 'Exam card status of my own children, or of myself (UJN-01)',
    description: `${examNote} For parents and students, each exam not closed and not over, per own student: eligible (by the school's rule, right now), the reasons when not (attendance: own percent and the minimum; bills: how many installments are open, never the amount), the room and seat once arranged, and whether the student has already arrived. The QR on the exam card is the same dynamic QR as the daily card (GET /cards/mine, card device keys): the PWA shows it while an exam is open and eligible is true.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    responses: { 200: json(MyExams, 'My exams'), ...errors(401, 403, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/student-billing/classes`,
    tags: ['student-billing'],
    summary: 'Rombel a bill can be issued to, with active students (TGH-01)',
    description: `${billingNote} The registry's /classes is not readable by the bendahara, so billing lists the rombel of the active academic year itself (bendahara, admin, kepsek, wakasek).`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    responses: { 200: json(BillingClassList, 'Rombel'), ...errors(401, 403, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/exam/my-rooms`,
    tags: ['exam'],
    summary: 'The rooms I am the pengawas of, for exams not closed and not over (UJN-03)',
    description: `${roomNote} Any staff member: this is how a guru who is a pengawas finds their room, since listing a period's rooms is for those who read exams.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    responses: { 200: json(MyRooms, 'My rooms'), ...errors(401, 403, 404) },
  });
  const activityNote = 'Kegiatan (KEG-01) of the active academic year. Managers (admin, wakasek) create and edit; admin, operator, wakasek and kepsek see all; a coach (pembina) sees and manages the members of their own activities (404 for others).';
  const activityBody = (schema: z.ZodType) => ({ body: { content: { 'application/json': { schema } } } });
  const activityPaths: { method: 'get' | 'post' | 'patch' | 'put'; path: string; summary: string; request?: object; ok: z.ZodType; label: string; write?: boolean }[] = [
    { method: 'get', path: '/activities', summary: 'Activities the user may see', ok: ActivityList, label: 'Activities' },
    { method: 'post', path: '/activities', summary: 'Create an activity with its coaches (admin, wakasek)', request: activityBody(CreateActivityRequest), ok: Activity, label: 'Created', write: true },
    { method: 'get', path: '/activities/students', summary: 'Find active students to add as members', request: { query: ActivityStudentQuery }, ok: ActivityMemberList, label: 'Students' },
    { method: 'get', path: '/activities/{activityId}', summary: 'One activity', request: { params: ActivityIdParam }, ok: Activity, label: 'Activity' },
    { method: 'patch', path: '/activities/{activityId}', summary: 'Edit an activity, its coaches or deactivate it (admin, wakasek)', request: { params: ActivityIdParam, ...activityBody(UpdateActivityRequest) }, ok: Activity, label: 'Updated', write: true },
    { method: 'get', path: '/activities/{activityId}/members', summary: 'Members of an activity', request: { params: ActivityIdParam }, ok: ActivityMemberList, label: 'Members' },
    { method: 'put', path: '/activities/{activityId}/members', summary: 'Replace the members (managers or the coaches)', request: { params: ActivityIdParam, ...activityBody(SetActivityMembersRequest) }, ok: ActivityMemberList, label: 'Members', write: true },
    { method: 'post', path: '/activities/{activityId}/sessions', summary: 'Open (or get) the activity session of a date, default today; fill it with POST /sessions/{id}/submit', request: { params: ActivityIdParam, ...activityBody(OpenActivitySessionRequest) }, ok: SessionDetail, label: 'Session' },
    { method: 'get', path: '/activities/{activityId}/recap', summary: 'Rekap kegiatan per member (separate from the rombel rekap)', request: { params: ActivityIdParam, query: ActivityRecapQuery }, ok: ActivityRecap, label: 'Recap' },
  ];
  for (const p of activityPaths) {
    registry.registerPath({
      method: p.method,
      path: `${API_BASE_PATH}${p.path}`,
      tags: ['activity'],
      summary: p.summary,
      description: activityNote,
      security: [{ session: [] }],
      parameters: p.write ? [{ ...schoolHeader, required: true }, idempotencyHeader] : [{ ...schoolHeader, required: true }],
      ...(p.request ? { request: p.request } : {}),
      responses: { 200: json(p.ok, p.label), ...errors(...(p.write ? [400, 401, 403, 404, 409] : [400, 401, 403, 404])) },
    });
  }
  const habitNote = 'Jurnal 7 KAIH (KEG-02): requires habits.kaih parent or student (404 CAPABILITY_DISABLED when off). Readers: the student, their parents, their wali kelas, admin/operator/wakasek/kepsek; others 404.';
  for (const p of [
    { method: 'get' as const, path: '/habits/{studentId}', summary: 'The journal of a student, one entry per day (default the last 7, at most 31), newest first', request: { params: StudentIdParam, query: HabitRangeQuery }, ok: HabitJournal, label: 'Journal' },
    {
      method: 'put' as const,
      path: '/habits/{studentId}/{date}',
      summary: 'Tick habits of a day: the parent in mode parent, the student in mode student (409 not_filler otherwise)',
      request: { params: HabitParams, body: { content: { 'application/json': { schema: PutHabitsRequest } } } },
      ok: HabitDay,
      label: 'Day',
      write: true,
    },
    { method: 'get' as const, path: '/classes/{classId}/habits', summary: 'Weekly summary per student of a rombel (its wali kelas and the school leaders)', request: { params: ClassHabitsParams, query: ClassHabitsQuery }, ok: ClassHabitWeek, label: 'Week' },
  ]) {
    registry.registerPath({
      method: p.method,
      path: `${API_BASE_PATH}${p.path}`,
      tags: ['activity'],
      summary: p.summary,
      description: 'write' in p ? `${habitNote} Today and the 2 days before only; older dates are locked (409 locked; job keg.lock-habits 00.30). Habits not sent stay as they are.` : habitNote,
      security: [{ session: [] }],
      parameters: 'write' in p ? [{ ...schoolHeader, required: true }, idempotencyHeader] : [{ ...schoolHeader, required: true }],
      request: p.request,
      responses: { 200: json(p.ok, p.label), ...errors(...('write' in p ? [400, 401, 404, 409] : [400, 401, 404])) },
    });
  }
  const hafalanNote = 'Setoran hafalan (KEG-03): requires religious.memorization (404 CAPABILITY_DISABLED when off). Writers: guru_tahfidz and admin (403 for others).';
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/memorization-logs`,
    tags: ['activity'],
    summary: 'Record a setoran hafalan (surah, ayat range, optional juz, nilai 0-100, catatan); the caller is the penyimak',
    description: `${hafalanNote} Date defaults to today (school timezone), never in the future; the ayat range is checked against the surah. 409 not_active for a student without an active enrollment.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: CreateMemorizationLogRequest } } } },
    responses: { 201: json(MemorizationLog, 'Recorded'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/memorization-logs`,
    tags: ['activity'],
    summary: 'Hafalan history of a student, newest first (at most 200)',
    description: `${hafalanNote} Readers: the student, their parents, their wali kelas, admin/operator/wakasek/kepsek and the writers; others 404.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: MemorizationLogQuery },
    responses: { 200: json(MemorizationLogList, 'History'), ...errors(400, 401, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/memorization-logs/students`,
    tags: ['activity'],
    summary: 'Active students by name (2+ letters, at most 20), for the writers',
    description: hafalanNote,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: MemorizationStudentQuery },
    responses: { 200: json(MemorizationStudentList, 'Students'), ...errors(400, 401, 403, 404) },
  });
  for (const p of PKL_PATHS) {
    const req = p.request;
    const headers = p.write ? [{ ...schoolHeader, required: true }, idempotencyHeader] : [{ ...schoolHeader, required: true }];
    registry.registerPath({
      method: p.method,
      path: `${API_BASE_PATH}${p.path}`,
      tags: ['pkl'],
      summary: p.summary,
      description: p.description ? `${PKL_NOTE} ${p.description}` : PKL_NOTE,
      security: [{ session: [] }],
      parameters: headers,
      ...(req
        ? {
            request: {
              ...(req.params ? { params: req.params } : {}),
              ...(req.query ? { query: req.query } : {}),
              ...(req.body ? { body: { content: { 'application/json': { schema: req.body } } } } : {}),
            },
          }
        : {}),
      responses: { ...(p.ok ? { [p.status ?? 200]: json(p.ok, p.label) } : { 204: { description: p.label } }), ...errors(...(p.write ? [400, 401, 403, 404, 409] : [400, 401, 403, 404])) },
    });
  }
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/pkl/assessments/export`,
    tags: ['pkl'],
    summary: 'The DUDI assessment results as Excel or a PDF for the archive (PKL-04)',
    description: `${PKL_NOTE} One row per placement the caller may see (managers and kepsek all, a guru pembimbing theirs), one column per aspect, the weighted score and the note; not for the pembimbing industri (403). Built on the spot: a school has hundreds of placements, not thousands.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: PklAssessmentExportQuery },
    responses: {
      200: {
        description: 'The file',
        content: {
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': { schema: { type: 'string', format: 'binary' } },
          'application/pdf': { schema: { type: 'string', format: 'binary' } },
        },
      },
      ...errors(400, 401, 403, 404),
    },
  });
  const tracerNote = 'Tracer study (PKL-05, capability pkl.tracer). Managers (admin, wakasek, humas_pkl) keep the alumni list and enter answers; kepsek reads; others 403. Status BMW = bekerja, melanjutkan, wirausaha.';
  const tracerPaths: { method: 'get' | 'post' | 'put'; path: string; summary: string; request?: object; ok: z.ZodType; label: string; write?: boolean; status?: number }[] = [
    { method: 'get', path: '/tracer/alumni', summary: 'Alumni with their answer, newest angkatan first', request: { query: TracerAlumniQuery }, ok: TracerAlumniList, label: 'Alumni' },
    { method: 'post', path: '/tracer/alumni', summary: 'Add one alumnus by hand', request: { body: { content: { 'application/json': { schema: CreateTracerAlumnusRequest } } } }, ok: TracerAlumnus, label: 'Alumnus', write: true, status: 201 },
    { method: 'post', path: '/tracer/alumni/from-class', summary: 'Copy the active students of a rombel into the alumni list (those already there are skipped)', request: { body: { content: { 'application/json': { schema: AlumniFromClassRequest } } } }, ok: AlumniFromClassResult, label: 'Result', write: true },
    { method: 'put', path: '/tracer/alumni/{alumnusId}/response', summary: 'Enter or replace the answer of an alumnus (source bkk)', request: { params: TracerAlumnusIdParam, body: { content: { 'application/json': { schema: SaveTracerResponseRequest } } } }, ok: TracerAlumnus, label: 'Alumnus', write: true },
    { method: 'post', path: '/tracer/invitations', summary: 'Send the WhatsApp link to alumni (listed, or a whole angkatan); only those with a number, and those who answered only with resend', request: { body: { content: { 'application/json': { schema: InviteTracerRequest } } } }, ok: InviteTracerResult, label: 'Counts', write: true, status: 202 },
    { method: 'get', path: '/tracer/classes', summary: 'Rombel of the active year to copy an angkatan from (managers only)', ok: TracerClassList, label: 'Classes' },
    { method: 'get', path: '/tracer/recap', summary: 'BMW recap per angkatan and jurusan', ok: TracerRecap, label: 'Recap' },
  ];
  for (const p of tracerPaths) {
    registry.registerPath({
      method: p.method,
      path: `${API_BASE_PATH}${p.path}`,
      tags: ['pkl'],
      summary: p.summary,
      description: tracerNote,
      security: [{ session: [] }],
      parameters: p.write ? [{ ...schoolHeader, required: true }, idempotencyHeader] : [{ ...schoolHeader, required: true }],
      request: p.request,
      responses: { [p.status ?? 200]: json(p.ok, p.label), ...errors(...(p.write ? [400, 401, 403, 404, 409] : [400, 401, 403, 404])) },
    });
  }
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/tracer/export.xlsx`,
    tags: ['pkl'],
    summary: 'The tracer study as Excel: BMW recap and every alumnus with the answer',
    description: tracerNote,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    responses: { 200: { description: 'The file', content: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': { schema: { type: 'string', format: 'binary' } } } }, ...errors(401, 403, 404) },
  });
  const liaisonNote = 'Buku penghubung (ORT-07, capability portal.liaison). Participants: guardians (orang_tua), the wali kelas and guru mapel of the student this year; others 404. The admin reads every thread, retracted messages included (audited), and cannot write. The sender may retract within 15 minutes.';
  const liaisonPaths: { method: 'get' | 'post' | 'put'; path: string; summary: string; request?: object; ok?: z.ZodType; label: string; write?: boolean }[] = [
    { method: 'get', path: '/liaison/threads', summary: 'Threads of the user (orang_tua: every child; staff: students they teach; admin: all)', ok: LiaisonThreadList, label: 'Threads' },
    { method: 'get', path: '/liaison/students', summary: 'Students the user teaches this year, to start a thread (2+ letters)', request: { query: LiaisonStudentQuery }, ok: LiaisonStudentList, label: 'Students' },
    { method: 'get', path: '/liaison/students/{studentId}', summary: 'The thread of a student', request: { params: LiaisonStudentParam }, ok: LiaisonThread, label: 'Thread' },
    { method: 'post', path: '/liaison/students/{studentId}/messages', summary: 'Write a message (participants)', request: { params: LiaisonStudentParam, body: { content: { 'application/json': { schema: PostLiaisonMessageRequest } } } }, ok: LiaisonThread, label: 'Thread', write: true },
    { method: 'post', path: '/liaison/students/{studentId}/read', summary: 'Mark the thread read up to now', request: { params: LiaisonStudentParam }, label: 'Read' },
    { method: 'get', path: '/liaison/settings', summary: 'Service hours (WhatsApp notifications outside them wait)', ok: LiaisonSettings, label: 'Settings' },
    { method: 'put', path: '/liaison/settings', summary: 'Set the service hours (admin)', request: { body: { content: { 'application/json': { schema: UpdateLiaisonSettingsRequest } } } }, ok: LiaisonSettings, label: 'Settings', write: true },
    { method: 'post', path: '/liaison/messages/{messageId}/retract', summary: 'Retract an own message within 15 minutes', request: { params: LiaisonMessageParam }, ok: LiaisonThread, label: 'Thread', write: true },
  ];
  for (const p of liaisonPaths) {
    registry.registerPath({
      method: p.method,
      path: `${API_BASE_PATH}${p.path}`,
      tags: ['portal'],
      summary: p.summary,
      description: liaisonNote,
      security: [{ session: [] }],
      parameters: p.write ? [{ ...schoolHeader, required: true }, idempotencyHeader] : [{ ...schoolHeader, required: true }],
      ...(p.request ? { request: p.request } : {}),
      responses: { ...(p.ok ? { 200: json(p.ok, p.label) } : { 204: { description: p.label } }), ...errors(...(p.write ? [400, 401, 403, 404, 409] : [400, 401, 403, 404])) },
    });
  }
  const tppkNote = 'Behind student.tppk (404 CAPABILITY_DISABLED otherwise). Reports and cases are readable only by TPPK members (RLS), never by the admin or kepsek through their role.';
  const tppkPublic = 'Public, no login. Rate limited per client in memory (429 RATE_LIMITED); the IP is never stored or logged.';
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/tppk/channel/{schoolId}`,
    tags: ['student-affairs'],
    summary: 'The school a report form is for (public, from the QR poster)',
    description: `${tppkPublic} 404 when the school is unknown or student.tppk is off (same answer).`,
    request: { params: TppkSchoolParam },
    responses: { 200: json(TppkChannel, 'Channel open'), ...errors(400, 404, 429) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/tppk/reports`,
    tags: ['student-affairs'],
    summary: 'File a report to the TPPK (public; anonymous allowed)',
    description: `${tppkPublic} The tracking code is returned once; only its keyed hash is kept. A named report from a signed-in user keeps the account; an anonymous one keeps nothing about the reporter. Only TPPK members are told (tppk.report_received).`,
    request: { body: { content: { 'application/json': { schema: CreateTppkReportRequest } } } },
    responses: { 201: json(TppkReportReceipt, 'Received'), ...errors(400, 404, 429) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/tppk/reports/track/{code}`,
    tags: ['student-affairs'],
    summary: 'Status of a report by its tracking code (public)',
    description: `${tppkPublic} Unknown and malformed codes get the same 404. The code is masked in request logs.`,
    request: { params: TppkCodeParam },
    responses: { 200: json(TppkTrackResponse, 'Status'), ...errors(404, 429) },
  });
  const tppkMembers = `${tppkNote} TPPK members only (403 for anyone else, admin and kepsek included). Every call writes an audit entry (ids and statuses, never the text).`;
  const tppkHeaders = [{ ...schoolHeader, required: true }];
  const tppkWrite = [{ ...schoolHeader, required: true }, idempotencyHeader];
  const tppkPaths: { method: 'get' | 'post'; path: string; summary: string; request?: object; ok: z.ZodType; label: string; write?: boolean }[] = [
    { method: 'get', path: '/tppk/reports', summary: 'Reports received, newest first', request: { query: TppkReportsQuery }, ok: TppkReportList, label: 'Reports' },
    { method: 'get', path: '/tppk/reports/{reportId}', summary: 'One report with the chronology and, when named, the reporter', request: { params: TppkReportIdParam }, ok: TppkReportDetail, label: 'Report' },
    { method: 'get', path: '/tppk/cases', summary: 'Cases, newest first', request: { query: TppkCasesQuery }, ok: TppkCaseList, label: 'Cases' },
    { method: 'post', path: '/tppk/cases', summary: 'Open a case (from a report: it becomes ditangani; one case per report)', request: { body: { content: { 'application/json': { schema: CreateTppkCaseRequest } } } }, ok: TppkCaseDetail, label: 'Case', write: true },
    { method: 'get', path: '/tppk/cases/{caseId}', summary: 'A case with its report and every event', request: { params: TppkCaseIdParam }, ok: TppkCaseDetail, label: 'Case' },
    { method: 'post', path: '/tppk/cases/{caseId}/events', summary: 'Add a note or a step to an open case', request: { params: TppkCaseIdParam, body: { content: { 'application/json': { schema: AddTppkCaseEventRequest } } } }, ok: TppkCaseDetail, label: 'Case', write: true },
    { method: 'post', path: '/tppk/cases/{caseId}/close', summary: 'Close a case (the report becomes selesai)', request: { params: TppkCaseIdParam, body: { content: { 'application/json': { schema: TppkCaseNoteRequest } } } }, ok: TppkCaseDetail, label: 'Case', write: true },
    { method: 'post', path: '/tppk/cases/{caseId}/reopen', summary: 'Reopen a closed case (the report is ditangani again)', request: { params: TppkCaseIdParam, body: { content: { 'application/json': { schema: TppkCaseNoteRequest } } } }, ok: TppkCaseDetail, label: 'Case', write: true },
  ];
  for (const p of tppkPaths) {
    registry.registerPath({
      method: p.method,
      path: `${API_BASE_PATH}${p.path}`,
      tags: ['student-affairs'],
      summary: p.summary,
      description: tppkMembers,
      security: [{ session: [] }],
      parameters: p.write ? tppkWrite : tppkHeaders,
      ...(p.request ? { request: p.request } : {}),
      responses: { 200: json(p.ok, p.label), ...errors(...(p.write ? [400, 401, 403, 404, 409] : [400, 401, 403, 404])) },
    });
  }
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/tppk/members`,
    tags: ['student-affairs'],
    summary: 'The TPPK team of the school (any staff member)',
    description: `${tppkNote} belowMinimum is true with no active member (minimum 1).`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    responses: { 200: json(TppkMemberList, 'Team'), ...errors(401, 403, 404) },
  });
  registry.registerPath({
    method: 'put',
    path: `${API_BASE_PATH}/tppk/members`,
    tags: ['student-affairs'],
    summary: 'Replace the TPPK team (admin)',
    description: `${tppkNote} Members must be active staff. Audited as tppk.members_changed and the whole team is told.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: SetTppkMembersRequest } } } },
    responses: { 200: json(TppkMemberList, 'Team'), ...errors(400, 401, 403, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/notifications/overview`,
    tags: ['notify'],
    summary: "WhatsApp delivery today and failures of the last 7 days (admin, operator; numbers masked)",
    security: [{ session: [] }],
    parameters: [schoolHeader],
    responses: { 200: json(NotificationOverview, 'Overview'), ...errors(401, 403) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/webhooks/whatsapp`,
    tags: ['notify'],
    summary: 'Provider registration check: echoes hub.challenge when hub.verify_token matches',
    responses: { 200: { description: 'The challenge, as text/plain' }, ...errors(401, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/webhooks/whatsapp`,
    tags: ['notify'],
    summary: 'Message status webhook (WhatsApp Cloud API format), signed with X-Hub-Signature-256',
    description: 'Stored once per message id + status and applied by the worker; ranks make the final status right in any order.',
    responses: { 200: { description: 'Stored' }, ...errors(401, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/students/{studentId}/contacts`,
    tags: ['academic'],
    summary: "WhatsApp numbers of a student and their guardians, masked (admin, operator, the student's wali kelas)",
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { params: StudentIdParam },
    responses: { 200: json(StudentContacts, 'Contacts'), ...errors(401, 404) },
  });
  registry.registerPath({
    method: 'put',
    path: `${API_BASE_PATH}/students/{studentId}/contacts`,
    tags: ['academic'],
    summary: "Set guardian numbers (messages, action links) and the student's PWA login number",
    description: 'A student number creates or moves their OTP login and an active siswa membership; null suspends it. 409 reason phone_taken when the number belongs to another account.',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: StudentIdParam, body: { content: { 'application/json': { schema: UpdateStudentContactsRequest } } } },
    responses: { 200: json(StudentContacts, 'Contacts'), ...errors(400, 401, 404, 409, 422) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/portal/attendance`,
    tags: ['portal'],
    summary: "PWA: the siswa's own attendance or the orang tua's children's, today and the last 30 days (up to 180 with `days`)",
    description: '`studentId` narrows to one child; an id that is not the caller\'s child gives an empty list, never another family\'s data.',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: PortalAttendanceQuery },
    responses: { 200: json(PortalAttendance, 'History'), ...errors(400, 401, 403) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/portal/notification-preferences`,
    tags: ['portal'],
    summary: "PWA: the orang tua's own WhatsApp message choices at this school (ORT-06)",
    description: 'No stored choice means the defaults: every message, outside the quiet hours. 403 for anyone but an orang tua.',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    responses: { 200: json(NotificationPreferences, 'Preferences'), ...errors(401, 403, 404) },
  });
  registry.registerPath({
    method: 'put',
    path: `${API_BASE_PATH}/portal/notification-preferences`,
    tags: ['portal'],
    summary: 'PWA: switch message types off and hold late messages (ORT-06)',
    description:
      'Replaces the choices. Only absent_marked, leave_approved, leave_rejected, student_sent_home, student_picked_up and liaison_message can be switched off; safety messages always arrive. noLateMessages holds anything created after 19.00 school time until 06.00.',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: UpdateNotificationPreferencesRequest } } } },
    responses: { 200: json(NotificationPreferences, 'Preferences'), ...errors(400, 401, 403, 404, 422) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/push/config`,
    tags: ['push'],
    summary: 'The public VAPID key a browser subscribes with (NTF-06); publicKey null = push is off on this server',
    security: [{ session: [] }],
    responses: { 200: json(PushConfig, 'Config'), ...errors(401) },
  });
  registry.registerPath({
    method: 'put',
    path: `${API_BASE_PATH}/push/subscriptions`,
    tags: ['push'],
    summary: 'Staff: this browser receives Web Push for the active school (NTF-06)',
    description: 'The same endpoint again refreshes its keys. At most 10 devices per member and school; the oldest are dropped. 404 when push is off, 403 for parents, siswa and industry supervisors.',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: PushSubscribeRequest } } } },
    responses: { 200: json(PushStatus, 'Devices'), ...errors(400, 401, 403, 404, 422) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/push/subscriptions/remove`,
    tags: ['push'],
    summary: 'Staff: this browser stops receiving Web Push for the active school',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: PushUnsubscribeRequest } } } },
    responses: { 200: json(PushStatus, 'Devices'), ...errors(400, 401, 403, 404, 422) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/reports/semesters`,
    tags: ['report'],
    summary: 'Semesters of the active year (period picker for rekap and exports)',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    responses: { 200: json(ReportSemesterList, 'Semesters'), ...errors(401, 403) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/reports/attendance/classes`,
    tags: ['report'],
    summary: 'Rekap S/I/A per rombel for a period (RKP-01); wali kelas see their own rombel',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: ReportPeriodQuery },
    responses: { 200: json(ClassRecapList, 'Rekap per rombel'), ...errors(400, 401, 403) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/reports/attendance/classes/{classId}`,
    tags: ['report'],
    summary: 'Rekap S/I/A per student of one rombel for a period (RKP-01, RKP-02)',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { params: RecapClassIdParam, query: ReportPeriodQuery },
    responses: { 200: json(ClassRecapDetail, 'Rekap per siswa'), ...errors(400, 401, 403, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/reports/session-compliance`,
    tags: ['report'],
    summary: 'Session filling compliance per teacher and day (RKP-04, wakasek and kepsek)',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: ReportPeriodQuery },
    responses: { 200: json(SessionCompliance, 'Compliance'), ...errors(400, 401, 403) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/exports`,
    tags: ['report'],
    summary: 'Queue a semester rekap file for the school report system (xlsx) or the signed archive (pdf)',
    description: 'Target from report.target (e-Rapor or RDM). stream limits a whole-year file to one jurusan. 409 release_flag_off for RDM until the Absah team enables rdm-export-beta for the madrasah.',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: CreateExportRequest } } } },
    responses: { 202: json(ExportJob, 'Queued'), ...errors(400, 401, 403, 404, 409, 422) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/exports/character-reports`,
    tags: ['report'],
    summary: 'Queue the semester character report (KEG-04) of one rombel: a PDF with one page per student',
    description:
      "Per student: attendance, points, the 7 KAIH habits (incl. ibadah) and activities of the semester. Wali kelas of the rombel or kepsek, wakasek and admin. The job is an ordinary export (target rapor_karakter, format pdf): poll GET /exports/{exportId}, download from /exports/{exportId}/download.",
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: CreateCharacterReportRequest } } } },
    responses: { 202: json(ExportJob, 'Queued'), ...errors(400, 401, 403, 404, 422) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/exports`,
    tags: ['report'],
    summary: "The caller's own exports, newest first",
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    responses: { 200: json(ExportJobList, 'Exports'), ...errors(401, 403) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/exports/{exportId}`,
    tags: ['report'],
    summary: 'One export (poll until done or failed)',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { params: ExportIdParam },
    responses: { 200: json(ExportJob, 'Export'), ...errors(401, 403, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/exports/{exportId}/download`,
    tags: ['report'],
    summary: 'A 5-minute presigned URL that saves the finished file',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { params: ExportIdParam },
    responses: { 200: json(ExportDownload, 'Download'), ...errors(401, 403, 404, 409) },
  });
  const workspaceNote = 'PLT-11, admin of the school only. The ZIP holds one CSV per table plus the school files; it is removed after 7 days.';
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/workspace/exports`,
    tags: ['workspace'],
    summary: 'Ask for the whole workspace as a ZIP (202, built by the worker)',
    description: `${workspaceNote} One waiting at a time (409 already_queued). The tppk schema is included only when the admin is a TPPK member.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: CreateWorkspaceExportRequest } } } },
    responses: { 202: json(WorkspaceExport, 'Queued'), ...errors(400, 401, 403, 409) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/workspace/exports`,
    tags: ['workspace'],
    summary: 'Workspace exports of this school, newest first',
    description: workspaceNote,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    responses: { 200: json(WorkspaceExportList, 'Exports'), ...errors(401, 403) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/workspace/exports/{exportId}`,
    tags: ['workspace'],
    summary: 'One workspace export (poll until done)',
    description: workspaceNote,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { params: WorkspaceExportIdParam },
    responses: { 200: json(WorkspaceExport, 'Export'), ...errors(401, 403, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/workspace/exports/{exportId}/download`,
    tags: ['workspace'],
    summary: 'A 5-minute presigned URL that saves the ZIP (audited)',
    description: workspaceNote,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { params: WorkspaceExportIdParam },
    responses: { 200: json(WorkspaceExportDownload, 'Download'), ...errors(401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/dashboard/principal`,
    tags: ['report'],
    summary: 'Dasbor kepala sekolah (RKP-05): attendance today and the last 14 school dates, session fill, students at risk, MBG',
    description:
      'For kepsek, wakasek and admin. atRisk is null unless student.early_warning is on, mbg null unless mbg.enabled is on. Numbers come from the same rows as the rekap, the compliance report, the early warnings and the MBG count.',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    responses: { 200: json(PrincipalDashboard, 'Dashboard'), ...errors(401, 403, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/dashboard/collections`,
    tags: ['report'],
    summary: 'Dasbor koleksi / yayasan (RKP-06): the caller\'s schools grouped by collection, each computed in its own tenant and then put together',
    description:
      'No X-School-Id. A collection lists only the schools where the caller is kepsek, wakasek or an admin with two-step login (the same rule as the principal dashboard); a collection with no such school is not listed. Schools without a collection do not appear.',
    security: [{ session: [] }],
    responses: { 200: json(CollectionDashboardList, 'Dashboards'), ...errors(401) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/mbg/daily`,
    tags: ['report'],
    summary: 'Jumlah hadir MBG per rombel: live before the cutoff, the stored (latest corrected) numbers after it',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: MbgDailyQuery },
    responses: { 200: json(MbgDaily, 'Counts'), ...errors(400, 401, 403, 404) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/mbg/forecast`,
    tags: ['report'],
    summary: 'Prakiraan MBG H-3 (RKP-09): stored at 13.00 three days before; default date is three days from today',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { query: MbgForecastQuery },
    responses: { 200: json(MbgForecast, 'Forecast'), ...errors(400, 401, 403, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/mbg/daily/recount`,
    tags: ['report'],
    summary: "Correct today's MBG numbers after the cutoff (admin): changed rombel get a new row, the PIC a correction",
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    responses: { 200: json(MbgDaily, 'Counts'), ...errors(401, 403, 404, 409, 422) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/mbg/settings`,
    tags: ['report'],
    summary: 'MBG cutoff time and PIC (number masked)',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    responses: { 200: json(MbgSettings, 'Settings'), ...errors(401, 403, 404) },
  });
  registry.registerPath({
    method: 'put',
    path: `${API_BASE_PATH}/mbg/settings`,
    tags: ['report'],
    summary: 'Set the MBG cutoff time and PIC (admin)',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: UpdateMbgSettingsRequest } } } },
    responses: { 200: json(MbgSettings, 'Settings'), ...errors(400, 401, 403, 404, 409, 422) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/billing/invoices`,
    tags: ['billing'],
    summary: "Absah's monthly invoices to the school, newest first (admin, kepsek)",
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    responses: { 200: json(InvoiceList, 'Invoices'), ...errors(401, 403) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/billing/invoices/{invoiceId}`,
    tags: ['billing'],
    summary: 'One invoice with a line per billed student',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { params: InvoiceIdParam },
    responses: { 200: json(InvoiceDetail, 'Invoice'), ...errors(401, 403, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/billing/invoices/{invoiceId}/payments`,
    tags: ['billing'],
    summary: 'Open a VA or QRIS for an invoice (admin); the worker creates it at the gateway (poll the list)',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: InvoiceIdParam, body: { content: { 'application/json': { schema: CreatePaymentRequest } } } },
    responses: { 202: json(Payment, 'Requested'), ...errors(400, 401, 403, 404, 409, 422) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/billing/invoices/{invoiceId}/payments`,
    tags: ['billing'],
    summary: 'Payment attempts of an invoice, newest first',
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { params: InvoiceIdParam },
    responses: { 200: json(PaymentList, 'Payments'), ...errors(401, 403, 404) },
  });
  registry.registerComponent('securitySchemes', 'actionLink', {
    type: 'apiKey',
    in: 'header',
    name: 'Authorization',
    description: 'Link <token> from the action link in a WhatsApp message (the web page /t reads it from the URL fragment)',
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/links/context`,
    tags: ['portal'],
    summary: "Action link: the student's day (first name only), recent izin and what the link can still do",
    security: [{ actionLink: [] }],
    responses: { 200: json(ActionLinkContext, 'Context'), ...errors(401, 410) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/links/leave`,
    tags: ['portal'],
    summary: "Action link: the link's one write, an izin request pending for the wali kelas",
    description: '409 reason link_used once spent; a request refused with 400 does not spend it.',
    security: [{ actionLink: [] }],
    request: { body: { content: { 'application/json': { schema: ActionLinkLeaveRequest } } } },
    responses: { 201: json(ActionLinkLeave, 'Pending izin'), ...errors(400, 401, 409, 410) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/links/card`,
    tags: ['portal'],
    summary: "Action link: day keys for the student's card on this phone (gate.enabled)",
    description: '409 reason bound_elsewhere while the card is active on another phone, unless replace is true.',
    security: [{ actionLink: [] }],
    request: { body: { content: { 'application/json': { schema: ActionLinkCardRequest } } } },
    responses: { 200: json(CardDeviceKeys, 'Card keys'), ...errors(401, 404, 409, 410) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/links/pickups/{pickupEventId}`,
    tags: ['portal'],
    summary: 'Action link: allow or deny an unlisted penjemput the kiosk holds for the student today (GRB-10)',
    description: 'Not the link\'s one write. The same decision again changes nothing; 409 when already decided otherwise, expired, or the student left with someone else. Audited.',
    security: [{ actionLink: [] }],
    request: { params: PickupEventIdParam, body: { content: { 'application/json': { schema: LinkPickupDecisionRequest } } } },
    responses: { 200: json(LinkHeldPickups, "Today's requests"), ...errors(400, 401, 404, 409, 410) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/links/pickups/{pickupEventId}/photo`,
    tags: ['portal'],
    summary: "Action link: a 5-minute link to the unlisted penjemput's photo (audited)",
    security: [{ actionLink: [] }],
    request: { params: PickupEventIdParam },
    responses: { 200: json(PickupPhotoLink, 'Link'), ...errors(401, 404, 410) },
  });
  const apiKeyNote = 'Open API keys (PLT-09, capability platform.openApi). Admin only, with two-step login. The key is returned once, at creation; only its hash is stored.';
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/integrations/api-keys`,
    tags: ['integration'],
    summary: "The school's API keys, newest first (never the key itself)",
    description: apiKeyNote,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    responses: { 200: json(ApiKeyList, 'Keys'), ...errors(401, 403, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/integrations/api-keys`,
    tags: ['integration'],
    summary: 'Create an API key: name, scopes and rate limit; the answer holds the key, once',
    description: `${apiKeyNote} 409 reason too_many at 10 active keys. A resend with the same Idempotency-Key never returns it again: 409 with details.reason = shown_once.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: CreateApiKeyRequest } } } },
    responses: { 201: json(CreatedApiKey, 'The key'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/integrations/api-keys/{keyId}/revoke`,
    tags: ['integration'],
    summary: 'Revoke a key at once (revoking again changes nothing)',
    description: apiKeyNote,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: ApiKeyIdParam },
    responses: { 200: json(ApiKey, 'Key'), ...errors(401, 403, 404) },
  });
  const webhookNote = 'Outgoing webhooks (PLT-09, capability platform.openApi). Admin only, with two-step login. HTTPS only, public hosts only (a private or local address is 400 with details.reason). The signing secret is returned once, at creation; the stored address is never shown again beyond its host. An address whose last 10 calls in a row failed for good is switched off by Absah (active false, disabledReason too_many_failures); the admin switches it on again.';
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/integrations/webhooks`,
    tags: ['integration'],
    summary: "The school's webhook addresses (host only; never the secret)",
    description: webhookNote,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    responses: { 200: json(WebhookList, 'Webhooks'), ...errors(401, 403, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/integrations/webhooks`,
    tags: ['integration'],
    summary: 'Register a webhook address and pick events; the answer holds the signing secret, once',
    description: `${webhookNote} 409 reason too_many at 5 addresses. A resend with the same Idempotency-Key never returns it again: 409 with details.reason = shown_once.`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { body: { content: { 'application/json': { schema: CreateWebhookRequest } } } },
    responses: { 201: json(CreatedWebhook, 'The webhook'), ...errors(400, 401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'patch',
    path: `${API_BASE_PATH}/integrations/webhooks/{webhookId}`,
    tags: ['integration'],
    summary: 'Change the address, the events, or switch a webhook on or off',
    description: webhookNote,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: WebhookIdParam, body: { content: { 'application/json': { schema: UpdateWebhookRequest } } } },
    responses: { 200: json(Webhook, 'Webhook'), ...errors(400, 401, 403, 404) },
  });
  registry.registerPath({
    method: 'delete',
    path: `${API_BASE_PATH}/integrations/webhooks/{webhookId}`,
    tags: ['integration'],
    summary: 'Delete a webhook address',
    description: webhookNote,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: WebhookIdParam },
    responses: { 204: { description: 'Removed' }, ...errors(401, 403, 404) },
  });
  registry.registerPath({
    method: 'post',
    path: `${API_BASE_PATH}/integrations/webhooks/{webhookId}/test`,
    tags: ['integration'],
    summary: 'Send a test ping (event webhook.test, empty data) to one address',
    description: `${webhookNote} 202: queued, the worker sends it; read the result in the delivery list. 409 reason inactive (switched off) or already_pending (a test of the last 10 minutes is still waiting).`,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }, idempotencyHeader],
    request: { params: WebhookIdParam },
    responses: { 202: json(WebhookTestQueued, 'Queued'), ...errors(401, 403, 404, 409) },
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/integrations/webhooks/{webhookId}/deliveries`,
    tags: ['integration'],
    summary: 'The last 20 calls to one address: event, outcome, attempts (never the body)',
    description: webhookNote,
    security: [{ session: [] }],
    parameters: [{ ...schoolHeader, required: true }],
    request: { params: WebhookIdParam },
    responses: { 200: json(WebhookDeliveryList, 'Deliveries, newest first'), ...errors(401, 403, 404) },
  });
  registry.registerComponent('securitySchemes', 'apiKey', {
    type: 'http',
    scheme: 'bearer',
    description: 'API key made by the school admin (POST /integrations/api-keys): Authorization: Bearer abk_<schoolId>.<secret>. Server to server only; never put it in a browser or an app.',
  });
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/open/attendance/daily`,
    tags: ['open'],
    summary: 'Open API: the recorded daily attendance of the key\'s school on one date (ids and statuses, no names)',
    description:
      'Scope attendance:read, capability platform.openApi. date defaults to today in the school timezone (not in the future, at most 366 days back). ' +
      'Each key has its own limit per minute (X-RateLimit-Limit/Remaining/Reset on every answer; 429 with Retry-After). Unknown or revoked key: 401; key without the scope: 403.',
    security: [{ apiKey: [] }],
    request: { query: OpenDailyAttendanceQuery },
    responses: {
      200: { ...json(OpenDailyAttendance, 'Statuses'), headers: { 'X-RateLimit-Limit': { schema: { type: 'integer' } }, 'X-RateLimit-Remaining': { schema: { type: 'integer' } }, 'X-RateLimit-Reset': { schema: { type: 'integer' } } } },
      ...errors(400, 401, 403, 404, 429),
    },
  });
  registry.registerComponent('securitySchemes', 'tracerLink', {
    type: 'apiKey',
    in: 'header',
    name: 'Authorization',
    description: 'Tracer <token> from the tracer study link in a WhatsApp message (the web page /alumni reads it from the URL fragment)',
  });
  const tracerFormNote = 'Tracer study (PKL-05) for an alumnus, no session: the link token is the credential. Valid 30 days; 404 CAPABILITY_DISABLED when the school switched pkl.tracer off.';
  registry.registerPath({
    method: 'get',
    path: `${API_BASE_PATH}/tracer/form`,
    tags: ['pkl'],
    summary: 'Tracer link: first name, school and the current answer',
    description: tracerFormNote,
    security: [{ tracerLink: [] }],
    responses: { 200: json(TracerFormContext, 'Context'), ...errors(401, 404, 410) },
  });
  registry.registerPath({
    method: 'put',
    path: `${API_BASE_PATH}/tracer/form`,
    tags: ['pkl'],
    summary: 'Tracer link: the alumnus answers (again, until the link expires, replaces the answer)',
    description: tracerFormNote,
    security: [{ tracerLink: [] }],
    request: { body: { content: { 'application/json': { schema: SaveTracerResponseRequest } } } },
    responses: { 200: json(TracerFormContext, 'Context with the saved answer'), ...errors(400, 401, 404, 410) },
  });
  registry.registerComponent('securitySchemes', 'kiosk', {
    type: 'apiKey',
    in: 'header',
    name: 'Authorization',
    description: 'Kiosk <deviceToken> from POST /kiosk/pair',
  });

  registry.registerComponent('securitySchemes', 'session', {
    type: 'apiKey',
    in: 'cookie',
    name: 'better-auth.session_token',
    description: 'Session cookie from /api/auth/* (Better Auth).',
  });

  return registry;
}

const ERROR_DESCRIPTIONS: Record<number, string> = {
  400: 'Validation failed (VALIDATION_FAILED)',
  401: 'No session (UNAUTHENTICATED)',
  403: 'Not a member, wrong role (FORBIDDEN) or 2FA missing (TWO_FACTOR_REQUIRED)',
  404: 'Not found (NOT_FOUND); unknown, used or expired invitation',
  409: 'Same Idempotency-Key still running (IDEMPOTENCY_IN_PROGRESS) or state conflict (CONFLICT)',
  422: 'Idempotency-Key reused with a different request (IDEMPOTENCY_KEY_REUSED)',
  429: 'Too many requests from this client (RATE_LIMITED)',
};

export function generateOpenApiDocument(version = '0.0.0') {
  const generator = new OpenApiGeneratorV31(buildRegistry().definitions);
  return generator.generateDocument({
    openapi: '3.1.0',
    info: { title: 'Absah API', version },
    servers: [{ url: '/' }],
  });
}
