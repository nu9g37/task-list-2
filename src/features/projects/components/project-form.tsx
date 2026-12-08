"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { ApiProject, OverviewProject } from "@/features/overview/data";
import { MAX_PROJECT_NAME_LENGTH } from "@/features/projects/model";
import { Icon } from "@/components/ui/icon";
import styles from "@/features/tasks/components/task-form.module.css";
import colorStyles from "./project-form.module.css";

const colors = [
  { name: "Forest", value: "#245C45" },
  { name: "Lavender", value: "#9280C5" },
  { name: "Blue", value: "#6D95C8" },
  { name: "Orange", value: "#DA8945" },
  { name: "Rose", value: "#C97885" },
] as const;

export function ProjectForm({
  onClose,
  onCreated,
  project,
}: {
  onClose: () => void;
  onCreated: (project: ApiProject) => void;
  project?: OverviewProject;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const savingRef = useRef(false);
  const [color, setColor] = useState<string>(project?.color ?? colors[0].value);
  const [nameLength, setNameLength] = useState(project?.name.length ?? 0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  function close() {
    if (savingRef.current) return;
    onClose();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingRef.current) return;
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    if (!name) {
      setError("Please enter a project name.");
      return;
    }
    if (name.length > MAX_PROJECT_NAME_LENGTH) {
      setError(
        `Project name must be at most ${MAX_PROJECT_NAME_LENGTH} characters.`,
      );
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setError("");
    try {
      const response = await fetch(
        project
          ? `/api/projects/${encodeURIComponent(project.id)}`
          : "/api/projects",
        {
          method: project ? "PATCH" : "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            description: String(data.get("description") ?? "").trim() || null,
            color,
          }),
        },
      );
      if (!response.ok) {
        const result: { error?: string } = await response
          .json()
          .catch(() => ({}));
        throw new Error(
          response.status === 401
            ? "Your session has ended. Please sign in again."
            : result.error || "Could not save the project. Please try again.",
        );
      }
      const result: { project: ApiProject } = await response.json();
      onClose();
      onCreated(result.project);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not connect. Please try again.",
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby="project-form-heading"
      aria-describedby="project-form-description"
      onClose={close}
      onCancel={(event) => {
        if (savingRef.current) event.preventDefault();
      }}
    >
      <div className={styles.content}>
        <div className={styles.header}>
          <h2 id="project-form-heading">
            {project ? "Edit project" : "Create a project"}
          </h2>
          <button
            type="button"
            className={styles.close}
            disabled={saving}
            aria-label="Close project form"
            onClick={close}
          >
            ×
          </button>
        </div>
        <p id="project-form-description" className={styles.intro}>
          A little space to bring your tasks together.
        </p>
        <form onSubmit={submit}>
          <fieldset disabled={saving}>
            <div className={styles.field}>
              <label htmlFor="project-name">
                Project name <span>*</span>
                <small
                  aria-hidden="true"
                  className={`${styles.counter} ${nameLength >= MAX_PROJECT_NAME_LENGTH ? styles.counterLimit : ""}`}
                >
                  {nameLength}/{MAX_PROJECT_NAME_LENGTH}
                </small>
              </label>
              <input
                id="project-name"
                name="name"
                defaultValue={project?.name}
                placeholder="Give your project a name"
                required
                maxLength={MAX_PROJECT_NAME_LENGTH}
                onChange={(event) => setNameLength(event.target.value.length)}
                autoFocus
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="project-description">
                Description <small>Optional</small>
              </label>
              <textarea
                id="project-description"
                name="description"
                defaultValue={project?.description ?? ""}
                placeholder="What is this project about?"
                rows={3}
                maxLength={10000}
              />
            </div>
            <div className={styles.field}>
              <span id="project-color-label" className={colorStyles.label}>
                Project color
              </span>
              <div
                className={colorStyles.colors}
                role="group"
                aria-labelledby="project-color-label"
              >
                {colors.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    className={colorStyles.swatch}
                    style={{ background: item.value }}
                    aria-label={item.name}
                    aria-pressed={color === item.value}
                    onClick={() => setColor(item.value)}
                  >
                    {color === item.value && <Icon name="check" size={17} />}
                  </button>
                ))}
              </div>
            </div>
            {error && (
              <p role="alert" className={styles.error}>
                {error}
              </p>
            )}
            <div className={styles.footer}>
              <button type="button" className={styles.cancel} onClick={close}>
                Cancel
              </button>
              <button type="submit" className={styles.submit}>
                {saving
                  ? "Saving…"
                  : project
                    ? "Save changes"
                    : "Create project"}
                <Icon name="arrow" size={16} />
              </button>
            </div>
          </fieldset>
        </form>
      </div>
    </dialog>
  );
}
