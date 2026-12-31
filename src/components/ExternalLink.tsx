import type { ReactNode } from "react";
import { ExternalLinkIcon } from "./Icons";

export function ExternalLink({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      {children}
      <ExternalLinkIcon size={13} className="external-icon" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
