"use client";
import { useOverview } from "@/features/overview/hooks/use-overview";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/components/layout/workspace-layout";
import { searchOverview } from "@/features/tasks/search";
import { Icon } from "@/components/ui/icon";
import { SummaryCards } from "./summary-cards";
import { TaskDetail } from "./task-detail";
import { TaskList } from "./task-list";
import { TaskForm } from "@/features/tasks/components/task-form";
import { DeleteTaskDialog } from "@/features/tasks/components/delete-task-dialog";
import {
  type ApiTask,
  type OverviewTask,
  type OverviewData,
} from "@/features/overview/data";
import styles from "./overview.module.css";

export function OverviewScreen({
  projectId,
  initialData,
}: {
  projectId?: string;
  initialData: OverviewData;
}) {
  const router = useRouter();
  const { search } = useWorkspace();
  const { data, error, retry, updateTasks, saveTask } = useOverview(
    initialData,
    projectId,
  );
  const [taskFormOpen, setTaskFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<ApiTask>();
  const [deletingTask, setDeletingTask] = useState<OverviewTask>();
  const [selectedTaskId, setSelectedTaskId] = useState<string>();

  function createTask() {
    setEditingTask(undefined);
    setTaskFormOpen(true);
  }

  function editTask(task: OverviewTask) {
    setEditingTask(task.source);
    setTaskFormOpen(true);
  }

  async function reorderTasks(taskIds: string[]) {
    const response = await fetch("/api/tasks/reorder", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskIds, ...(projectId ? { projectId } : {}) }),
    });
    if (response.status === 401) {
      router.replace("/sign-in");
      throw new Error("Your session has ended. Please sign in again.");
    }
    if (!response.ok) {
      if (response.status === 409) retry();
      throw new Error(
        response.status === 409
          ? "Tasks changed. Refreshing the list; please try again."
          : "Could not save task order. Please try again.",
      );
    }
    const result: { positions: { id: string; position: number }[] } =
      await response.json();
    const positions = new Map(
      result.positions.map(({ id, position }) => [id, position]),
    );
    updateTasks((tasks) =>
      tasks.map((task) =>
        positions.has(task.id)
          ? {
              ...task,
              [projectId ? "positionProject" : "positionOverview"]:
                positions.get(task.id)!,
            }
          : task,
      ),
    );
  }

  async function changeTaskStatus(id: string, completed: boolean) {
    const response = await fetch(`/api/tasks/${encodeURIComponent(id)}`, {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: completed ? "DONE" : "TODO" }),
    });
    if (response.status === 401) {
      router.replace("/sign-in");
      throw new Error("Your session has ended. Please sign in again.");
    }
    if (!response.ok)
      throw new Error("Could not update the task. Please try again.");
    const result: { task: ApiTask } = await response.json();
    saveTask(result.task);
  }

  const visibleData = searchOverview(data, search);
  const selectedTask = visibleData.tasks.find(
    (task) => task.id === selectedTaskId,
  );
  const selectedProjectColor = selectedTask?.source.projectId
    ? data.projects.find(
        (project) => project.id === selectedTask.source.projectId,
      )?.color
    : undefined;

  return (
    <>
      {error ? (
        <section className={styles.loadState} role="alert">
          <h1>Unable to load your workspace</h1>
          <p>Check your connection and try again.</p>
          <button
            type="button"
            className={styles.primaryButton}
            onClick={retry}
          >
            Try again
          </button>
        </section>
      ) : (
        <>
          <section className={styles.greeting}>
            <div>
              <h1>
                {data.currentProject?.name ??
                  `${data.greeting}, ${data.user.name.trim().split(/\s+/)[0] || "there"}`}
              </h1>
              {data.currentProject?.description?.trim() && (
                <p>{data.currentProject.description}</p>
              )}
            </div>
            <div className={styles.greetingActions}>
              <span className={styles.date}>
                <Icon name="calendar" size={16} />
                <time dateTime={data.date}>{data.displayDate}</time>
              </span>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={createTask}
              >
                <Icon name="plus" size={14} />
                New task
              </button>
            </div>
          </section>
          <SummaryCards data={visibleData} />
          <div
            className={`${styles.contentGrid} ${selectedTask ? styles.contentGridWithDetail : ""}`}
          >
            <TaskList
              key={projectId ?? "overview"}
              tasks={visibleData.tasks}
              selectedTaskId={selectedTaskId}
              searching={!!search.trim()}
              onSelectTask={(task) => setSelectedTaskId(task.id)}
              onAddTask={createTask}
              onStatusChange={changeTaskStatus}
              onEditTask={editTask}
              onDeleteTask={setDeletingTask}
              onReorder={reorderTasks}
            />
            {selectedTask && (
              <TaskDetail
                task={selectedTask}
                projectColor={selectedProjectColor}
                timezone={data.timezone}
                onClose={() => setSelectedTaskId(undefined)}
              />
            )}
          </div>
          {taskFormOpen && (
            <TaskForm
              open
              timezone={data.timezone}
              projects={data.projects}
              task={editingTask}
              defaultProjectId={projectId}
              onClose={() => setTaskFormOpen(false)}
              onCreated={saveTask}
            />
          )}
          {deletingTask && (
            <DeleteTaskDialog
              task={deletingTask}
              onClose={() => setDeletingTask(undefined)}
              onDeleted={() => {
                if (selectedTaskId === deletingTask.id) {
                  setSelectedTaskId(undefined);
                }
                updateTasks((tasks) =>
                  tasks.filter((task) => task.id !== deletingTask.id),
                );
              }}
            />
          )}
        </>
      )}
    </>
  );
}
