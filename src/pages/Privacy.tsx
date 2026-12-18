import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import policy from "@/content/privacy-policy.md?raw";

// Public page (no login needed): linked from sign-up and Settings.
// The text lives in src/content/privacy-policy.md so it can be updated without touching code.
export default function Privacy() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-5 py-6">
        <Button variant="ghost" size="sm" className="mb-4 -ml-2" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/"))}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Button>
        <article
          className="text-sm leading-relaxed text-foreground space-y-4
            [&_h1]:text-2xl [&_h1]:font-heading [&_h1]:font-bold [&_h1]:text-primary
            [&_h2]:text-lg [&_h2]:font-heading [&_h2]:font-semibold [&_h2]:pt-4
            [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-1
            [&_strong]:text-foreground [&_a]:text-primary [&_a]:underline
            [&_table]:w-full [&_table]:text-xs [&_table]:border-collapse [&_table]:block [&_table]:overflow-x-auto
            [&_th]:text-left [&_th]:font-semibold [&_th]:p-2 [&_th]:border-b [&_th]:border-border
            [&_td]:p-2 [&_td]:align-top [&_td]:border-b [&_td]:border-border/50"
        >
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{policy}</ReactMarkdown>
        </article>
      </div>
    </div>
  );
}
