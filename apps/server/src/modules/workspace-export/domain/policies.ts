import { anyRole } from '../../../shared/policy';

/** PLT-11: the data belongs to the school; the school's admin takes it along. Nobody else (not even the kepsek) asks for the whole workspace. */
export const canExportWorkspace = anyRole('admin');

/**
 * The storage folder of archives made by the CURRENT build code. The worker writes there and records the key when it
 * finishes; a finished export whose key is elsewhere was built by older code and is never served again (before BSAN-01 it
 * could name a reporter). Nothing is deleted: retention removes those files as usual. Rename it (a new letter, the key
 * pattern allows no digits) whenever archives already built must stop being served.
 */
export const EXPORT_FILE_MODULE = 'workspace_exports_b';
export const isCurrentArchive = (fileKey: string): boolean => fileKey.split('/')[2] === EXPORT_FILE_MODULE;

/** An export holding complaint data goes only to the person who asked for it, and only while they are still a recipient. */
export const canDownloadComplaintExport = (input: { requestedBy: string | null; userId: string; isRecipient: boolean }): boolean =>
  input.requestedBy === input.userId && input.isRecipient;
