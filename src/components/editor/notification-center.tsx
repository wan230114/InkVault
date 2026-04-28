"use client";

import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useEditorStore, type Notification } from "@/store/editor-store";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  BellIcon,
  SaveIcon,
  FilePlusIcon,
  TrashIcon,
  PencilIcon,
  FolderInputIcon,
  ClockIcon,
} from "lucide-react";

type NotificationTimeFilter = "recent" | "today" | "week" | "all";

function getRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 10) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

function getNotificationIcon(type: Notification["type"]) {
  switch (type) {
    case "save":
      return <SaveIcon className="h-3.5 w-3.5 text-emerald-500" />;
    case "create":
      return <FilePlusIcon className="h-3.5 w-3.5 text-blue-500" />;
    case "delete":
      return <TrashIcon className="h-3.5 w-3.5 text-red-500" />;
    case "rename":
      return <PencilIcon className="h-3.5 w-3.5 text-amber-500" />;
    case "move":
      return <FolderInputIcon className="h-3.5 w-3.5 text-violet-500" />;
    default:
      return <BellIcon className="h-3.5 w-3.5" />;
  }
}

function getNotificationColor(type: Notification["type"]): string {
  switch (type) {
    case "save":
      return "border-l-emerald-500";
    case "create":
      return "border-l-blue-500";
    case "delete":
      return "border-l-red-500";
    case "rename":
      return "border-l-amber-500";
    case "move":
      return "border-l-violet-500";
    default:
      return "border-l-border";
  }
}

const NOTIFICATION_FILTERS: { key: NotificationTimeFilter; label: string }[] = [
  { key: "recent", label: "Recent" },
  { key: "today", label: "Today" },
  { key: "week", label: "This Week" },
  { key: "all", label: "All" },
];

function filterNotificationsByTime(
  notifications: Notification[],
  filter: NotificationTimeFilter
): Notification[] {
  const now = Date.now();
  switch (filter) {
    case "recent":
      // Last 1 hour
      return notifications.filter((n) => now - n.timestamp < 60 * 60 * 1000);
    case "today": {
      // Since start of today
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      return notifications.filter((n) => n.timestamp >= startOfDay.getTime());
    }
    case "week": {
      // Since start of week (Sunday)
      const startOfWeek = new Date();
      startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
      startOfWeek.setHours(0, 0, 0, 0);
      return notifications.filter((n) => n.timestamp >= startOfWeek.getTime());
    }
    case "all":
    default:
      return notifications;
  }
}

export default function NotificationCenter() {
  const { notifications, clearNotifications, selectFile } = useEditorStore();
  const [open, setOpen] = useState(false);
  const [lastSeenCount, setLastSeenCount] = useState(0);
  const [timeFilter, setTimeFilter] = useState<NotificationTimeFilter>("all");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Filter notifications based on the selected time filter
  const filteredNotifications = useMemo(
    () => filterNotificationsByTime(notifications, timeFilter),
    [notifications, timeFilter]
  );

  // Compute counts for each filter tab
  const filterCounts = useMemo(() => {
    const counts: Record<NotificationTimeFilter, number> = {
      recent: 0,
      today: 0,
      week: 0,
      all: 0,
    };
    for (const key of NOTIFICATION_FILTERS.map((f) => f.key)) {
      counts[key] = filterNotificationsByTime(notifications, key).length;
    }
    return counts;
  }, [notifications]);

  // Unread count = new notifications since last time popover was opened
  const unreadCount = Math.max(0, notifications.length - lastSeenCount);

  // When popover closes, mark all as seen
  const handleOpenChange = useCallback((newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      setLastSeenCount(notifications.length);
    }
  }, [notifications.length]);

  // Auto-dismiss unread badge after 5 seconds of no new notifications
  const prevLenRef = useRef(0);
  useEffect(() => {
    if (notifications.length > prevLenRef.current) {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setLastSeenCount(notifications.length);
      }, 5000);
    }
    prevLenRef.current = notifications.length;
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [notifications.length]);

  const handleNotificationClick = (notification: Notification) => {
    if (notification.fileId) {
      selectFile(notification.fileId);
      setOpen(false);
      setLastSeenCount(notifications.length);
    }
  };

  const hasNotifications = filteredNotifications.length > 0;
  const showBadge = unreadCount > 0;

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 relative"
        >
          <BellIcon className="h-4 w-4" />
          {showBadge && (
            <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center h-4 min-w-4 px-1 rounded-full bg-emerald-500 text-[10px] font-bold text-white animate-in zoom-in-50">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="flex items-center justify-between px-3 py-2 border-b">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <BellIcon className="h-4 w-4 text-emerald-500" />
            Notifications
            {notifications.length > 0 && (
              <span className="text-[10px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.5 rounded-full">
                {notifications.length}
              </span>
            )}
          </h3>
          {notifications.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 text-xs text-muted-foreground hover:text-foreground px-2"
              onClick={() => {
                clearNotifications();
                setLastSeenCount(0);
              }}
            >
              Clear all
            </Button>
          )}
        </div>

        {/* Time Filter Tabs */}
        <div className="flex items-center gap-1 px-2 py-1.5 border-b bg-muted/20">
          <ClockIcon className="h-3 w-3 text-muted-foreground shrink-0" />
          {NOTIFICATION_FILTERS.map((f) => {
            const isActive = timeFilter === f.key;
            const count = filterCounts[f.key];
            return (
              <button
                key={f.key}
                className={cn(
                  "text-[11px] px-2 py-1 rounded-md transition-colors font-medium flex items-center gap-1",
                  isActive
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                )}
                onClick={() => setTimeFilter(f.key)}
              >
                {f.label}
                {count > 0 && (
                  <span
                    className={cn(
                      "text-[9px] min-w-[14px] text-center px-1 rounded-full",
                      isActive
                        ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {count > 99 ? "99+" : count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <ScrollArea className="max-h-72">
          {hasNotifications ? (
            <div className="py-1">
              {filteredNotifications.map((notification) => (
                <button
                  key={notification.id}
                  className={cn(
                    "w-full text-left px-3 py-2 border-l-2 transition-colors hover:bg-accent/50",
                    getNotificationColor(notification.type),
                    notification.fileId && "cursor-pointer"
                  )}
                  onClick={() => handleNotificationClick(notification)}
                  disabled={!notification.fileId}
                >
                  <div className="flex items-start gap-2">
                    <div className="shrink-0 mt-0.5">
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs leading-relaxed text-foreground/90 line-clamp-2">
                        {notification.message}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {getRelativeTime(notification.timestamp)}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="text-center py-6 text-muted-foreground">
              <BellIcon className="h-6 w-6 mx-auto mb-1.5 opacity-30" />
              <p className="text-xs">
                {notifications.length > 0
                  ? "No notifications in this time range"
                  : "No notifications"}
              </p>
              {notifications.length > 0 && timeFilter !== "all" && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-2 h-6 text-[10px] gap-1 text-emerald-500 hover:text-emerald-400 px-2"
                  onClick={() => setTimeFilter("all")}
                >
                  View all notifications
                </Button>
              )}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
