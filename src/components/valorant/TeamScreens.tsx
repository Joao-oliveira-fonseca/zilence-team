import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/common/Page";
import { useI18n } from "@/i18n";
import { AddButton, Choice, DraftDialog, Field, PlayerChoice, Subviews } from "./shared";

export function NotesScreen() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return <><div className="flex flex-wrap gap-3"><AddButton label="val.addNote" onClick={() => setOpen(true)} /><Input className="sm:max-w-xs" aria-label={t("notes.search")} placeholder={t("notes.search")} /></div><EmptyState text={t("val.noRecords")} /><DraftDialog title={t("val.addNote")} open={open} onOpenChange={setOpen}><PlayerChoice /><Field label="notes.title"><Input /></Field><Field label="notes.content"><Textarea rows={6} /></Field><Choice label="vis.level" options={[{ value: "private", label: t("val.private") }, { value: "player", label: t("val.shared") }]} /><div className="grid gap-4 sm:grid-cols-2"><Field label="ops.createdAt"><Input disabled value="—" /></Field><Field label="vis.coach"><Input disabled value="—" /></Field></div></DraftDialog></>;
}

export function VisibilityScreen() {
  const { t } = useI18n();
  return <><Choice label="vis.category" options={[{ value: "all", label: t("common.all") }, { value: "evaluations", label: t("val.evaluations") }, { value: "agents", label: t("val.pool") }, { value: "notes", label: t("val.notes") }, { value: "events", label: t("val.calendar") }]} /><div className="mt-5 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b border-border text-xs text-muted-foreground"><tr>{(["vis.content", "vis.category", "vis.player.col", "vis.level", "vis.updated"] as const).map((key) => <th key={key} className="whitespace-nowrap px-3 py-3 font-medium">{t(key)}</th>)}</tr></thead><tbody><tr><td colSpan={5}><EmptyState text={t("val.noRecords")} /></td></tr></tbody></table></div></>;
}

export function TeamScreen() {
  const { t } = useI18n();
  return <Subviews items={[
    { id: "identity", label: "team.identity", content: <TeamSettings /> },
    { id: "members", label: "team.membersAndPermissions", content: <EmptyState text={t("val.memberAccess")} /> },
    { id: "audit", label: "team.audit", content: <EmptyState text={t("val.noRecords")} /> },
  ]} />;
}

export function TeamSettings() {
  const { t } = useI18n();
  return <form className="max-w-2xl space-y-5" onSubmit={(event) => event.preventDefault()}><div className="grid gap-4 sm:grid-cols-2"><Field label="team.name"><Input defaultValue="ZILENCE" /></Field><Field label="team.game"><Input value="VALORANT" disabled /></Field></div><Field label="team.slogan"><Input defaultValue="BUILT TO COMPETE." /></Field><Field label="team.logoUrl"><Input type="url" /></Field><Field label="team.about"><Textarea rows={5} /></Field><Button disabled type="submit">{t("common.save")}</Button></form>;
}