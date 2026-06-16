import {
  ArrowLeftRight,
  BadgeDollarSign,
  Bike,
  Car,
  CircleDollarSign,
  Coffee,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  Landmark,
  ParkingCircle,
  Phone,
  Pill,
  Plane,
  Repeat,
  Repeat2,
  Scissors,
  ShieldPlus,
  Shirt,
  ShoppingBag,
  ShoppingBasket,
  Sofa,
  Tag,
  Ticket,
  Train,
  Utensils,
  Users,
  type LucideIcon,
} from "lucide-react";

import { cn } from "../../lib/cn";

type CategoryBadgeProps = {
  name: string;
  icon?: string | null;
  color?: string | null;
  muted?: boolean;
  className?: string;
};

const iconMap: Record<string, LucideIcon> = {
  "arrow-left-right": ArrowLeftRight,
  "badge-dollar-sign": BadgeDollarSign,
  bike: Bike,
  car: Car,
  "circle-dollar-sign": CircleDollarSign,
  coffee: Coffee,
  "graduation-cap": GraduationCap,
  "heart-pulse": HeartPulse,
  home: Home,
  landmark: Landmark,
  laptop: Laptop,
  "parking-circle": ParkingCircle,
  phone: Phone,
  pill: Pill,
  plane: Plane,
  repeat: Repeat,
  "repeat-2": Repeat2,
  scissors: Scissors,
  "shield-plus": ShieldPlus,
  shirt: Shirt,
  "shopping-bag": ShoppingBag,
  "shopping-basket": ShoppingBasket,
  sofa: Sofa,
  tag: Tag,
  ticket: Ticket,
  train: Train,
  utensils: Utensils,
  users: Users,
};

export function CategoryBadge({
  name,
  icon,
  color,
  muted = false,
  className,
}: CategoryBadgeProps) {
  const Icon = icon ? (iconMap[icon] ?? Tag) : Tag;
  const resolvedColor = ensureReadableColor(color ?? "#7f879d");

  return (
    <span
      className={cn(
        "inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold",
        muted && "opacity-75",
        className,
      )}
      style={{
        backgroundColor: `${resolvedColor}24`,
        borderColor: `${resolvedColor}55`,
        color: muted ? "var(--text-secondary)" : resolvedColor,
      }}
    >
      <Icon className="shrink-0" size={13} strokeWidth={2.3} />
      <span className="truncate">{name}</span>
    </span>
  );
}

function ensureReadableColor(hexColor: string) {
  const rgb = parseHexColor(hexColor);

  if (!rgb) {
    return "#8fa3ff";
  }

  let readable = rgb;

  while (relativeLuminance(readable) < 0.38) {
    readable = mix(readable, { r: 255, g: 255, b: 255 }, 0.18);
  }

  return toHex(readable);
}

function parseHexColor(value: string) {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(value.trim());

  if (!match) {
    return null;
  }

  return {
    r: Number.parseInt(match[1], 16),
    g: Number.parseInt(match[2], 16),
    b: Number.parseInt(match[3], 16),
  };
}

function relativeLuminance(color: { r: number; g: number; b: number }) {
  const [r, g, b] = [color.r, color.g, color.b].map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function mix(
  color: { r: number; g: number; b: number },
  target: { r: number; g: number; b: number },
  amount: number,
) {
  return {
    r: Math.round(color.r + (target.r - color.r) * amount),
    g: Math.round(color.g + (target.g - color.g) * amount),
    b: Math.round(color.b + (target.b - color.b) * amount),
  };
}

function toHex(color: { r: number; g: number; b: number }) {
  return `#${[color.r, color.g, color.b]
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`;
}
