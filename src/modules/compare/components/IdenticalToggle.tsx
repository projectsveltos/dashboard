import { useTranslation } from "react-i18next";

type IdenticalToggleProps = {
  // Number of identical items of the section
  count: number;
  // Name of the items, already translated: "profiles", "Helm releases"
  what: string;
  show: boolean;
  onToggle: () => void;
};

// IdenticalToggle is the footer of a section: how many items are the same on both clusters, and a button
// to list them. Nothing is shown when there is no identical item.
export const IdenticalToggle = ({
  count,
  what,
  show,
  onToggle,
}: IdenticalToggleProps) => {
  const { t } = useTranslation();
  if (count === 0) {
    return null;
  }
  return (
    <span>
      {show
        ? t("compare.identical_shown", { count, what })
        : t("compare.identical_hidden", { count, what })}{" "}
      <button
        type="button"
        className="text-primary underline underline-offset-2"
        onClick={onToggle}
      >
        {show ? t("compare.hide_identical") : t("compare.show_identical")}
      </button>
    </span>
  );
};
