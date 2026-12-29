"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useEffect } from "react";

export default function ShowroomMenu() {
  const path = usePathname();
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    panel.current?.hidePopover?.();
  }, [path]);
  if (path !== "/") return null;
  return (
    <>
      <button
        type="button"
        className="menu-trigger"
        popoverTarget="showroom-menu"
        aria-label="Menu"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path d="M1 5h18M1 10h18M1 15h18" />
        </svg>
      </button>
      <nav
        id="showroom-menu"
        popover="auto"
        ref={panel}
        aria-label="Mobile navigation"
        onClick={() => panel.current?.hidePopover()}
      >
        <Link href="/collections">Collections</Link>
        <Link href="/about">About</Link>
        <Link href="/contact">Contact</Link>
      </nav>
    </>
  );
}
