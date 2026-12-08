import { Icon } from "@/components/ui/icon";
import type { OverviewTask } from "@/features/overview/data";
import styles from "./overview.module.css";

const PRIORITY_META = {
  HIGH: { label: "High", className: styles.priorityHigh },
  MEDIUM: { label: "Medium", className: styles.priorityMedium },
  LOW: { label: "Low", className: styles.priorityLow },
} as const;

function formatDateTime(value: string, timezone: string) {
  const options: Intl.DateTimeFormatOptions = {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  };
  try {
    return new Intl.DateTimeFormat("en-US", {
      ...options,
      timeZone: timezone,
    }).format(new Date(value));
  } catch {
    return new Intl.DateTimeFormat("en-US", {
      ...options,
      timeZone: "UTC",
    }).format(new Date(value));
  }
}

export function TaskDetail({
  task,
  projectColor,
  timezone,
  onClose,
}: {
  task: OverviewTask;
  projectColor?: string;
  timezone: string;
  onClose: () => void;
}) {
  const priority = PRIORITY_META[task.source.priority];
  const description = task.source.description?.trim();

  return (
    <aside
      className={styles.taskDetailPanel}
      aria-labelledby="task-detail-heading"
    >
      <div className={styles.taskDetailHeader}>
        <p className={styles.taskDetailEyebrow}>TASK DETAIL</p>
        <div className={styles.taskDetailHeaderActions}>
          <span
            className={`${styles.taskDetailStatus} ${task.completed ? styles.taskDetailStatusDone : ""}`}
          >
            {task.completed && (
              <Icon name="check" size={12} strokeWidth={2.2} />
            )}
            {task.completed ? "Completed" : "To do"}
          </span>
          <button
            type="button"
            className={styles.taskDetailClose}
            onClick={onClose}
            aria-label="Close task detail"
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      </div>
      <h2 id="task-detail-heading" className={styles.taskDetailTitle}>
        {task.title}
      </h2>
      <dl className={styles.taskDetailMeta}>
        <div className={styles.taskDetailMetaRow}>
          <dt>Priority</dt>
          <dd>
            <span className={`${styles.badge} ${priority.className}`}>
              {priority.label}
            </span>
          </dd>
        </div>
        <div className={styles.taskDetailMetaRow}>
          <dt>Project</dt>
          <dd className={styles.taskDetailProject}>
            {projectColor ? (
              <span
                className={styles.dot}
                style={{ background: projectColor }}
              />
            ) : (
              <Icon name="folder" size={14} />
            )}
            <span>{task.project}</span>
          </dd>
        </div>
        <div className={styles.taskDetailMetaRow}>
          <dt>Due date</dt>
          <dd
            className={
              task.source.dueAt
                ? styles.taskDetailValue
                : styles.taskDetailMutedValue
            }
          >
            <Icon name="calendar" size={14} />
            <span>
              {task.source.dueAt
                ? formatDateTime(task.source.dueAt, timezone)
                : "No due date"}
            </span>
          </dd>
        </div>
        {task.completed && task.source.completedAt && (
          <div className={styles.taskDetailMetaRow}>
            <dt>Completed</dt>
            <dd className={styles.taskDetailValue}>
              <Icon name="clock" size={14} />
              <span>{formatDateTime(task.source.completedAt, timezone)}</span>
            </dd>
          </div>
        )}
      </dl>
      <div className={styles.taskDetailSection}>
        <h3>Description</h3>
        {description ? (
          <p className={styles.taskDetailDescription}>{description}</p>
        ) : (
          <p className={styles.taskDetailEmptyDescription}>No description.</p>
        )}
      </div>
    </aside>
  );
}
