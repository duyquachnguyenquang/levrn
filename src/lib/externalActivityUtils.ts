import {
  ExternalActivity,
  ExternalActivityMember,
  ExternalActivityTask,
} from "./types";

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
  members: ExternalActivityMember[]
): string {
  if (assigneeIds.length === 0) return "";
  if (members.length > 1 && assigneeIds.length === members.length) {
    return `Cả nhóm (${members.length})`;
  }
  const matched = assigneeIds
    .map((id) => members.find((m) => m.id === id))
    .filter((m): m is ExternalActivityMember => Boolean(m));
  if (matched.length === 0) return "";

  const labelOf = (m: ExternalActivityMember) =>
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
