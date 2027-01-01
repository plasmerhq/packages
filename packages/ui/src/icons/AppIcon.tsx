import { useId, type SVGProps } from "react";

export type AppIconName =
  | "mail"
  | "calendar"
  | "notes"
  | "files"
  | "vault"
  | "plaza"
  | "settings"
  | "shield"
  | "move";

export interface AppIconProps extends SVGProps<SVGSVGElement> {
  name: AppIconName;
  size?: number;
  title?: string;
}

const paths: Record<AppIconName, string> = {
  mail: "M5 7h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Zm0 1.5 7 5 7-5",
  calendar: "M7 3v3M17 3v3M4 9h16M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z",
  notes: "M7 4h7l4 4v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm7 0v4h4M8 13h8M8 17h6",
  files: "M4 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Z",
  vault: "M7 10V8a5 5 0 0 1 10 0v2m-9 0h8a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2Zm4 3v2",
  plaza: "M12 3 13.8 8.2 19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Zm6 10 .9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1L15 16l2.1-.9.9-2.1Z",
  settings: "M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm8 3.5-.9-.5.2-1.2-1.3-2.2-1.2.4-1-.8V6.5h-2.6l-.3 1.2-1 .8-1.2-.4L8.4 10l.2 1.2-.9.5v1.6l.9.5-.2 1.2 1.3 2.2 1.2-.4 1 .8.3 1.2h2.6l.3-1.2 1-.8 1.2.4 1.3-2.2-.2-1.2.9-.5Z",
  shield: "M12 3 20 6v5c0 5.25-3.4 8.9-8 10-4.6-1.1-8-4.75-8-10V6l8-3Zm-3 8 2 2 4-5",
  move: "M7 7h10v10H7V7Zm-3 5h3m10 0h3M12 4v3m0 10v3",
};

export function AppIcon({ name, size = 24, title, className, ...props }: AppIconProps) {
  const rawId = useId();
  const gradId = `plasmer-icon-grad-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const clipId = `plasmer-icon-clip-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role={title ? "img" : "presentation"}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      <defs>
        <linearGradient id={gradId} x1="4" y1="4" x2="20" y2="20" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--plasmer-accent)" />
          <stop offset="1" stopColor="var(--plasmer-accent-2)" />
        </linearGradient>
        <clipPath id={clipId}>
          <rect x="2" y="2" width="20" height="20" rx="6" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect x="2" y="2" width="20" height="20" rx="6" fill={`url(#${gradId})`} fillOpacity="0.12" />
        <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" stroke={`url(#${gradId})`} strokeOpacity="0.45" />
        <path
          d={paths[name]}
          stroke={`url(#${gradId})`}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
