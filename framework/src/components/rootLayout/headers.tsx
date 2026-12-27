export function SectionHeader({
  icon = "♛",
  eyebrow = "Competitive Rankings",
  badgeText = "Global",
  title = "Leaderboard",
  subtitle = "Rise through the ranks. Prove your power.",
  buttonText = "",
  className = "",
}) {
  return (
    <header
      className={`relative flex flex-col sm:flex-row justify-between gap-5 ${className}`}
    >
      <div className="flex items-center gap-4">
        {icon && <HeaderIcon icon={icon} />}
        <div>
          {(eyebrow || badgeText) && (
            <div className="flex items-center gap-2 mb-1">
              {eyebrow && (
                <span className="text-[9px] font-bold uppercase tracking-[0.25em] text-gold">
                  {eyebrow}
                </span>
              )}
              {eyebrow && badgeText && (
                <span className="w-1 h-1 rounded-full bg-gold/60" />
              )}
              {badgeText && (
                <span className="text-[9px] uppercase tracking-widest text-muted-foreground">
                  {badgeText}
                </span>
              )}
            </div>
          )}

          <h2 className="font-display font-bold text-3xl sm:text-4xl text-foreground">
            {title}
          </h2>

          {subtitle && (
            <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
          )}
        </div>
      </div>
      {buttonText != "" && buttonText != undefined&& (
        <button
          type="button"
          className="self-start sm:self-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gold/30 text-gold text-xs font-bold tracking-wider uppercase bg-gold/[0.07] shadow-[0_0_20px_rgba(245,164,30,0.08)] transition-all hover:bg-gold/15 hover:border-gold/50 h-[50%] self-center"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-gold shadow-[0_0_8px_rgba(245,164,30,0.9)]" />
          {buttonText}
        </button>
      )}
    </header>
  );
}



export function HeaderIcon({icon}:{icon : string}) {
    return (
            <div className="w-12 h-12 flex items-center justify-center rounded-2xl border border-gold/20 bg-gold/10 shadow-[0_0_25px_rgba(245,164,30,0.08)]">
                <span className="text-2xl">{icon}</span>
            </div>
    );
}
