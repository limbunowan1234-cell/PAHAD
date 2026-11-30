import Image from "next/image";
import Link from "next/link";

/** A small PAHAD emblem linking home, for module pages (FRAME, TATWA, Events) that have no main header. */
export function HomeMark({ className, dark = false }: { className?: string; dark?: boolean }) {
  return (
    <Link href="/" aria-label="PAHAD home" title="PAHAD home" className={className}
      style={{ display: "inline-flex", alignItems: "center", gap: 8, flexShrink: 0, textDecoration: "none", color: dark ? "#fff" : "#12323a", fontWeight: 700, fontSize: "0.85rem", letterSpacing: "0.06em" }}>
      <Image src="/images/emblem.png" alt="" width={30} height={30} style={{ borderRadius: "50%" }} />
      <span className="hidden sm:inline" style={{ opacity: 0.85 }}>PAHAD</span>
    </Link>
  );
}
