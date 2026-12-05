import type { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "quiet";
};

const VARIANTS = {
  primary:
    "bg-primary text-primary-foreground font-bold shadow-soft hover:brightness-[0.97] active:translate-y-px disabled:opacity-50",
  secondary:
    "border-2 border-foreground/25 bg-card text-foreground font-bold hover:border-brand-deep hover:text-brand-deep",
  quiet: "bg-transparent font-semibold text-brand-deep underline-offset-4 hover:underline",
};

export function Button({ variant = "primary", className = "", type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-2 text-base transition-[background-color,border-color,color,transform] duration-200 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}