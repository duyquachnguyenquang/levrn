/**
 * LEVRN Google Tasks Integration Engine
 * Quản lý đồng bộ 2 chiều các nhiệm vụ cá nhân (vào My Tasks) và đồ án nhóm (vào Groupworks)
 * qua Google Tasks API v1 với định dạng [Mã môn] Tên nhiệm vụ, ngày đến hạn cả ngày, và tài liệu đính kèm.
 */

import {
  StudyTask,
  GroupProject,
  GroupTask,
  Subject,
  ExternalActivity,
  ExternalActivityTask,
  ExternalCompetitionRound,
  EXTERNAL_ACTIVITY_CATEGORIES,
} from "./types";
import {
  filterExternalTaskForCurrentUser,
  filterGroupTaskForCurrentUser,
} from "./externalActivityUtils";

const GTASKS_BASE_URL = "https://tasks.googleapis.com/tasks/v1";

/**
 * Trích xuất ngày chuẩn YYYY-MM-DD từ chuỗi ngày / deadline
 */
export function extractDateString(dateOrDeadline?: string): string | null {
  if (!dateOrDeadline) return null;
  const trimmed = dateOrDeadline.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return trimmed.substring(0, 10);
  }
  const d = new Date(trimmed);
  if (!isNaN(d.getTime())) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }
  return null;
}

/**
 * Chuyển đổi ngày sang định dạng RFC 3339 cả ngày cho Google Tasks API
 * Yêu cầu: YYYY-MM-DDT00:00:00.000Z
 */
export function toGoogleTasksDueDate(dateOrDeadline?: string): string | undefined {
  const dateStr = extractDateString(dateOrDeadline);
  if (!dateStr) return undefined;
  return `${dateStr}T00:00:00.000Z`;
}

/**
 * Tìm hoặc tạo mới một Task List trên Google Tasks theo tên (VD: "Groupworks")
 */
export async function ensureTaskList(accessToken: string, listTitle: string): Promise<string> {
  // 1. Lấy danh sách các Task List hiện có
  const res = await fetch(`${GTASKS_BASE_URL}/users/@me/lists?maxResults=100`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
    },
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || "Không thể truy vấn danh sách Google Tasks");
  }

  const data = await res.json();
  const items: Array<{ id: string; title: string }> = data.items || [];

  // Tìm kiếm theo tên (không phân biệt chữ hoa thường)
  const existing = items.find(
    (item) => item.title.trim().toLowerCase() === listTitle.trim().toLowerCase()
  );

  if (existing) {
    return existing.id;
  }

  // 2. Nếu chưa có, tạo Task List mới
  const createRes = await fetch(`${GTASKS_BASE_URL}/users/@me/lists`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      title: listTitle,
    }),
  });

  if (!createRes.ok) {
    const err = await createRes.json().catch(() => ({}));
    throw new Error(err.error?.message || `Không thể tạo danh sách "${listTitle}" trên Google Tasks`);
  }

  const createdData = await createRes.json();
  return createdData.id;
}

/**
 * Lấy danh sách toàn bộ các task trong 1 Task List (có phân trang nextPageToken)
 */
export async function getTaskListItems(
  accessToken: string,
  listId: string
): Promise<
  Array<{
    id: string;
    title: string;
    notes?: string;
    due?: string;
    status?: string;
    updated?: string;
    completed?: string;
  }>
> {
  const allItems: Array<{
    id: string;
    title: string;
    notes?: string;
    due?: string;
    status?: string;
    updated?: string;
    completed?: string;
  }> = [];
  let pageToken: string | undefined = undefined;

  do {
    const tokenParam: string = pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : "";
    const url: string = `${GTASKS_BASE_URL}/lists/${encodeURIComponent(listId)}/tasks?showCompleted=true&showHidden=true&maxResults=100${tokenParam}`;
    const res: Response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
      },
    });

    if (!res.ok) {
      break;
    }

    const data: {
      items?: Array<{
        id: string;
        title: string;
        notes?: string;
        due?: string;
        status?: string;
        updated?: string;
        completed?: string;
      }>;
      nextPageToken?: string;
    } = await res.json();
    if (Array.isArray(data.items)) {
      allItems.push(...data.items);
    }
    pageToken = data.nextPageToken;
  } while (pageToken);

  return allItems;
}

export interface RemoteGoogleTaskStatus {
  levrnTaskId: string;
  completed: boolean;
  googleUpdatedAt: string | null;
  listType: "personal" | "group" | "external" | "unified";
}

/**
 * Tìm ID của một Task List nếu đã tồn tại (không tự tạo mới)
 */
async function findTaskListId(accessToken: string, listTitle: string): Promise<string | null> {
  const res = await fetch(`${GTASKS_BASE_URL}/users/@me/lists?maxResults=100`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
    },
  });
  if (!res.ok) return null;
  const data = await res.json();
  const items: Array<{ id: string; title: string }> = data.items || [];
  const found = items.find(
    (item) => item.title.trim().toLowerCase() === listTitle.trim().toLowerCase()
  );
  return found ? found.id : null;
}

/**
 * Kéo trạng thái hoàn thành 2 chiều từ Google Tasks (chủ yếu My Tasks @default,
 * đồng thời đọc thêm Groupworks / Activities nếu còn sót trước khi dọn) về LEVRN.
 */
export async function pullTaskCompletionsFromGoogle(
  accessToken: string
): Promise<RemoteGoogleTaskStatus[]> {
  const map = new Map<string, RemoteGoogleTaskStatus>();

  const [groupworkListId, groupworksListId, extListId] = await Promise.all([
    findTaskListId(accessToken, "Groupwork"),
    findTaskListId(accessToken, "Groupworks"),
    findTaskListId(accessToken, "Activities"),
  ]);

  const [defaultItems, groupworkItems, groupworksItems, extItems] = await Promise.all([
    getTaskListItems(accessToken, "@default"),
    groupworkListId ? getTaskListItems(accessToken, groupworkListId) : Promise.resolve([]),
    groupworksListId ? getTaskListItems(accessToken, groupworksListId) : Promise.resolve([]),
    extListId ? getTaskListItems(accessToken, extListId) : Promise.resolve([]),
  ]);

  const collect = (
    items: Awaited<ReturnType<typeof getTaskListItems>>,
    listType: "unified" | "group" | "external"
  ) => {
    for (const item of items) {
      const levrnTaskId = extractLevrnTaskId(item.notes);
      if (!levrnTaskId) continue;
      const googleUpdatedAt = item.updated || item.completed || null;
      const prev = map.get(levrnTaskId);
      if (prev && prev.googleUpdatedAt && googleUpdatedAt) {
        if (new Date(googleUpdatedAt).getTime() <= new Date(prev.googleUpdatedAt).getTime()) {
          continue;
        }
      }
      map.set(levrnTaskId, {
        levrnTaskId,
        completed: item.status === "completed",
        googleUpdatedAt,
        listType,
      });
    }
  };

  collect(defaultItems, "unified");
  collect(groupworkItems, "group");
  collect(groupworksItems, "group");
  collect(extItems, "external");

  return Array.from(map.values());
}

/**
 * Trích xuất ID nhiệm vụ LEVRN từ phần notes của Google Task
 */
function extractLevrnTaskId(notes?: string): string | null {
  if (!notes) return null;
  const match = notes.match(/\[LEVRN-TASK-ID:([^\]]+)\]/);
  return match ? match[1].trim() : null;
}

/**
 * Nhận diện các task nhóm mẫu cũ (Logistics Warriors / AI Thinkers / gt-initial) để dọn sạch
 */
function isLegacyDemoGoogleTask(gt: { title?: string; notes?: string }): boolean {
  const hay = `${gt.title || ""}\n${gt.notes || ""}`;
  return (
    hay.includes("Logistics Warriors") ||
    hay.includes("AI Thinkers") ||
    hay.includes("[LEVRN-TASK-ID:gt-initial") ||
    hay.includes("[LEVRN-TASK-ID:grp-demo")
  );
}

/**
 * Xóa một task cụ thể trên Google Tasks
 */
async function deleteGoogleTask(
  accessToken: string,
  listId: string,
  googleTaskId: string
): Promise<boolean> {
  const res = await fetch(
    `${GTASKS_BASE_URL}/lists/${encodeURIComponent(listId)}/tasks/${encodeURIComponent(googleTaskId)}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
  return res.ok || res.status === 404;
}

/**
 * Tạo nội dung Notes chứa đầy đủ tài liệu & file đính kèm (Attachments)
 */
export function buildTaskNotesWithAttachments(params: {
  taskTitle: string;
  subjectCode?: string;
  subjectName?: string;
  taskType?: string;
  statusText?: string;
  deadlineText?: string;
  descriptionOrNotes?: string;
  attachments: Array<{ title: string; url: string }>;
  taskId: string;
}): string {
  const {
    taskTitle,
    subjectCode,
    subjectName,
    taskType,
    statusText,
    deadlineText,
    descriptionOrNotes,
    attachments,
    taskId,
  } = params;

  const sections: string[] = [];

  // 1. Khối tài liệu & file đính kèm (Attachments) đặt ở đầu
  if (attachments.length > 0) {
    sections.push("📎 TÀI LIỆU & FILE ĐÍNH KÈM (ATTACHMENTS):");
    attachments.forEach((att) => {
      sections.push(`• ${att.title}: ${att.url}`);
    });
  } else {
    sections.push("📎 TÀI LIỆU: Chưa đính kèm file trong LEVRN.");
  }

  sections.push("────────────────────────");

  // 2. Thông tin chi tiết nhiệm vụ
  sections.push("📋 THÔNG TIN NHIỆM VỤ LEVRN:");
  sections.push(`• Tiêu đề: ${taskTitle}`);
  if (subjectCode || subjectName) {
    sections.push(`• Môn học: [${subjectCode || "N/A"}] ${subjectName || ""}`.trim());
  }
  if (taskType) {
    sections.push(`• Phân loại: ${taskType}`);
  }
  if (statusText) {
    sections.push(`• Trạng thái: ${statusText}`);
  }
  if (deadlineText) {
    sections.push(`• Hạn chót: ${deadlineText}`);
  }

  // 3. Ghi chú mô tả thêm
  if (descriptionOrNotes && descriptionOrNotes.trim()) {
    sections.push("\n📝 GHI CHÚ BỔ SUNG:");
    sections.push(descriptionOrNotes.trim());
  }

  // 4. Thẻ định danh ngầm để đồng bộ không bị trùng lặp
  sections.push(`\n[LEVRN-TASK-ID:${taskId}]`);

  return sections.join("\n");
}

/**
 * Xây dựng payload Google Task cho Nhiệm vụ cá nhân (Personal Task)
 */
export function buildGoogleTaskPayloadForPersonal(
  task: StudyTask,
  subjects: Subject[]
): {
  title: string;
  due?: string;
  notes: string;
  status: "needsAction" | "completed";
} {
  const subject = subjects.find((s) => s.id === task.subjectId);
  const subjectCode = subject?.code || "CÁ NHÂN";
  const subjectName = subject?.name || "";

  // Tên task: [Mã môn] Tên nhiệm vụ (theo đúng yêu cầu người dùng)
  const taskTitle = `[${subjectCode}] ${task.title}`;

  // Ngày đến hạn cả ngày
  const dueDate = toGoogleTasksDueDate(task.deadline || task.date);

  // Thu thập toàn bộ file và liên kết đính kèm
  const attachments: Array<{ title: string; url: string }> = [];

  if (task.materials && Array.isArray(task.materials)) {
    task.materials.forEach((m) => {
      if (m.url) attachments.push({ title: m.title || "Tài liệu học", url: m.url });
    });
  }

  if (task.submissionUrl) {
    attachments.push({ title: "Link nộp bài (LMS/Form)", url: task.submissionUrl });
  }

  if (subject?.driveUrl) {
    attachments.push({ title: `Google Drive môn [${subject.code}]`, url: subject.driveUrl });
  }

  if (subject?.courseUrl) {
    attachments.push({ title: `Hệ thống môn học (Course LMS)`, url: subject.courseUrl });
  }

  const statusText =
    task.status === "completed"
      ? "Đã hoàn thành"
      : task.status === "in_progress"
      ? "Đang thực hiện"
      : "Cần làm";

  const deadlineText = task.deadline
    ? task.deadline.replace("T", " ")
    : task.date
    ? `${task.date} (Cả ngày)`
    : "Không có";

  const notes = buildTaskNotesWithAttachments({
    taskTitle: task.title,
    subjectCode,
    subjectName,
    taskType:
      task.classification === "review"
        ? "Kiểm tra"
        : task.classification === "exercise"
        ? "Bài tập"
        : task.classification === "quiz"
        ? "Trắc nghiệm"
        : "Tự học lý thuyết",
    statusText,
    deadlineText,
    descriptionOrNotes: task.notes || task.description,
    attachments,
    taskId: task.id,
  });

  return {
    title: taskTitle,
    due: dueDate,
    notes,
    status: task.status === "completed" ? "completed" : "needsAction",
  };
}

/**
 * Xây dựng payload Google Task cho Nhiệm vụ nhóm (Group Task)
 */
export function buildGoogleTaskPayloadForGroup(
  task: GroupTask,
  project: GroupProject,
  subjects: Subject[]
): {
  title: string;
  due?: string;
  notes: string;
  status: "needsAction" | "completed";
} {
  const subject = subjects.find((s) => s.id === project.subjectId || s.code === project.subjectCode);
  const subjectCode = project.subjectCode || subject?.code || "NHÓM";
  const subjectName = project.subjectName || subject?.name || project.name;

  // Tên task: [Mã môn] Tên nhiệm vụ (theo đúng yêu cầu người dùng)
  const taskTitle = `[${subjectCode}] ${task.title}`;

  // Ngày đến hạn cả ngày
  const dueDate = toGoogleTasksDueDate(task.dueDate || project.deadline);

  // Thu thập toàn bộ file và liên kết đính kèm
  const attachments: Array<{ title: string; url: string }> = [];

  if (project.driveUrl) {
    attachments.push({ title: `Google Drive đồ án nhóm [${project.name}]`, url: project.driveUrl });
  }

  if (project.repoUrl) {
    attachments.push({ title: "Kho mã nguồn / Thiết kế (Repo/Figma/Canva)", url: project.repoUrl });
  }

  if (project.meetingUrl) {
    attachments.push({ title: "Phòng họp nhóm (Google Meet / Zoom)", url: project.meetingUrl });
  }

  if (project.chatUrl) {
    attachments.push({ title: "Kênh trao đổi nhóm (Zalo / Discord)", url: project.chatUrl });
  }

  if (subject?.driveUrl) {
    attachments.push({ title: `Google Drive môn học [${subject.code}]`, url: subject.driveUrl });
  }

  if (subject?.courseUrl) {
    attachments.push({ title: "Hệ thống Course LMS môn học", url: subject.courseUrl });
  }

  const statusText =
    task.status === "done"
      ? "Đã hoàn thành"
      : task.status === "review"
      ? "Đang kiểm tra (Review)"
      : task.status === "in_progress"
      ? "Đang làm"
      : "Cần làm";

  const deadlineText = task.dueDate
    ? task.dueDate.replace("T", " ")
    : project.deadline
    ? project.deadline.replace("T", " ")
    : "Không có";

  const notes = buildTaskNotesWithAttachments({
    taskTitle: task.title,
    subjectCode,
    subjectName,
    taskType: `Đồ án nhóm: ${project.name}`,
    statusText: `${statusText}${task.assigneeName ? ` (Phụ trách: ${task.assigneeName})` : ""}`,
    deadlineText,
    descriptionOrNotes: task.description,
    attachments,
    taskId: task.id,
  });

  return {
    title: taskTitle,
    due: dueDate,
    notes,
    status: task.status === "done" ? "completed" : "needsAction",
  };
}

/**
 * Đồng bộ toàn bộ Nhiệm vụ cá nhân vào danh sách "My Tasks" (@default)
 * Tự động dọn sạch (DELETE) các task cũ mang thẻ [LEVRN-TASK-ID:...] đã bị xóa khỏi LEVRN
 */
export async function syncPersonalTasksToGoogle(
  accessToken: string,
  tasks: StudyTask[],
  subjects: Subject[]
): Promise<{ synced: number; created: number; updated: number; deleted: number }> {
  const listId = "@default";
  const existingGoogleTasks = await getTaskListItems(accessToken, listId);
  const activeTaskIds = new Set(tasks.map((t) => t.id));
  const matchedGoogleTaskIds = new Set<string>();

  let createdCount = 0;
  let updatedCount = 0;
  let deletedCount = 0;

  for (const task of tasks) {
    const payload = buildGoogleTaskPayloadForPersonal(task, subjects);

    // Tìm kiếm xem task này đã được đồng bộ trước đó hay chưa (dựa theo thẻ định danh ngầm hoặc tiêu đề)
    const existing = existingGoogleTasks.find((gt) => {
      if (gt.notes && gt.notes.includes(`[LEVRN-TASK-ID:${task.id}]`)) {
        return true;
      }
      return gt.title.trim().toLowerCase() === payload.title.trim().toLowerCase();
    });

    if (existing) {
      matchedGoogleTaskIds.add(existing.id);
      // Cập nhật task hiện có
      const patchRes = await fetch(
        `${GTASKS_BASE_URL}/lists/${encodeURIComponent(listId)}/tasks/${encodeURIComponent(existing.id)}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );
      if (patchRes.ok) {
        updatedCount++;
      }
    } else {
      // Tạo task mới
      const insertRes = await fetch(
        `${GTASKS_BASE_URL}/lists/${encodeURIComponent(listId)}/tasks`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );
      if (insertRes.ok) {
        createdCount++;
      }
    }
  }

  // Dọn sạch các task do LEVRN tạo trước đây nhưng đã bị xóa trong LEVRN
  for (const gt of existingGoogleTasks) {
    if (matchedGoogleTaskIds.has(gt.id)) continue;
    const levrnId = extractLevrnTaskId(gt.notes);
    if ((levrnId && !activeTaskIds.has(levrnId)) || isLegacyDemoGoogleTask(gt)) {
      const ok = await deleteGoogleTask(accessToken, listId, gt.id);
      if (ok) deletedCount++;
    }
  }

  return {
    synced: createdCount + updatedCount,
    created: createdCount,
    updated: updatedCount,
    deleted: deletedCount,
  };
}

/**
 * Đồng bộ toàn bộ Nhiệm vụ nhóm vào danh sách "Groupworks"
 * Tự động dọn sạch (DELETE) các task nhóm cũ/mẫu đã bị xóa khỏi LEVRN
 */
export async function syncGroupTasksToGoogle(
  accessToken: string,
  groups: GroupProject[],
  subjects: Subject[]
): Promise<{ synced: number; created: number; updated: number; deleted: number }> {
  // Đảm bảo Task List "Groupworks" tồn tại trên Google Tasks
  const listId = await ensureTaskList(accessToken, "Groupworks");
  const existingGoogleTasks = await getTaskListItems(accessToken, listId);
  const activeTaskIds = new Set<string>();
  const matchedGoogleTaskIds = new Set<string>();

  for (const group of groups) {
    if (!group.tasks || !Array.isArray(group.tasks)) continue;
    for (const task of group.tasks) {
      activeTaskIds.add(task.id);
    }
  }

  let createdCount = 0;
  let updatedCount = 0;
  let deletedCount = 0;

  for (const group of groups) {
    if (!group.tasks || !Array.isArray(group.tasks)) continue;

    for (const task of group.tasks) {
      const payload = buildGoogleTaskPayloadForGroup(task, group, subjects);

      // Tìm kiếm theo thẻ định danh ngầm hoặc tiêu đề
      const existing = existingGoogleTasks.find((gt) => {
        if (gt.notes && gt.notes.includes(`[LEVRN-TASK-ID:${task.id}]`)) {
          return true;
        }
        return gt.title.trim().toLowerCase() === payload.title.trim().toLowerCase();
      });

      if (existing) {
        matchedGoogleTaskIds.add(existing.id);
        // Cập nhật task hiện có
        const patchRes = await fetch(
          `${GTASKS_BASE_URL}/lists/${encodeURIComponent(listId)}/tasks/${encodeURIComponent(existing.id)}`,
          {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          }
        );
        if (patchRes.ok) {
          updatedCount++;
        }
      } else {
        // Tạo task mới
        const insertRes = await fetch(
          `${GTASKS_BASE_URL}/lists/${encodeURIComponent(listId)}/tasks`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          }
        );
        if (insertRes.ok) {
          createdCount++;
        }
      }
    }
  }

  // Dọn sạch toàn bộ task cũ / task mẫu (Logistics Warriors, AI Thinkers...) đã bị xóa khỏi LEVRN
  for (const gt of existingGoogleTasks) {
    if (matchedGoogleTaskIds.has(gt.id)) continue;
    const levrnId = extractLevrnTaskId(gt.notes);
    if ((levrnId && !activeTaskIds.has(levrnId)) || isLegacyDemoGoogleTask(gt)) {
      const ok = await deleteGoogleTask(accessToken, listId, gt.id);
      if (ok) deletedCount++;
    }
  }

  return {
    synced: createdCount + updatedCount,
    created: createdCount,
    updated: updatedCount,
    deleted: deletedCount,
  };
}

/**
 * Xây dựng payload Google Task cho Đầu việc Hoạt động ngoài (NCKH, Cuộc thi, Chứng chỉ...)
 */
export function buildGoogleTaskPayloadForExternal(
  task: ExternalActivityTask,
  activity: ExternalActivity
): {
  title: string;
  due?: string;
  notes: string;
  status: "needsAction" | "completed";
} {
  const code = activity.code || "EXT";
  const taskTitle = `[${code}] ${task.milestone ? `(${task.milestone}) ` : ""}${task.title}`;
  const dueDate = toGoogleTasksDueDate(task.deadline || activity.deadline);

  const attachments: Array<{ title: string; url: string }> = [];
  if (task.materialUrl) {
    attachments.push({ title: "Tài liệu đầu việc", url: task.materialUrl });
  }
  if (task.submissionUrl) {
    attachments.push({ title: "Link nộp bài", url: task.submissionUrl });
  }
  if (activity.driveUrl) {
    attachments.push({ title: `Google Drive [${activity.name}]`, url: activity.driveUrl });
  }
  if (activity.referenceUrl) {
    attachments.push({ title: "Link cuộc thi / Nộp bài", url: activity.referenceUrl });
  }

  const catLabel =
    EXTERNAL_ACTIVITY_CATEGORIES[activity.category]?.label || "Hoạt động ngoài";
  const statusText =
    task.status === "done"
      ? "Đã hoàn thành"
      : task.status === "in_progress"
      ? "Đang thực hiện"
      : "Cần làm";
  const deadlineText = task.deadline
    ? task.deadline.replace("T", " ")
    : activity.deadline
    ? activity.deadline.replace("T", " ")
    : "Không có";

  const notes = buildTaskNotesWithAttachments({
    taskTitle: task.title,
    subjectCode: code,
    subjectName: activity.name,
    taskType: `${catLabel}${task.milestone ? ` • Mốc: ${task.milestone}` : ""}`,
    statusText,
    deadlineText,
    descriptionOrNotes: task.notes || activity.notes,
    attachments,
    taskId: task.id,
  });

  return {
    title: taskTitle,
    due: dueDate,
    notes,
    status: task.status === "done" ? "completed" : "needsAction",
  };
}

/**
 * Đồng bộ toàn bộ Đầu việc Hoạt động ngoài vào danh sách riêng "Activities" trên Google Tasks
 * Tự động dọn sạch (DELETE) các đầu việc đã bị xóa khỏi LEVRN
 */
export async function syncExternalTasksToGoogle(
  accessToken: string,
  activities: ExternalActivity[]
): Promise<{ synced: number; created: number; updated: number; deleted: number }> {
  const listId = await ensureTaskList(accessToken, "Activities");
  const existingGoogleTasks = await getTaskListItems(accessToken, listId);
  const activeTaskIds = new Set<string>();
  const matchedGoogleTaskIds = new Set<string>();

  for (const act of activities) {
    if (!Array.isArray(act.tasks)) continue;
    for (const t of act.tasks) {
      activeTaskIds.add(t.id);
    }
  }

  let createdCount = 0;
  let updatedCount = 0;
  let deletedCount = 0;

  for (const act of activities) {
    if (!Array.isArray(act.tasks)) continue;
    for (const task of act.tasks) {
      const payload = buildGoogleTaskPayloadForExternal(task, act);
      const existing = existingGoogleTasks.find((gt) => {
        if (gt.notes && gt.notes.includes(`[LEVRN-TASK-ID:${task.id}]`)) {
          return true;
        }
        return gt.title.trim().toLowerCase() === payload.title.trim().toLowerCase();
      });

      if (existing) {
        matchedGoogleTaskIds.add(existing.id);
        const patchRes = await fetch(
          `${GTASKS_BASE_URL}/lists/${encodeURIComponent(listId)}/tasks/${encodeURIComponent(existing.id)}`,
          {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          }
        );
        if (patchRes.ok) updatedCount++;
      } else {
        const insertRes = await fetch(
          `${GTASKS_BASE_URL}/lists/${encodeURIComponent(listId)}/tasks`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          }
        );
        if (insertRes.ok) createdCount++;
      }
    }
  }

  for (const gt of existingGoogleTasks) {
    if (matchedGoogleTaskIds.has(gt.id)) continue;
    const levrnId = extractLevrnTaskId(gt.notes);
    if (levrnId && !activeTaskIds.has(levrnId)) {
      const ok = await deleteGoogleTask(accessToken, listId, gt.id);
      if (ok) deletedCount++;
    }
  }

  return {
    synced: createdCount + updatedCount,
    created: createdCount,
    updated: updatedCount,
    deleted: deletedCount,
  };
}

/**
 * Dọn sạch các task cũ do LEVRN tạo trong danh sách cũ ("Groupworks", "Activities")
 * sau khi hợp nhất toàn bộ nhiệm vụ vào 1 danh sách duy nhất "My Tasks" (@default).
 */
async function cleanupLegacyList(accessToken: string, listTitle: string): Promise<number> {
  const listId = await findTaskListId(accessToken, listTitle);
  if (!listId) return 0;
  const items = await getTaskListItems(accessToken, listId);
  let deleted = 0;
  for (const gt of items) {
    const levrnId = extractLevrnTaskId(gt.notes);
    if (levrnId || isLegacyDemoGoogleTask(gt)) {
      const ok = await deleteGoogleTask(accessToken, listId, gt.id);
      if (ok) deleted++;
    }
  }
  return deleted;
}

/**
 * Xây dựng payload Google Task cho 1 vòng thi của Hoạt động ngoài (phân loại Cuộc thi)
 */
export function buildGoogleTaskPayloadForCompetitionRound(
  round: ExternalCompetitionRound,
  activity: ExternalActivity
): {
  levrnId: string;
  title: string;
  due?: string;
  notes: string;
  status: "needsAction" | "completed";
} {
  const levrnId = `ext-round:${activity.id}:${round.id}`;
  const code = (activity.code || "THI").toUpperCase();
  const title = `[${code}] ${round.name} — ${activity.name}`;
  const due = toGoogleTasksDueDate(round.deadline);

  const attachments: Array<{ title: string; url: string }> = [];
  if (activity.referenceUrl) {
    attachments.push({ title: "Link cuộc thi / Nộp bài", url: activity.referenceUrl });
  }
  if (activity.driveUrl) {
    attachments.push({ title: `Google Drive [${activity.name}]`, url: activity.driveUrl });
  }

  const modeLabel = activity.participationMode === "group" ? "Cuộc thi (Nhóm)" : "Cuộc thi (Cá nhân)";
  const statusText = round.completed ? "Đã hoàn thành" : "Chưa xong";
  const deadlineText = round.deadline ? round.deadline.replace("T", " ") : "Không có";

  const notes = buildTaskNotesWithAttachments({
    taskTitle: `${round.name} — ${activity.name}`,
    subjectCode: code,
    subjectName: activity.name,
    taskType: modeLabel,
    statusText,
    deadlineText,
    descriptionOrNotes: activity.organizer ? `Đơn vị / BTC: ${activity.organizer}` : undefined,
    attachments,
    taskId: levrnId,
  });

  return {
    levrnId,
    title,
    due,
    notes,
    status: round.completed ? "completed" : "needsAction",
  };
}

/**
 * Đồng bộ tổng hợp toàn bộ Nhiệm vụ (Cá nhân + Nhóm + Hoạt động ngoài)
 * vào danh sách "My Tasks" (@default), riêng các vòng thi Cuộc thi phân theo:
 * - Cuộc thi Cá nhân -> "My Tasks" (@default)
 * - Cuộc thi Nhóm -> "Groupwork"
 * Tự động dọn sạch các task LEVRN cũ còn sót ở "Groupworks" và "Activities".
 */
export async function syncAllTasksToGoogle(
  accessToken: string,
  personalTasks: StudyTask[],
  groups: GroupProject[],
  subjects: Subject[],
  externalActivities: ExternalActivity[] = [],
  userProfile?: { fullName?: string; studentId?: string } | null
): Promise<{
  personal: { synced: number; created: number; updated: number; deleted: number };
  group: { synced: number; created: number; updated: number; deleted: number };
  external: { synced: number; created: number; updated: number; deleted: number };
  total: number;
  totalDeleted: number;
}> {
  const listId = "@default";
  const existingGoogleTasks = await getTaskListItems(accessToken, listId);
  const activeTaskIds = new Set<string>();
  const matchedGoogleTaskIds = new Set<string>();

  // Phân loại các vòng thi Cuộc thi (có ngày hạn) vào My Tasks (cá nhân) hoặc Groupwork (nhóm)
  const individualCompetitionRounds: Array<{ round: ExternalCompetitionRound; activity: ExternalActivity }> = [];
  const groupCompetitionRounds: Array<{ round: ExternalCompetitionRound; activity: ExternalActivity }> = [];

  for (const t of personalTasks) activeTaskIds.add(t.id);
  for (const g of groups) {
    if (!Array.isArray(g.tasks)) continue;
    for (const gt of g.tasks) {
      const filtered = filterGroupTaskForCurrentUser(g, gt, userProfile);
      if (!filtered.include) continue;
      activeTaskIds.add(gt.id);
    }
  }
  for (const act of externalActivities) {
    if (Array.isArray(act.tasks)) {
      for (const et of act.tasks) {
        const filtered = filterExternalTaskForCurrentUser(act, et);
        if (!filtered.include) continue;
        activeTaskIds.add(et.id);
      }
    }
    if (act.category === "competition" && Array.isArray(act.rounds)) {
      for (const r of act.rounds) {
        if (!toGoogleTasksDueDate(r.deadline)) continue;
        if (act.participationMode === "group") {
          groupCompetitionRounds.push({ round: r, activity: act });
        } else {
          individualCompetitionRounds.push({ round: r, activity: act });
          activeTaskIds.add(`ext-round:${act.id}:${r.id}`);
        }
      }
    }
  }

  const upsertTaskInList = async (
    targetListId: string,
    existingList: Awaited<ReturnType<typeof getTaskListItems>>,
    matchedIds: Set<string>,
    levrnId: string,
    payload: { title: string; due?: string; notes: string; status: "needsAction" | "completed" }
  ): Promise<{ googleId: string | null; action: "created" | "updated" | "failed" }> => {
    const existing = existingList.find((gt) => {
      if (gt.notes && gt.notes.includes(`[LEVRN-TASK-ID:${levrnId}]`)) return true;
      return gt.title.trim().toLowerCase() === payload.title.trim().toLowerCase();
    });

    if (existing) {
      matchedIds.add(existing.id);
      const patchRes = await fetch(
        `${GTASKS_BASE_URL}/lists/${encodeURIComponent(targetListId)}/tasks/${encodeURIComponent(existing.id)}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );
      return { googleId: existing.id, action: patchRes.ok ? "updated" : "failed" };
    }

    const insertRes = await fetch(
      `${GTASKS_BASE_URL}/lists/${encodeURIComponent(targetListId)}/tasks`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      }
    );
    if (insertRes.ok) {
      const created = await insertRes.json().catch(() => ({}));
      return { googleId: created.id || null, action: "created" };
    }
    return { googleId: null, action: "failed" };
  };

  const upsertTask = (
    levrnId: string,
    payload: { title: string; due?: string; notes: string; status: "needsAction" | "completed" }
  ) => upsertTaskInList(listId, existingGoogleTasks, matchedGoogleTaskIds, levrnId, payload);

  const personalStats = { synced: 0, created: 0, updated: 0, deleted: 0 };
  const groupStats = { synced: 0, created: 0, updated: 0, deleted: 0 };
  const externalStats = { synced: 0, created: 0, updated: 0, deleted: 0 };

  // 1. Nhiệm vụ cá nhân
  for (const task of personalTasks) {
    const payload = buildGoogleTaskPayloadForPersonal(task, subjects);
    const res = await upsertTask(task.id, payload);
    if (res.action === "created") personalStats.created++;
    else if (res.action === "updated") personalStats.updated++;
  }
  personalStats.synced = personalStats.created + personalStats.updated;

  // 2. Nhiệm vụ nhóm (chỉ đẩy việc của "Tôi", định dạng [MÃ MÔN] Tiêu đề — không thêm chữ NHÓM)
  for (const group of groups) {
    if (!Array.isArray(group.tasks)) continue;
    for (const task of group.tasks) {
      const filtered = filterGroupTaskForCurrentUser(group, task, userProfile);
      if (!filtered.include) continue;

      const payload = buildGoogleTaskPayloadForGroup(task, group, subjects);
      const res = await upsertTask(task.id, payload);
      if (res.action === "created") groupStats.created++;
      else if (res.action === "updated") groupStats.updated++;
    }
  }
  groupStats.synced = groupStats.created + groupStats.updated;

  // 3. Đầu việc Hoạt động ngoài — lọc thông minh theo "Tôi" nếu là Nhóm
  for (const act of externalActivities) {
    if (!Array.isArray(act.tasks)) continue;
    for (const task of act.tasks) {
      const filtered = filterExternalTaskForCurrentUser(act, task);
      if (!filtered.include) continue;

      const payload = buildGoogleTaskPayloadForExternal(task, act);
      const res = await upsertTask(task.id, payload);
      if (res.action === "created") externalStats.created++;
      else if (res.action === "updated") externalStats.updated++;
    }
  }

  // 3b. Các vòng thi Cuộc thi Cá nhân -> My Tasks (@default)
  for (const { round, activity } of individualCompetitionRounds) {
    const { levrnId, ...payload } = buildGoogleTaskPayloadForCompetitionRound(round, activity);
    const res = await upsertTask(levrnId, payload);
    if (res.action === "created") externalStats.created++;
    else if (res.action === "updated") externalStats.updated++;
  }

  // 3c. Các vòng thi Cuộc thi Nhóm -> danh sách "Groupwork"
  let groupworkDeleted = 0;
  const existingGroupworkListId =
    groupCompetitionRounds.length > 0
      ? await ensureTaskList(accessToken, "Groupwork")
      : await findTaskListId(accessToken, "Groupwork");

  if (existingGroupworkListId) {
    const existingGroupworkItems = await getTaskListItems(accessToken, existingGroupworkListId);
    const matchedGroupworkIds = new Set<string>();
    const activeGroupRoundIds = new Set<string>();

    for (const { round, activity } of groupCompetitionRounds) {
      const { levrnId, ...payload } = buildGoogleTaskPayloadForCompetitionRound(round, activity);
      activeGroupRoundIds.add(levrnId);
      const res = await upsertTaskInList(
        existingGroupworkListId,
        existingGroupworkItems,
        matchedGroupworkIds,
        levrnId,
        payload
      );
      if (res.action === "created") externalStats.created++;
      else if (res.action === "updated") externalStats.updated++;
    }

    // Dọn các vòng thi cũ trong "Groupwork" đã bị xóa hoặc chuyển sang Cá nhân
    for (const gt of existingGroupworkItems) {
      if (matchedGroupworkIds.has(gt.id)) continue;
      const levrnId = extractLevrnTaskId(gt.notes);
      if (levrnId && levrnId.startsWith("ext-round:") && !activeGroupRoundIds.has(levrnId)) {
        const ok = await deleteGoogleTask(accessToken, existingGroupworkListId, gt.id);
        if (ok) groupworkDeleted++;
      }
    }
  }

  externalStats.synced = externalStats.created + externalStats.updated;

  // 4. Dọn sạch các task cũ trong @default đã bị xóa khỏi LEVRN
  let defaultDeleted = 0;
  for (const gt of existingGoogleTasks) {
    if (matchedGoogleTaskIds.has(gt.id)) continue;
    const levrnId = extractLevrnTaskId(gt.notes);
    if ((levrnId && !activeTaskIds.has(levrnId)) || isLegacyDemoGoogleTask(gt)) {
      const ok = await deleteGoogleTask(accessToken, listId, gt.id);
      if (ok) defaultDeleted++;
    }
  }

  // 5. Dọn sạch các task LEVRN cũ còn sót trong "Groupworks" và "Activities"
  const [legacyGroupDeleted, legacyExtDeleted] = await Promise.all([
    cleanupLegacyList(accessToken, "Groupworks"),
    cleanupLegacyList(accessToken, "Activities"),
  ]);

  personalStats.deleted = defaultDeleted;
  groupStats.deleted = legacyGroupDeleted;
  externalStats.deleted = legacyExtDeleted + groupworkDeleted;

  return {
    personal: personalStats,
    group: groupStats,
    external: externalStats,
    total: personalStats.synced + groupStats.synced + externalStats.synced,
    totalDeleted: defaultDeleted + legacyGroupDeleted + legacyExtDeleted + groupworkDeleted,
  };
}
