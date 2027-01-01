import {
  ExternalActivity,
  ExternalActivityMember,
  ExternalActivityTask,
  GroupProject,
  GroupTask,
} from "./types";

export interface SimpleMemberLike {
  id: string;
  name: string;
  studentId?: string;
  isCurrentUser?: boolean;
}

function normalizePersonName(s?: string): string {
  if (!s) return "";
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Trích xuất danh sách ID người phụ trách (tương thích ngược cả assigneeMemberIds lẫn assigneeMemberId cũ)
 */
export function getAssigneeIds(item: {
  assigneeMemberIds?: string[];
  assigneeMemberId?: string;
}): string[] {
  if (Array.isArray(item.assigneeMemberIds) && item.assigneeMemberIds.length > 0) {
    return item.assigneeMemberIds;
  }
  if (item.assigneeMemberId) {
    return [item.assigneeMemberId];
  }
  return [];
}

/**
 * Rút gọn tên hiển thị tiếng Việt (lấy tên cuối, VD: "Nguyễn Thành Đạt" -> "Đạt")
 */
export function getShortMemberName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  return parts[parts.length - 1];
}

/**
 * Định dạng nhãn gọn cho nút Multi-Assignee (VD: "Duy", "Duy, Đạt", "Duy +2", "Cả nhóm")
 */
export function formatAssigneesCompact(
  assigneeIds: string[],
  members: SimpleMemberLike[]
): string {
  if (assigneeIds.length === 0) return "";
  if (members.length > 1 && assigneeIds.length === members.length) {
    return `Cả nhóm (${members.length})`;
  }
  const matched = assigneeIds
    .map((id) => members.find((m) => m.id === id))
    .filter((m): m is SimpleMemberLike => Boolean(m));
  if (matched.length === 0) return "";

  const labelOf = (m: SimpleMemberLike) =>
    m.isCurrentUser ? "Tôi" : getShortMemberName(m.name);

  if (matched.length === 1) return labelOf(matched[0]);
  if (matched.length === 2) return `${labelOf(matched[0])}, ${labelOf(matched[1])}`;
  return `${labelOf(matched[0])} +${matched.length - 1}`;
}

/**
 * Xác định đầu việc Hoạt động ngoài có thuộc về "Tôi" để đồng bộ vào Danh sách nhiệm vụ duy nhất
 * (/plans, Dashboard, Google Tasks) hay không.
 */
export function filterExternalTaskForCurrentUser(
  activity: ExternalActivity,
  task: ExternalActivityTask
): {
  include: boolean;
  coAssigneesCount: number; // Số thành viên khác làm chung với "Tôi" (> 0 -> hiển thị "Tôi +N")
} {
  if (activity.participationMode !== "group") {
    return { include: true, coAssigneesCount: 0 };
  }

  const members = Array.isArray(activity.members) ? activity.members : [];
  const currentUserMember = members.find((m) => m.isCurrentUser);
  const myId = currentUserMember?.id;

  const taskIds = getAssigneeIds(task);
  if (taskIds.length === 0) {
    return { include: true, coAssigneesCount: 0 };
  }

  if (myId && taskIds.includes(myId)) {
    return {
      include: true,
      coAssigneesCount: Math.max(0, taskIds.length - 1),
    };
  }

  return { include: false, coAssigneesCount: 0 };
}

export function getCurrentUserMemberId(activity: ExternalActivity): string | undefined {
  return (activity.members || []).find((m) => m.isCurrentUser)?.id;
}

/**
 * Tìm ID thành viên là "Tôi" trong Đồ án nhóm:
 * Ưu tiên cờ isCurrentUser === true, fallback khớp studentId hoặc fullName với hồ sơ người dùng.
 */
export function resolveGroupCurrentUserMemberId(
  group: GroupProject,
  userProfile?: { fullName?: string; studentId?: string } | null
): string | undefined {
  const members = Array.isArray(group.members) ? group.members : [];
  const explicit = members.find((m) => m.isCurrentUser);
  if (explicit) return explicit.id;

  const profileSid = (userProfile?.studentId || "").trim().toLowerCase();
  if (profileSid) {
    const bySid = members.find(
      (m) => (m.studentId || "").trim().toLowerCase() === profileSid
    );
    if (bySid) return bySid.id;
  }

  const profileName = normalizePersonName(userProfile?.fullName);
  if (profileName) {
    const byName = members.find((m) => normalizePersonName(m.name) === profileName);
    if (byName) return byName.id;
  }

  return undefined;
}

/**
 * Lọc nhiệm vụ Đồ án nhóm cho danh sách "Nhiệm vụ của tôi" (/plans, Dashboard, Google Tasks):
 * - CHỈ hiện việc được giao cho "Tôi" (kể cả làm chung nhiều người -> trả coAssigneesCount > 0 để hiện "Tôi +N")
 * - Ẩn hoàn toàn việc giao cho thành viên khác VÀ việc chưa phân công.
 */
export function filterGroupTaskForCurrentUser(
  group: GroupProject,
  task: GroupTask,
  userProfile?: { fullName?: string; studentId?: string } | null
): {
  include: boolean;
  coAssigneesCount: number;
} {
  const myId = resolveGroupCurrentUserMemberId(group, userProfile);
  const taskIds = getAssigneeIds(task);

  if (myId && taskIds.length > 0) {
    if (taskIds.includes(myId)) {
      return {
        include: true,
        coAssigneesCount: Math.max(0, taskIds.length - 1),
      };
    }
    return { include: false, coAssigneesCount: 0 };
  }

  // Fallback nếu dữ liệu cũ chỉ lưu assigneeName khớp tên hồ sơ
  const profileName = normalizePersonName(userProfile?.fullName);
  if (profileName) {
    const names = Array.isArray(task.assigneeNames) && task.assigneeNames.length > 0
      ? task.assigneeNames
      : task.assigneeName
      ? [task.assigneeName]
      : [];
    if (names.some((n) => normalizePersonName(n) === profileName)) {
      return {
        include: true,
        coAssigneesCount: Math.max(0, names.length - 1),
      };
    }
  }

  return { include: false, coAssigneesCount: 0 };
}
