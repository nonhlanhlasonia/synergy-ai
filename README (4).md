import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Copy, PenLine, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Streamdown } from "streamdown";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/ui/spinner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { composeContent, deleteDraft, listDrafts } from "@/lib/workspace.functions";

const CONTENT_TYPES = [
  "Internal email",
  "Client email",
  "Office notice",
  "HR memo",
  "Meeting agenda",
  "Meeting minutes",
  "Supplier letter",
  "LinkedIn post",
  "Job advertisement",
];

const TONES = ["Warm and professional", "Direct and brief", "Formal", "Encouraging", "Firm"];

export const Route = createFileRoute("/_authenticated/compose")({
  head: () => ({
    meta: [
      { title: "Content studio — Kaya" },
      {
        name: "description",
        content: "Draft notices, emails, memos and minutes in South African English.",
      },
      { property: "og:title", content: "Content studio — Kaya" },
      {
        property: "og:description",
        content: "Draft notices, emails, memos and minutes in South African English.",
      },
    ],
  }),
  component: ComposePage,
});

function ComposePage() {
  const queryClient = useQueryClient();
  const composeFn = useServerFn(composeContent);
  const listFn = useServerFn(listDrafts);
  const deleteFn = useServerFn(deleteDraft);

  const [contentType, setContentType] = useState(CONTENT_TYPES[0]!);
  const [tone, setTone] = useState(TONES[0]!);
  const [audience, setAudience] = useState("");
  const [brief, setBrief] = useState("");

  const drafts = useQuery({ queryKey: ["drafts"], queryFn: () => listFn() });

  const compose = useMutation({
    mutationFn: () => composeFn({ data: { contentType, tone, audience, brief } }),
    onSuccess: () => {
      setBrief("");
      queryClient.invalidateQueries({ queryKey: ["drafts"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      toast.success("Draft ready");
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Couldn't write that draft."),
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["drafts"] }),
  });

  return (
    <div className="mx-auto max-w-5xl px-6 py-10 md:py-14">
      <p className="rule-label">Content studio</p>
      <h1 className="mt-3 text-4xl md:text-5xl">Say it once, say it well.</h1>
      <p className="mt-3 max-w-xl text-muted-foreground">
        Describe the situation in a sentence or two. Kaya writes the finished piece in South African
        English, with placeholders wherever it would otherwise have to guess.
      </p>

      <div className="paper-card mt-9 p-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="content-type">Format</Label>
            <Select value={contentType} onValueChange={setContentType}>
              <SelectTrigger id="content-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CONTENT_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="tone">Tone</Label>
            <Select value={tone} onValueChange={setTone}>
              <SelectTrigger id="tone">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TONES.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="audience">Audience</Label>
            <Input
              id="audience"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              placeholder="All staff, Gauteng office"
            />
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <Label htmlFor="brief">What needs saying?</Label>
          <Textarea
            id="brief"
            value={brief}
            onChange={(e) => setBrief(e.target.value)}
            rows={6}
            placeholder="Load-shedding stage 4 from Monday. Office runs on generator until 14:00, then everyone works from home. IT support on the usual number."
          />
        </div>

        <Button
          className="mt-5"
          onClick={() => compose.mutate()}
          disabled={brief.trim().length < 10 || compose.isPending}
        >
          {compose.isPending ? <Spinner /> : <PenLine className="size-4" />}
          {compose.isPending ? "Writing…" : "Write the draft"}
        </Button>
      </div>

      <div className="mt-12 space-y-5">
        <h2 className="text-2xl">Your drafts</h2>
        {drafts.data?.length === 0 && (
          <p className="text-sm text-muted-foreground">Nothing drafted yet.</p>
        )}
        {drafts.data?.map((draft) => (
          <article key={draft.id} className="paper-card p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="rule-label">
                  {draft.content_type} · {draft.tone}
                  {draft.audience ? ` · ${draft.audience}` : ""}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">{draft.brief}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Copy draft"
                  onClick={() => {
                    void navigator.clipboard.writeText(draft.output);
                    toast.success("Copied to clipboard");
                  }}
                >
                  <Copy className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Delete draft"
                  onClick={() => remove.mutate(draft.id)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>

            <div className="mt-5 border-t border-border pt-5 text-sm leading-relaxed [&_h1]:text-xl [&_h2]:text-lg [&_li]:my-1 [&_p]:my-3 [&_ul]:list-disc [&_ul]:pl-5">
              <Streamdown>{draft.output}</Streamdown>
            </div>

            <p className="mt-5 text-xs text-muted-foreground">
              AI-generated draft. Replace every [placeholder] and check facts, figures and names
              before sending.
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
