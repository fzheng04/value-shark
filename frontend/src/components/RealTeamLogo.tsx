// Full-colour team logos: the one exception to the design system's colours.
const LOGOS = import.meta.glob<string>('../assets/logos/*.png', { eager: true, query: '?url', import: 'default' })

/** Files are named by ESPN's abbreviations. Unknown teams keep an empty space of the same size. */
export function RealTeamLogo({ abbreviation, size }: { abbreviation: string; size: number }) {
  const src = LOGOS[`../assets/logos/${abbreviation.toLowerCase()}.png`]
  return src
    ? <img className="logo" src={src} alt="" width={size} height={size} />
    : <span className="logo" style={{ width: size, height: size }} />
}
