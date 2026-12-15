// Два кадра одного пейзажа. У компактной версии больше неба слева под заголовок.
function Pines({ x, y, height, count = 1 }: { x: number; y: number; height: number; count?: number }) {
  return Array.from({ length: count }, (_, i) => {
    const size = height * [1, .64, .78, .51, .92, .72, .57][i % 7]
    return <use key={i} href="#pine" transform={`translate(${x + i * height * .22} ${y}) scale(${size / 100})`} />
  })
}

export function Illustration({ wide = false }: { wide?: boolean }) {
  return <svg className="art" viewBox={wide ? '-1800 0 2560 400' : '0 0 760 670'} aria-hidden="true"
    preserveAspectRatio={wide ? 'xMaxYMax slice' : 'xMidYMax meet'}>
    <defs>
      <path id="pine" d="M-2 0v-9l-19 3 11-17-8 3 12-21-7 4 9-23-5 3 9-43 8 39-4-2 9 24-6-4 11 22-7-3 11 18-20-3v9z"/>
      <path id="bird" d="M0 0q14 0 20 9 7-12 23-14-13 6-22 21Q13 6 0 0" />
      <linearGradient id="ice" x2="0" y2="1">
        <stop stopColor="#4781a0"/><stop offset="1" stopColor="#a3cdd0"/>
      </linearGradient>
      <linearGradient id="lake" x2="0" y2="1">
        <stop stopColor="#b6d9ce"/><stop offset="1" stopColor="#58a8ac"/>
      </linearGradient>
      <filter id="paper" x="0%" y="0%" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="3" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
    </defs>
    <circle cx={wide ? 26 : 532} cy={wide ? 148 : 135} r={wide ? 105 : 100} fill="#ff6235" />
    <g fill="#fff9e7">
      <path d="M-230 123h347q-16-9-64-9-14-17-59-12-25-40-85-18-17-2-38 15-53-3-61 15z" />
      <path d="M463 143h403l-41-15-54-2q-16-16-52-12-23-26-63-3-37-1-62 17l-67 4zM558 155h107l-79 4z"/>
      {wide && <path d="M-1120 200h570l-88-10q-28-16-84-15-38-27-104-5-33-3-70 13z"/>}
    </g>
    <g className="birds" fill="#143d48" transform={wide ? 'translate(-515 45)' : 'translate(0 8)'}>
      <use href="#bird" transform="translate(129 76) rotate(-11) scale(.74)" />
      <use href="#bird" transform="translate(192 46) rotate(13)" />
      <use href="#bird" transform="translate(248 85) rotate(-8) scale(.54)" />
    </g>
    <g transform={wide ? 'translate(-250 0) scale(1.38 1)' : undefined}>
      <path fill="#91bdc7" d="M-760 383l145-38 78-38 67 12 104-51 32 7 106-52 63 29 84-55 127 57 118-63 136 53 205-12 116-61 47 31 90-45 82 76v187H-760Z"/>
      <path fill="#699bad" d="M-430 361l122-41 55-15 106-66 73 25 61-44 55 21 29-7 130 61 227-46 173-27 66 15 93-57 55 31v176z"/>
      <path fill="#fff8e5" d="M-13 220l55 21 29-7 69 33-58-12-11-10-18 9-39-12-24 11 7-14-48 9zM611 176l10-5 47 31-38-15-10 8-11-10-39 13z"/>
      <path fill="url(#ice)" d="M-72 354L92 279l52-32 27-8 76-78 37 11 51-43 26-7 44-68 39 36 28 11 60 89 72 50 31 4 125 75v100H-70Z"/>
      <path fill="#315f7e" d="M405 54l39 36 28 11 60 89 72 50 31 4 125 75v52L583 300l-43-37-59-12-56-63-57 37 41-66-20 13 20-47z"/>
      <path fill="#fdf9e9" d="M92 279l52-32 27-8 76-78 37 11 51-43 26-7 44-68 39 36 28 11 60 89 72 50-82-31-56-53 5 21-38-42-9-31-19-25-22 54-35 48 29-19-40 46-28 9-68 62 52-71-13 5 22-38-18 19-25-9-56 55 14-29-42 40-24 2z"/>
      <path fill="#bedbd6" d="M405 54l-11 57-16 24 8-8-38 54 19-34-28 10-55 37 34-51 17-14 26-7zM247 161l-19 35-57 43z"/>
      <path fill="#eff4e6" d="M222 266l36-36-17 30-67 51zM403 202l-50 72 12-34zM449 173l43 46-24-14zM472 101l27 58-43-49z"/>
      <path fill="#255969" d="M-340 353l138-44 64-5 67-35 75 3 52 21 54 10 132 53 67 26 129-38 63-35 68-17 116-61 83-24v203H-340z"/>
      <path fill="#327470" d="M-235 353l119-32 91-10 43-12 71 15 102 8 72 28 106 23 122-37 35-5 129-51 119-27v148H-235z"/>
    </g>
    <path fill="url(#lake)" d="M-1800 355H760v171H-1800z"/>
    <path fill="#f8f2d6" d="M74 370h358l-206 5zM370 386l202-4-43 5zM285 392l89 1-51 3zM347 409l100-1-43 4zM92 433l273 2-151 6z"/>
    <g fill="#19574e">
      <Pines x={-20} y={358} height={55} count={16} />
      <Pines x={564} y={357} height={83} count={13} />
      <path d="M-1180 400l244-14 272-29 155-8 318-32 264-3 146 43 67 13-333 3-151 43zM760 297l-70 12-55 4-44 21-47 7-31 13-61 8 308 12z"/>
    </g>
    {wide ? <g fill="#123e40">
      <Pines x={-700} y={396} height={97} count={10} />
      <Pines x={-215} y={398} height={147} count={7} />
      <Pines x={539} y={390} height={126} count={6} />
      <Pines x={689} y={375} height={198} count={4} />
      <path d="M-920 400q201-44 290-35t170-2q195-55 367-25l263 62zM330 400q233-57 430-69v69z"/>
    </g> : <>
      <path fill="#59966b" d="M0 360q78 14 164 55t247 48L760 510v160H0z"/>
      <path fill="#3b8060" d="M760 335q-94 9-175 60t-292 77L0 525v145h760z"/>
      <g fill="#164c42">
        <Pines x={6} y={429} height={175} count={5}/>
        <Pines x={131} y={451} height={83} count={7}/>
        <Pines x={493} y={443} height={89} count={6}/>
        <Pines x={649} y={404} height={179} count={4}/>
        <path d="M0 390q139-5 299 92l140 22 121-102 200-32v300H0z"/>
      </g>
      <path fill="#a0af54" d="M0 480q113-63 316-17l52 7q238-27 392-13v213H0z"/>
      <path fill="#e2c963" d="M0 534q106-36 374-15 163 4 386-66v217H0z"/>
      <path fill="#fff1c6" d="M361 468c116 9 118 21 12 35-140 20-80 34 31 45 231 22 139 79 17 122H200c285-72 303-84 143-109-132-21-114-49 3-63 118-12 80-20 15-30Z"/>
      <g fill="#103c38">
        <Pines x={18} y={538} height={282} count={3}/>
        <Pines x={194} y={513} height={106}/>
        <Pines x={715} y={536} height={286}/>
        <Pines x={615} y={533} height={147} count={3}/>
        <path d="M0 464q120 19 263 136-137-37-263 27zM760 450q-124 51-201 149l201-71z"/>
      </g>
      <path fill="#427552" d="M0 521q105 14 296 107L0 670zM760 494q-110 21-251 127l251-6z"/>
      <path fill="#143e37" d="M0 569q142 19 214 68L74 670H0zM760 550q-134 14-268 120h268z"/>
      <path stroke="#183831" strokeWidth="5" d="M363 470v-71"/>
      <path fill="#f35128" d="M365 398q14-8 32-2t37-1l-9 13 9 14q-16 7-33 1t-36 2z"/>
    </>}
    <rect className="grain" x={wide ? -1800 : 0} width={wide ? 2560 : 760} height={wide ? 400 : 670}
      filter="url(#paper)" opacity=".18" style={{ mixBlendMode: 'multiply' }} />
  </svg>
}
