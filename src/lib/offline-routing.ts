"use client";

import { useParams, usePathname } from "next/navigation";

export function useEditorRouteId(section: "quotes" | "invoices") {
  const params = useParams<{ id: string }>();
  const pathname = usePathname();
  const [currentSection, currentId] = pathname.split("/").filter(Boolean);

  return currentSection === section && currentId
    ? decodeURIComponent(currentId)
    : params.id;
}

export function navigateToEditor(
  router: { push: (href: string) => void },
  href: string
) {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    window.location.assign(href);
    return;
  }

  router.push(href);
}
