interface ButtonProps {
  label: string;
  variant?: "primary" | "secondary" | "success" | "danger" | "warning";
  type?: "button" | "submit";
  size?: "sm" | "md";
  disabled?: boolean;
  onClick?: () => void;
}

export function Button({
  label,
  variant = "primary",
  type = "button",
  size = "md",
  disabled,
  onClick,
}: ButtonProps) {
  const tamanho = size === "sm" ? " btn-sm" : "";
  return (
    <button
      type={type}
      className={`btn btn-${variant}${tamanho}`}
      disabled={disabled}
      onClick={onClick}
    >
      {label}
    </button>
  );
}