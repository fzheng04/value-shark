import type { SVGProps } from 'react'
import type { Shape, TeamCode } from '../api/types'
import { LOGO, portraitFace } from '../mock/art'

type SvgProps = SVGProps<SVGSVGElement>

export function Picture({ shapes, ...props }: SvgProps & { shapes: Shape[] }) {
  return (
    <svg aria-hidden={props.role ? undefined : true} {...props}>
      {shapes.map((s, i) => (
        <path key={i} d={s.d} fill={s.f} stroke={s.s} strokeWidth={s.w} transform={s.t || undefined} />
      ))}
    </svg>
  )
}

export function TeamLogo({ team, size }: { team: TeamCode; size: number }) {
  return <Picture shapes={LOGO[team]} viewBox="0 0 32 32" className="logo" width={size} height={size} />
}

export function Face({ look, size }: { look: number; size: number }) {
  return <Picture shapes={portraitFace(look)} viewBox="0 0 80 80" className="logo" width={size} height={size} />
}
