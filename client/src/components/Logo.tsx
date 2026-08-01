// A custom mark: a house divided into two rooms — "room share".
export default function Logo({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3.5 11 L12 4 L20.5 11" />
      <path d="M5.5 10.5 V20 H18.5 V10.5" />
      <path d="M12 20 V10.5" />
      <path d="M8.6 20 V15.5 H10.4 V20" />
    </svg>
  );
}
