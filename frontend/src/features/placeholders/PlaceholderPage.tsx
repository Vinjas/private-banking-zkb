import { Surface } from "../../components/ui/Surface";

type PlaceholderPageProps = {
  title: string;
  detail: string;
};

export function PlaceholderPage({ title, detail }: PlaceholderPageProps) {
  return (
    <Surface className="grid min-h-72 content-center justify-items-center gap-2 text-center">
      <p className="text-lg font-semibold text-[var(--text-primary)]">{title}</p>
      <p className="max-w-md text-sm text-[var(--text-secondary)]">{detail}</p>
    </Surface>
  );
}
