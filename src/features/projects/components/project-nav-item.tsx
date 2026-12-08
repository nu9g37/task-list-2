"use client";

import { useEffect, useId, useRef } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { useWorkspace } from "@/components/layout/workspace-layout";
import type { OverviewProject } from "@/features/overview/data";
import styles from "@/features/overview/components/overview.module.css";

const MAX_PROJECT_NAME_CHARS = 20;
const ELLIPSIS = "...";

function formatProjectName(name: string) {
  const chars = Array.from(name);
  if (chars.length <= MAX_PROJECT_NAME_CHARS) return name;
  return `${chars.slice(0, MAX_PROJECT_NAME_CHARS - ELLIPSIS.length).join("")}${ELLIPSIS}`;
}

export function ProjectNavItem({
  project,
  active,
  reorderable = false,
  onCloseSidebar,
}: {
  project: OverviewProject;
  active: boolean;
  reorderable?: boolean;
  onCloseSidebar?: () => void;
}) {
  const menuId = useId();
  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const { editProject, deleteProject } = useWorkspace();
  const displayName = formatProjectName(project.name);
  useEffect(() => {
    function hide() {
      menu.current?.hidePopover();
    }
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, []);
  function openAction(value: "edit" | "delete") {
    menu.current?.hidePopover();
    onCloseSidebar?.();
    if (value === "edit") editProject(project);
    else deleteProject(project);
  }
  return (
    <div
      className={`${styles.projectNavRow} ${active ? styles.navActive : ""}`}
    >
      <Link
        draggable={false}
        href={`/projects/${encodeURIComponent(project.id)}`}
        className={styles.projectNavItem}
        aria-current={active ? "page" : undefined}
        aria-keyshortcuts={
          reorderable ? "Alt+ArrowUp Alt+ArrowDown" : undefined
        }
      >
        <span className={styles.dot} style={{ background: project.color }} />
        <span
          className={styles.projectNavName}
          title={displayName !== project.name ? project.name : undefined}
        >
          {displayName}
        </span>
      </Link>
      <span className={styles.projectNavActions}>
        <span className={styles.projectCount}>{project.tasks}</span>
        <button
          ref={trigger}
          type="button"
          className={styles.projectMenuTrigger}
          popoverTarget={menuId}
          aria-label={`More options for ${project.name}`}
          onClick={() => {
            if (!trigger.current || !menu.current) return;
            const rect = trigger.current.getBoundingClientRect();
            menu.current.style.top = `${rect.bottom + 100 > window.innerHeight ? Math.max(8, rect.top - 96) : rect.bottom + 4}px`;
            menu.current.style.left = `${Math.max(8, Math.min(rect.right - 136, window.innerWidth - 144))}px`;
          }}
        >
          <Icon name="more" size={16} />
        </button>
      </span>
      <div ref={menu} id={menuId} popover="auto" className={styles.taskMenu}>
        <button type="button" onClick={() => openAction("edit")}>
          Edit
        </button>
        <button
          type="button"
          className={styles.deleteMenuItem}
          onClick={() => openAction("delete")}
        >
          Delete
        </button>
      </div>
    </div>
  );
}
