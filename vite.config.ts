import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, CheckSquare, FileText, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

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
import { analyseDocument, deleteDocument, listDocuments } from "@/lib/workspace.functions";

const DOC_TYPES = [
  "Employment contract",
  "HR policy",
  "Meeting minutes",
  "Supplier quote or invoice",
  "Tender or RFQ document",
  "Client email thread",
  "Report",
  "Other",
];

type ActionItem = { task: string; owner: string; due: string };

export const Route = createFileRoute("/_authenticated/documents")({
  head: () => ({
    meta: [
      { title: "Document analysis — Kaya" },
      {
        name: "description",
        content: "Turn contracts, policies and minutes into summaries, action items and risk flags.",
      },
      { property: "og:title", content: "Document analysis — Kaya" },
      {
        property: "og:description",
        content: "Turn contracts, policies and minutes into summaries, action items and risk flags.",
      },
    ],
  }),
  component: DocumentsPage,
});

function DocumentsPage() {
  const queryClient = useQueryClient();
  const analyseFn = useServerFn(analyseDocument);
  const listFn = useServerFn(listDocuments);
  const deleteFn = useServerFn(deleteDocument);

  const [title, setTitle] = useState("");
  const [docType, setDocType] = useState(DOC_TYPES[0]!);
  const [text, setText] = useState("");

  const documents = useQuery({ queryKey: ["documents"], queryFn: () => listFn() });

  const analyse = useMutation({
    mutationFn: () => analyseFn({ data: { title, docType, text } }),
    onSuccess: () => {
      setTitle("");
      setText("");
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      toast.success("Analysis ready");
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Analysis failed. Please try again."),
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["documents"] }),
  });

  const canSubmit = title.trim().length > 0 && text.trim().length >= 40 && !analyse.isPending;

  return (
    <div className="mx-auto max-w-5xl px-6 py-10 md:py-14">
      <p className="rule-label">Document analysis</p>
      <h1 className="mt-3 text-4xl md:text-5xl">Read it once, properly.</h1>
      <p className="mt-3 max-w-xl text-muted-foreground">
        Paste a contract, policy, set of minutes or supplier quote. Kaya returns a plain-English
        summary, the actions with owners, and the risks worth raising.
      </p>

      <div className="paper-card mt-9 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="doc-title">Document name</Label>
            <Input
              id="doc-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Supplier agreement — Molefe Logistics"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="doc-type">Document type</Label>
            <Select value={docType} onValueChange={setDocType}>
              <SelectTrigger id="doc-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DOC_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <Label htmlFor="doc-text">Document text</Label>
          <Textarea
            id="doc-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={12}
            placeholder="Paste the document text here…"
          />
          <p className="text-xs text-muted-foreground">
            Remove ID numbers, banking and medical details before pasting where you can — Kaya only
            needs the substance.
          </p>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <Button onClick={() => analyse.mutate()} disabled={!canSubmit}>
            {analyse.isPending ? <Spinner /> : <FileText className="size-4" />}
            {analyse.isPending ? "Analysing…" : "Analyse document"}
          </Button>
          <span className="text-xs text-muted-foreground">
            {text.trim().length < 40 ? "Add at least a paragraph of text." : `${text.length} characters`}
          </span>
        </div>
      </div>

      <div className="mt-12 space-y-5">
        <h2 className="text-2xl">Analysed documents</h2>
        {documents.data?.length === 0 && (
          <p className="text-sm text-muted-foreground">Nothing analysed yet.</p>
        )}
        {documents.data?.map((doc) => {
          const actions = (doc.action_items ?? []) as unknown as ActionItem[];
          const keyPoints = (doc.key_points ?? []) as unknown as string[];
          const risks = (doc.risks ?? []) as unknown as string[];
          return (
            <article key={doc.id} className="paper-card p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="rule-label">
                    {doc.doc_type} · {doc.sentiment}
                  </p>
                  <h3 className="mt-2 text-2xl">{doc.title}</h3>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Delete document"
                  onClick={() => remove.mutate(doc.id)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>

              <p className="mt-4 text-sm leading-relaxed">{doc.summary}</p>

              {keyPoints.length > 0 && (
                <div className="mt-5">
                  <p className="rule-label">Key points</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                    {keyPoints.map((point, i) => (
                      <li key={i}>{point}</li>
                    ))}
                  </ul>
                </div>
              )}

              {actions.length > 0 && (
                <div className="mt-5">
                  <p className="rule-label">Action items</p>
                  <ul className="mt-2 space-y-2">
                    {actions.map((action, i) => (
                      <li key={i} className="flex gap-2 text-sm">
                        <CheckSquare className="mt-0.5 size-4 shrink-0 text-primary" />
                        <span>
                          {action.task}
                          <span className="text-muted-foreground">
                            {" "}
                            — {action.owner} · {action.due}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {risks.length > 0 && (
                <div className="mt-5">
                  <p className="rule-label">Risks to check</p>
                  <ul className="mt-2 space-y-2">
                    {risks.map((risk, i) => (
                      <li key={i} className="flex gap-2 text-sm">
                        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-primary" />
                        <span>{risk}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="mt-5 text-xs text-muted-foreground">
                AI-generated analysis. Confirm obligations, dates and figures against the original
                document before acting.
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
