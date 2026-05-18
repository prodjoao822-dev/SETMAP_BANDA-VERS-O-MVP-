import logo from "@/assets/setmap-logo.png";

export function Logo({ className = "h-8 w-auto" }: { className?: string }) {
  return <img src={logo} alt="Setmap Band" className={className} />;
}

export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <div className={`relative ${className} rounded-lg overflow-hidden bg-gradient-brand grid place-items-center`}>
      <div className="flex items-end gap-[2px] h-1/2">
        <span className="w-[3px] h-1/2 bg-white/90 rounded-sm" />
        <span className="w-[3px] h-3/4 bg-white/90 rounded-sm" />
        <span className="w-[3px] h-full bg-white/90 rounded-sm" />
      </div>
    </div>
  );
}