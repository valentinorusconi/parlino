import type { ReactNode } from 'react'
import type { Language } from './lang'

const star = 'M30 4 Q32 0 34 4 L42 20 L59 22 Q64 23 60 27 L48 39 L51 56 Q52 61 47 59 L32 51 L17 59 Q12 61 13 56 L16 39 L4 27 Q0 23 5 22 L22 20Z'

const icons = {
  home: <>
    <path fill="#ef8b27" d="M10 28 32 9l22 19v24q0 7-7 7H17q-7 0-7-7Z"/>
    <path fill="#ffc13b" d="M10 28 32 9l22 19v20q0 7-7 7H17q-7 0-7-7Z"/>
    <path fill="#ffe676" d="M10 33 32 16v39H17q-7 0-7-7Z"/>
    <path stroke="#e85023" strokeWidth="10" d="M6 32 29 11q3-3 6 0l23 21" fill="none"/>
    <path stroke="#ff7041" strokeWidth="10" d="M6 28 29 7q3-3 6 0l23 21" fill="none"/>
    <path fill="#ac592d" d="M24 59V43a8 8 0 0 1 16 0v16Z"/><path fill="#d67a36" d="M28 59V45a6 6 0 0 1 12 0v14Z"/>
    <path d="m12 22 10-9" stroke="#ffa37a" strokeWidth="4"/>
  </>,
  practice: <g transform="rotate(-36 32 32)">
    <rect x="2" y="27" width="60" height="11" fill="#148bd6" rx="4"/><rect x="2" y="25" width="60" height="8" rx="3" fill="#65d9ff"/>
    {[6,44].map(x => <g key={x}>
      <rect x={x} y="13" width="14" height="38" rx="5" fill="#1177ce"/>
      <rect x={x} y="11" width="14" height="35" rx="5" fill="#29aff5"/>
      <rect x={x+3} y="14" width="5" height="17" rx="2.5" fill="#86e3ff"/>
    </g>)}
  </g>,
  cup: <>
    <path d="M19 13H6c0 16 7 21 18 21m21-21h13c0 16-7 21-18 21" stroke="#f99818" strokeWidth="6" fill="none"/>
    <path d="M27 30h10v13l7 7H20l7-7Z" fill="#ed9116"/>
    <rect x="15" y="49" width="34" height="12" rx="4" fill="#995034"/><rect x="20" y="46" width="24" height="10" rx="3" fill="#c97d3f"/>
    <path d="M14 8q0-4 5-4h26q5 0 5 4v12c0 28-36 28-36 0Z" fill="#ffb80b"/>
    <path d="M14 9q0-5 4-5h23v16c0 21-27 21-27 0Z" fill="#ffdc41"/>
    <path d="M20 11v8" stroke="#fff8af" strokeWidth="5"/><rect x="24" y="51" width="16" height="7" rx="2" fill="#ffda47"/>
    <path d={star} transform="translate(23 11) scale(.32)" fill="#fff9c1"/>
  </>,
  target: <>
    <circle cx="29" cy="35" r="27" fill="#d94349"/><circle cx="29" cy="32" r="27" fill="#ff6166"/>
    <circle cx="29" cy="32" r="19" fill="white"/><circle cx="29" cy="32" r="11" fill="#ff5459"/>
    <path d="m30 32 21-21" stroke="#197db9" strokeWidth="6"/><path fill="#24b8ff" d="m43 19 1-9 11-9v8h8L52 20Z"/>
  </>,
  shop: <>
    <rect x="7" y="22" width="50" height="36" rx="6" fill="#ffac27"/><path d="M12 31h40v21H12z" fill="#ffdd77"/>
    <path d="M34 34h15v24H34Z" fill="#ab623a"/><rect x="14" y="34" width="15" height="15" rx="2" fill="#64cef8"/>
    <path stroke="#c4f2ff" strokeWidth="3" d="m19 44 6-6"/>
    <path d="M11 10q1-4 6-4h30q5 0 6 4l8 13H3Z" fill="#ff785a"/>
    <path fill="#fff4dd" d="m21 6-6 17h12l2-17Zm14 0 2 17h12L43 6Z"/>
    {[2,14,26,38,50].map((x,i)=><path key={x} fill={i%2?'#ffe2c3':'#f0473d'} d={`M${x} 22h12v4a6 6 0 0 1-12 0Z`}/>)}
  </>,
  profile: <>
    <circle cx="32" cy="32" r="30" fill="#55c9fb"/>
    <path d="M11 54q5-13 21-13t21 13a30 30 0 0 1-42 0" fill="#118dce"/>
    <path fill="#ef9754" d="M24 34h16v9a8 8 0 0 1-16 0Z"/>
    <rect x="13" y="10" width="38" height="35" rx="17" fill="#ffc07a"/>
    <path fill="#94482d" d="M13 32Q6 19 17 10C28 0 40 8 47 6c-1 4-2 6-3 6 10 1 11 14 7 20q-2-11-10-12c-6 7-23-2-28 12"/>
    <path stroke="#69301d" strokeWidth="3.5" d="M24 29v2m16-2v2M28 37q4 4 8 0"/>
  </>,
  more: <>
    <rect x="5" y="10" width="54" height="43" rx="15" fill="#94a5af"/><rect x="5" y="7" width="54" height="42" rx="15" fill="#b8c6cf"/>
    {[18,32,46].map(cx => <circle key={cx} cx={cx} cy="29" r="4.8" fill="white"/>)}
  </>,
  flag: <>
    <rect x="2" y="10" width="60" height="45" rx="10" fill="#eee"/>
    <path fill="#08b875" d="M22 10v45H12Q2 55 2 45V20q0-10 10-10Z"/>
    <path fill="#ff484c" d="M42 10v45h10q10 0 10-10V20q0-10-10-10Z"/>
    <path fill="#101934" opacity=".09" d="M2 39q0 9 10 9h40q10 0 10-9v6q0 10-10 10H12Q2 55 2 45Z"/>
  </>,
  flagDe: <>
    <path fill="#2f2b2b" d="M2 25v-5q0-10 10-10h40q10 0 10 10v5Z"/>
    <path fill="#ec3a3f" d="M2 25h60v15H2Z"/>
    <path fill="#ffcc1d" d="M2 40h60v5q0 10-10 10H12Q2 55 2 45Z"/>
    <path fill="#101934" opacity=".09" d="M2 39q0 9 10 9h40q10 0 10-9v6q0 10-10 10H12Q2 55 2 45Z"/>
  </>,
  flagUs: <>
    <clipPath id="parlino-flag-us"><rect x="2" y="10" width="60" height="45" rx="10"/></clipPath>
    <g clipPath="url(#parlino-flag-us)">
      <rect x="2" y="10" width="60" height="45" fill="#f4f4f4"/>
      {[10, 22.9, 35.7, 48.6].map(y => <rect key={y} x="2" y={y} width="60" height="6.4" fill="#ef4048"/>)}
      <rect x="2" y="10" width="28" height="25.7" fill="#2b4ea2"/>
      {[[9, 16], [16, 16], [23, 16], [12.5, 22], [19.5, 22], [9, 28], [16, 28], [23, 28]].map(([cx, cy]) =>
        <circle key={`${cx},${cy}`} cx={cx} cy={cy} r="2" fill="white"/>)}
      <path fill="#101934" opacity=".09" d="M2 48h60v7H2Z"/>
    </g>
  </>,
  flagMx: <>
    <rect x="2" y="10" width="60" height="45" rx="10" fill="#eee"/>
    <path fill="#0b8c4c" d="M22 10v45H12Q2 55 2 45V20q0-10 10-10Z"/>
    <path fill="#e3343a" d="M42 10v45h10q10 0 10-10V20q0-10-10-10Z"/>
    <path d="M25 37q7 7 14 0" stroke="#3d9a47" strokeWidth="2.5" fill="none"/>
    <ellipse cx="32" cy="31" rx="5" ry="6" fill="#a8652d"/><circle cx="34" cy="26.5" r="2.6" fill="#8b4f22"/>
    <path fill="#101934" opacity=".09" d="M2 39q0 9 10 9h40q10 0 10-9v6q0 10-10 10H12Q2 55 2 45Z"/>
  </>,
  heart: <>
    <path fill="#e33a52" d="M32 59c-5 0-30-20-30-36C2 6 22 3 32 15 42 3 62 6 62 23c0 16-25 36-30 36"/>
    <path fill="#ff515d" d="M32 53C28 53 3 35 3 21 3 4 23 2 32 15 41 2 61 4 61 21 61 35 36 53 32 53"/>
    <path stroke="#ff9fa3" strokeWidth="6.5" fill="none" d="M12 23q0-8 8-8"/>
  </>,
  gem: <>
    <path d="m25 3-19 11q-4 2-4 7v21q0 5 4 8l20 11q6 3 12 0l20-11q4-3 4-8V21q0-5-4-7L39 3q-7-4-14 0" fill="#10adef"/>
    <path d="M3 20 31 6l28 14-27 13Z" fill="#87e6ff"/>
    <path d="M3 21v23l14-6 15-6Z" fill="#56d4ff"/>
    <path d="M61 21v23l-14-6-15-6Z" fill="#098ddc"/>
    <path d="M32 32v29L6 47Z" fill="#1e9bf2"/>
    <path d="m32 14 16 9v16l-16 9-16-9V23Z" fill="#29c7ff"/>
    <path d="m17 25 9-5" stroke="#c4f5ff" strokeWidth="5"/>
  </>,
  fire: <>
    <path fill="#ff7817" d="M8 37c0-10 8-23 11-22 3 1 1 10 5 9C33 14 28 1 33 1c4 0 17 16 17 25 3 0 3-8 6-5 14 30-7 41-23 41S8 51 8 37"/>
    <path fill="#ffbd0d" d="M17 42q0-6 5-11c0 10 13-3 13-12 7 9 14 16 14 25a16 16 0 0 1-32-2"/>
    <path fill="#ffef91" d="M25 49c0-6 8-8 8-15 4 5 9 9 9 15a8.5 8.5 0 1 1-17 0"/>
  </>,
  bolt: <>
    <path fill="#f99b08" d="M29 8q1-3 5-3h16q5 0 2 5L39 27h13q6 0 2 6L24 62q-6 3-5-3l6-19H11q-5 0-2-6Z"/>
    <path fill="#ffd530" d="M29 5q1-3 5-3h14q5 0 2 5L37 24h15q5 0 1 5L21 59l6-23H11q-5 0-2-5Z"/>
    <path d="m18 27 13-18" stroke="#fff48d" strokeWidth="5"/>
  </>,
  medal: <>
    <path fill="#8464e9" d="M6 5h18l17 23-16 9Z"/><path fill="#5946bd" d="M19 25 25 37l16-9-8-11Z"/>
    <path fill="#aa85ff" d="M58 5H40L23 28l16 9Z"/><path d="M46 8 36 23" stroke="#d9bfff" strokeWidth="4"/>
    <circle cx="32" cy="41" r="21" fill="#e68b06"/><circle cx="32" cy="38" r="21" fill="#ffcf30"/>
    <circle cx="32" cy="38" r="15" fill="#ffab0e"/><path fill="#fff290" d={star} transform="translate(19 25) scale(.41)"/>
  </>,
  shield: <>
    <path d="M6 12Q32-3 58 12v19Q58 51 32 63 6 51 6 31Z" fill="#bc632b"/>
    <path d="M6 9Q32-5 58 9v19Q58 49 32 59 6 49 6 28Z" fill="#f6a556"/>
    <path d="M6 9Q17 3 32 2v57Q6 49 6 28Z" fill="#ffbe70"/>
    <path d="M12 14q20-11 40 0v14Q52 44 32 52 12 44 12 28Z" fill="#d06c35"/>
    <path d="M12 14q10-6 20-5v43Q12 44 12 28Z" fill="#e48a4e"/>
    <path fill="#9e4f2c" d={star} transform="translate(16 15) scale(.5)"/>
    <path fill="#ffe3a0" d={star} transform="translate(16 12) scale(.5)"/>
    <path d="m12 10 10-3" stroke="#ffde9b" strokeWidth="3"/>
  </>,
  chest: <>
    <ellipse cx="32" cy="57" rx="29" ry="4" fill="#f3e4cf"/>
    <path fill="#cb6424" d="M5 25Q5 9 18 9h28q13 0 13 16v26q0 6-6 6H11q-6 0-6-6Z"/>
    <rect x="6" y="25" width="52" height="29" rx="5" fill="#ffbf16"/>
    <rect x="11" y="32" width="42" height="16" rx="2" fill="#d64d2c"/>
    <path d="M11 36h42v7H11z" fill="#fc7742"/>
    <path d="M3 30v-6Q3 6 17 6h30q14 0 14 18v6Z" fill="#ffd333"/>
    <path d="M10 25Q10 11 19 11h26q9 0 9 14Z" fill="#e85630"/>
    <path d="M12 19q1-8 8-8h24q7 0 8 8Z" fill="#ff8757"/>
    <path d="M18 25V13q0-7 5-7h-5q-6 0-6 18v1Zm28 0V13q0-7-5-7h5q6 0 6 18v1Z" fill="#ffdc46"/>
    <path d="M16 32v16m32-16v16" stroke="#ffce25" strokeWidth="5"/>
    <rect x="2" y="24" width="60" height="8" rx="3" fill="#ffac11"/>
    <rect x="2" y="24" width="60" height="5" rx="2" fill="#ffe856"/>
    <rect x="23" y="23" width="18" height="19" rx="5" fill="#b95b22"/>
    <rect x="23" y="20" width="18" height="19" rx="5" fill="#fff58b"/>
    <rect x="25" y="22" width="14" height="16" rx="4" fill="#ffc327"/>
    <path fill="#9b4a24" d="M30 30a3.5 3.5 0 1 1 4 0l1 5h-6Z"/>
    <path d="M8 20q0-6 3-8m-2 15h7" stroke="#fff8ae" strokeWidth="3"/>
  </>,
  ice: <g transform="rotate(13 32 32)">
    <path fill="#ef9d46" d="M16 29h32L34 61q-2 3-4 0Z"/><path fill="#ffca76" d="M18 29h23l-9 32Z"/>
    <path stroke="#e79643" strokeWidth="2" d="m23 42 15-9m-11 17 14-9m-19-5 16 11m-11 0 8 6"/>
    <circle cx="32" cy="15" r="13" fill="#ff929d"/><circle cx="23" cy="25" r="12" fill="#ffcea0"/>
    <circle cx="40" cy="25" r="12" fill="#6ddaaf"/><path stroke="#ffecce" strokeWidth="5" d="M16 25q0-5 5-6"/>
    <path stroke="#ffc8da" strokeWidth="4" d="M25 11q2-4 6-4"/>
    <path fill="#92edce" d="M34 20q6-6 13 0Z"/>
  </g>,
  coffee: <>
    <path d="M22 16c-6-6 6-6 0-12m11 12c-6-6 6-6 0-12" fill="none" stroke="#b5cbd2" strokeWidth="4"/>
    <ellipse cx="32" cy="53" rx="30" ry="7" fill="#1c9f97"/>
    <ellipse cx="32" cy="50" rx="30" ry="7" fill="#7fe3ce"/>
    <path d="M46 28c17-6 17 15-1 14" fill="none" stroke="#ee7a28" strokeWidth="6"/>
    <path d="M8 25h42v7q0 21-21 21T8 32Z" fill="#ff9535"/>
    <path d="M8 25h35v7q0 16-18 16T8 25Z" fill="#ffba4f"/>
    <ellipse cx="29" cy="25" rx="21" ry="7" fill="#ffdd91"/>
    <ellipse cx="29" cy="25" rx="17" ry="4.5" fill="#703e29"/>
    <path d="M18 24q4-2 10-1" stroke="#c18452" strokeWidth="2"/>
    <path d="M15 35q1 6 6 8" fill="none" stroke="#ffe5aa" strokeWidth="4"/>
  </>,
  water: <>
    <path d="M10 8q0-3 4-3h36q4 0 4 3l-6 46q-1 6-6 6H22q-5 0-6-6Z" fill="#93dbee"/>
    <path d="M13 9h38l-6 44q0 3-4 3H23q-4 0-4-3Z" fill="#def8ff"/>
    <path d="M15 23c10-6 21 7 34 0l-4 30q0 3-4 3H23q-4 0-4-3Z" fill="#3ab6ef"/>
    <path d="M15 23c9-6 21 7 34 0-12 3-15 13-33 9Z" fill="#7ae4ff"/>
    <path d="m20 15 4 32" stroke="white" strokeWidth="4" opacity=".8"/>
    <circle cx="36" cy="34" r="3" fill="#b2f2ff"/><circle cx="39" cy="45" r="2" fill="#b2f2ff"/>
  </>,
  bread: <g transform="rotate(-14 32 32)">
    <rect x="2" y="18" width="60" height="34" rx="17" fill="#c8732e"/>
    <rect x="2" y="13" width="60" height="34" rx="17" fill="#ffae3f"/>
    <path d="M6 33q-2-15 15-16h24q10 0 13 11c-8 11-41 17-52 5Z" fill="#ffd273"/>
    {[17,31,45].map(x => <g key={x}>
      <path d={`M${x} 15q8 2 8 14`} stroke="#ee8532" fill="none" strokeWidth="6"/>
      <path d={`M${x} 15q7 3 7 12`} stroke="#fff3be" fill="none" strokeWidth="4"/>
    </g>)}
    <path d="m15 39 2 1m17-3 2-1m11 5 2-1" stroke="#de7d27" strokeWidth="2.5"/>
  </g>,
  apple: <>
    <path d="M31 23Q30 9 42 5" stroke="#975031" strokeWidth="5" fill="none"/>
    <path d="M32 15Q31 1 14 3q2 14 18 12Z" fill="#49b877"/>
    <path d="M32 20C8 7-2 32 14 54q6 10 18 5 12 5 18-5C66 32 56 7 32 20Z" fill="#dd3847"/>
    <path d="M32 20C8 7-2 32 14 54c17 5 32-18 30-37q-6 0-12 3Z" fill="#ff6163"/>
    <path d="M15 34q0-7 7-9" fill="none" stroke="#ffc7ab" strokeWidth="5"/>
  </>,
  pizza: <g transform="rotate(25 32 32)">
    <path d="M5 15Q32-2 59 15L35 60q-3 4-6 0Z" fill="#e07a2c"/>
    <path d="M7 16Q32 0 57 16L32 57Z" fill="#ffd351"/>
    <path d="M6 17Q32 0 58 17" fill="none" stroke="#b95623" strokeWidth="10"/>
    <path d="M6 14Q32-2 58 14" fill="none" stroke="#ffa33c" strokeWidth="10"/>
    <path d="M9 12q11-6 18-6" fill="none" stroke="#ffdf8d" strokeWidth="3"/>
    <circle cx="23" cy="25" r="6" fill="#ed4936"/><circle cx="42" cy="21" r="5" fill="#ed4936"/>
    <circle cx="34" cy="40" r="5" fill="#ed4936"/><path d="M34 32q1-7 8-5 0 7-8 5" fill="#439c52"/>
  </g>,
  train: <>
    <path d="m20 48-9 12m33-12 9 12M15 57h34" stroke="#4b677b" strokeWidth="5"/>
    <rect x="8" y="3" width="48" height="50" rx="13" fill="#167bbf"/>
    <rect x="8" y="3" width="48" height="46" rx="13" fill="#28a8eb"/>
    <path d="M26 10h12" stroke="#fff8bc" strokeWidth="5"/>
    <rect x="13" y="16" width="38" height="17" rx="5" fill="#264c70"/>
    <path d="m24 16-9 16h9l9-16m9 0-9 17h5l9-17" fill="#4b7797"/>
    <circle cx="19" cy="41" r="4" fill="#fff5aa"/><circle cx="45" cy="41" r="4" fill="#fff5aa"/>
  </>,
  book: <>
    <path d="M5 10q16-5 27 3 11-8 27-3v43q-16-5-27 4-11-9-27-4Z" fill="#2199d0" stroke="#2199d0" strokeWidth="5"/>
    <path d="M9 6q13-3 23 4 10-7 23-4v40q-13-3-23 5-10-8-23-5Z" fill="#fff4d5"/>
    <path d="M32 10q10-7 23-4v40q-13-3-23 5Z" fill="#ffdda1"/>
    <path d="M15 18h10m-10 8h10m-10 8h8" stroke="#edaf70" strokeWidth="3"/>
    <path d="M42 5v19l4-4 4 4V5Z" fill="#ff5459"/>
  </>,
  star: <path fill="currentColor" d={star}/>,
} satisfies Record<string, ReactNode>

export type ArtName = keyof typeof icons
/** The flag shown for the language being learned. */
export const flags: Record<Language, ArtName> = { de: 'flagDe', en: 'flagUs', es: 'flagMx', it: 'flag' }
export function Art({ name, size = 32, className }: { name: ArtName; size?: number; className?: string }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 64 64" className={className}
    strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>
}
