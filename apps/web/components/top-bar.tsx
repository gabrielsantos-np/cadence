"use client";

import { BookOpen, MessagesSquare, MoreHorizontal, PanelLeftOpen } from "lucide-react";
import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@repo/ui/components/ui/tabs";
import { Button } from "@repo/ui/components/ui/button";

export function TopBar({
  title,
  sidebarOpen,
  onExpand,
}: {
  title: string;
  sidebarOpen: boolean;
  onExpand: () => void;
}) {
  return (
    <header className="shrink-0 border-b border-line bg-white">
      <div className="flex items-center justify-center px-5 pb-3 pt-4">
        <Tabs defaultValue="chat">
          <TabsList>
            <TabsTrigger value="chat">
              <MessagesSquare className="size-4" />
              Chat
            </TabsTrigger>
            <TabsTrigger value="library">
              <BookOpen className="size-4" />
              Library
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="flex items-center gap-3 px-5 pb-3">
        {!sidebarOpen && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onExpand}
            aria-label="Expand sidebar"
            className="text-faint hover:text-ink"
          >
            <PanelLeftOpen className="size-[18px]" />
          </Button>
        )}
        <h1 className="flex-1 truncate text-center text-[15.5px] font-bold text-navy-800">
          {title}
        </h1>
        <Button
          variant="outline"
          size="icon"
          aria-label="Conversation options"
          className="shrink-0 rounded-full border-line text-faint hover:text-ink"
        >
          <MoreHorizontal className="size-[18px]" />
        </Button>
      </div>
    </header>
  );
}
