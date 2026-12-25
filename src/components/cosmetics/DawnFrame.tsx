import "./dawn.css";

export function DawnFrame({ active }: { active: boolean }) {
  return (
    <span aria-hidden className="dawn-frame" data-motion={active}>
      <img alt="" src="/collections/dawn/crown.svg" />
      <i />
    </span>
  );
}
