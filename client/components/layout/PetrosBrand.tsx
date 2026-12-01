import Link from "next/link";
import { Boxes } from "lucide-react";

export default function PetrosBrand({ light = false }: { light?: boolean }) {
  return (
    <Link href="/login" className={`inline-flex w-fit items-center gap-2.5 rounded-lg ${light ? "text-white" : "text-[var(--brand-deep)]"}`}>
      <span className={`grid size-9 place-items-center rounded-[10px] ${light ? "bg-[var(--brand-mint)] text-[var(--brand-deep)]" : "bg-[var(--brand-deep)] text-[var(--brand-mint)]"}`}>
        <Boxes className="size-5" aria-hidden="true" />
      </span>
      <span className="text-lg font-bold tracking-[-0.04em]">PETROS</span>
    </Link>
  );
}
