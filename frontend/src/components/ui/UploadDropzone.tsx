import { UploadCloud } from "lucide-react";

type UploadDropzoneProps = {
  label: string;
  detail: string;
  accept?: string;
  disabled?: boolean;
  onFileSelected?: (file: File) => void;
};

export function UploadDropzone({
  label,
  detail,
  accept,
  disabled = false,
  onFileSelected,
}: UploadDropzoneProps) {
  return (
    <label
      className="grid min-h-36 w-full cursor-pointer place-items-center rounded-lg border border-dashed border-[var(--stroke-strong)] bg-[var(--surface-muted)] p-5 text-center transition hover:border-[var(--accent)] hover:bg-[var(--surface-hover)] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--focus-ring)]"
      onDragOver={(event) => {
        event.preventDefault();
      }}
      onDrop={(event) => {
        event.preventDefault();
        const file = event.dataTransfer.files.item(0);
        if (file && !disabled) {
          onFileSelected?.(file);
        }
      }}
    >
      <input
        accept={accept}
        className="sr-only"
        disabled={disabled}
        onChange={(event) => {
          const file = event.currentTarget.files?.item(0);
          if (file) {
            onFileSelected?.(file);
            event.currentTarget.value = "";
          }
        }}
        type="file"
      />
      <span className="grid justify-items-center gap-3">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent-muted)] text-[var(--accent-soft)]">
          <UploadCloud size={20} strokeWidth={2.2} />
        </span>
        <span className="grid gap-1">
          <span className="text-sm font-semibold text-[var(--text-primary)]">{label}</span>
          <span className="text-xs text-[var(--text-muted)]">{detail}</span>
        </span>
      </span>
    </label>
  );
}
