import {
  ExternalActivity,
  ExternalActivityTask,
  ExternalSubtaskItem,
} from "./types";

/**
 * Xác định danh sách đầu việc & sub-task thuộc về "Tôi" (để đồng bộ vào Danh sách nhiệm vụ duy nhất:
 * /plans, Dashboard, và Google Tasks).
 *
 * Quy tắc:
 * - Hoạt động Cá nhân (participationMode !== "group"): giữ toàn bộ đầu việc & toàn bộ sub-task.
 * - Hoạt động Nhóm:
 *   + Tìm member có isCurrentUser === true.
 *   + Nếu đầu việc cha giao cho "Tôi" hoặc chưa phân công -> đưa vào danh sách, giữ các sub-task của Tôi hoặc chưa giao.
 *   + Nếu đầu việc cha giao cho thành viên khác, NHƯNG có ít nhất 1 sub-task con giao cho "Tôi"
 *     -> vẫn đưa đầu việc cha vào danh sách (để không bỏ sót việc mình), nhưng chỉ hiện/đồng bộ các sub-task giao cho Tôi.
 *   + Nếu đầu việc cha giao cho thành viên khác và không có sub-task nào giao cho "Tôi" -> bỏ qua.
 */
export function filterExternalTaskForCurrentUser(
  activity: ExternalActivity,
  task: ExternalActivityTask
): { include: boolean; visibleSubtasks: ExternalSubtaskItem[]; delegatedParentOnly: boolean } {
  const allSubtasks = Array.isArray(task.subtasks) ? task.subtasks : [];
  if (activity.participationMode !== "group") {
    return { include: true, visibleSubtasks: allSubtasks, delegatedParentOnly: false };
  }

  const members = Array.isArray(activity.members) ? activity.members : [];
  const currentUserMember = members.find((m) => m.isCurrentUser);
  const myId = currentUserMember?.id;

  const isMine = (assigneeMemberId?: string) => Boolean(myId && assigneeMemberId === myId);
  const isUnassigned = (assigneeMemberId?: string) => !assigneeMemberId;

  const parentIsMineOrUnassigned =
    isUnassigned(task.assigneeMemberId) || isMine(task.assigneeMemberId);

  if (parentIsMineOrUnassigned) {
    const visibleSubtasks = allSubtasks.filter(
      (s) => isUnassigned(s.assigneeMemberId) || isMine(s.assigneeMemberId)
    );
    return { include: true, visibleSubtasks, delegatedParentOnly: false };
  }

  // Đầu việc cha giao cho thành viên khác -> chỉ giữ nếu có sub-task con giao cho "Tôi"
  const mySubtasks = allSubtasks.filter((s) => isMine(s.assigneeMemberId));
  if (mySubtasks.length > 0) {
    return { include: true, visibleSubtasks: mySubtasks, delegatedParentOnly: true };
  }

  return { include: false, visibleSubtasks: [], delegatedParentOnly: false };
}

export function getCurrentUserMemberId(activity: ExternalActivity): string | undefined {
  return (activity.members || []).find((m) => m.isCurrentUser)?.id;
}
