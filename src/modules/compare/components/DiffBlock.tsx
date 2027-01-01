import { useTranslation } from "react-i18next";

import { DiffLineKind, parseDiff } from "@/utils/compareClusters";

const LINE_CLASSES: Record<DiffLineKind, string> = {
  added: "bg-green-500/15 text-green-700 dark:text-green-300",
  removed: "bg-red-500/15 text-red-700 dark:text-red-300",
  hunk: "text-muted-foreground",
  context: "",
};

type DiffBlockProps = {
  diff: string;
  truncated?: boolean;
};

// DiffBlock shows a unified diff of two ConfigMaps, with the added and removed lines coloured. It is
// folded, so a long diff does not push the rest of the page down.
export const DiffBlock = ({ diff, truncated }: DiffBlockProps) => {
  const { t } = useTranslation();
  return (
    <details className="mt-2">
      <summary className="cursor-pointer text-xs text-primary">
        {t("compare.show_diff")}
      </summary>
      <pre className="mt-2 overflow-x-auto rounded-md border bg-muted/30 py-1 font-mono text-xs">
        {parseDiff(diff).map((line, index) => (
          <div
            key={index}
            className={`whitespace-pre px-3 ${LINE_CLASSES[line.kind]}`}
          >
            {line.text || " "}
          </div>
        ))}
      </pre>
      {truncated && (
        <p className="mt-1 text-xs text-muted-foreground">
          {t("compare.diff_truncated")}
        </p>
      )}
    </details>
  );
};
