"use client";

import { memo } from "react";
import AppImage from "./AppImage";
import AppIcon from "./AppIcon";

interface AppLogoProps {
  src?: string;
  iconName?: string;
  size?: number;
  className?: string;
  onClick?: () => void;
}

const AppLogo = memo(function AppLogo({
  src,
  iconName,
  size = 32,
  className = "",
  onClick,
}: AppLogoProps) {
  const logo = src ? (
    <AppImage
      src={src}
      alt="Research Canvas"
      width={size}
      height={size}
      priority
      unoptimized={src.endsWith(".svg")}
    />
  ) : iconName ? (
    <AppIcon name={iconName} size={size} />
  ) : (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="40" height="40" rx="10" fill="var(--primary)" />

      <path
        d="M12 11H23L29 17V29H12Z M23 11V17H29"
        stroke="white"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />

      <path
        d="M17 20L24 24M17 20L17 28M17 28L24 24"
        stroke="white"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      <circle cx="17" cy="20" r="1.8" fill="white" />
      <circle cx="24" cy="24" r="1.8" fill="white" />
      <circle cx="17" cy="28" r="1.8" fill="white" />
    </svg>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label="Research Canvas"
        className={`inline-flex shrink-0 items-center transition-opacity hover:opacity-80 ${className}`}
      >
        {logo}
      </button>
    );
  }

  return (
    <span className={`inline-flex shrink-0 items-center ${className}`}>
      {logo}
    </span>
  );
});

export default AppLogo;
