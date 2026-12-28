const ROWS = [
  {
    shelfY: 224,
    books: [
      { x: 52, w: 34, h: 96, fill: '#16352B', accent: '#E6B23B' },
      { x: 90, w: 26, h: 76, fill: '#B83A2B', accent: '#FBF7EE' },
      { x: 120, w: 46, h: 112, fill: '#FBF7EE', accent: '#16352B', stroke: '#16352B' },
      { x: 170, w: 28, h: 86, fill: '#E6B23B', accent: '#16352B' },
      { x: 202, w: 38, h: 104, fill: '#16352B', accent: '#F3EBDD' },
      { x: 244, w: 32, h: 78, fill: '#FBF7EE', accent: '#B83A2B', stroke: '#16352B' },
      { x: 280, w: 44, h: 118, fill: '#B83A2B', accent: '#FBF7EE' },
      { x: 328, w: 30, h: 90, fill: '#E6B23B', accent: '#16352B' },
      { x: 362, w: 40, h: 108, fill: '#16352B', accent: '#E6B23B' },
      { x: 406, w: 28, h: 80, fill: '#FBF7EE', accent: '#16352B', stroke: '#2E4C42' },
      { x: 438, w: 40, h: 100, fill: '#B83A2B', accent: '#F3EBDD' },
      { x: 482, w: 34, h: 88, fill: '#2E4C42', accent: '#E6B23B' }
    ]
  },
  {
    shelfY: 402,
    books: [
      { x: 52, w: 28, h: 84, fill: '#E6B23B', accent: '#16352B' },
      { x: 84, w: 44, h: 112, fill: '#16352B', accent: '#F3EBDD' },
      { x: 132, w: 30, h: 72, fill: '#FBF7EE', accent: '#B83A2B', stroke: '#16352B' },
      { x: 166, w: 38, h: 104, fill: '#B83A2B', accent: '#FBF7EE' },
      { x: 208, w: 26, h: 88, fill: '#E6B23B', accent: '#16352B' },
      { x: 238, w: 46, h: 118, fill: '#2E4C42', accent: '#F3EBDD' },
      { x: 288, w: 30, h: 80, fill: '#FBF7EE', accent: '#16352B', stroke: '#16352B' },
      { x: 322, w: 40, h: 98, fill: '#16352B', accent: '#E6B23B' },
      { x: 366, w: 28, h: 74, fill: '#B83A2B', accent: '#FBF7EE' },
      { x: 398, w: 44, h: 108, fill: '#E6B23B', accent: '#16352B' },
      { x: 446, w: 30, h: 90, fill: '#FBF7EE', accent: '#B83A2B', stroke: '#2E4C42' }
    ]
  },
  {
    shelfY: 574,
    books: [
      { x: 52, w: 40, h: 108, fill: '#16352B', accent: '#E6B23B' },
      { x: 96, w: 28, h: 82, fill: '#FBF7EE', accent: '#16352B', stroke: '#16352B' },
      { x: 128, w: 38, h: 100, fill: '#B83A2B', accent: '#FBF7EE' },
      { x: 170, w: 30, h: 74, fill: '#E6B23B', accent: '#16352B' },
      { x: 204, w: 46, h: 116, fill: '#2E4C42', accent: '#F3EBDD' },
      { x: 254, w: 30, h: 88, fill: '#FBF7EE', accent: '#B83A2B', stroke: '#16352B' },
      { x: 288, w: 42, h: 104, fill: '#16352B', accent: '#F3EBDD' },
      { x: 334, w: 28, h: 78, fill: '#B83A2B', accent: '#FBF7EE' },
      { x: 366, w: 40, h: 96, fill: '#E6B23B', accent: '#16352B' }
    ]
  }
];

function Spine({ book, shelfY, number, leaning = false }) {
  const y = shelfY - book.h;
  const labelY = y + 18;
  return (
    <g
      data-spine={number}
      transform={leaning ? 'rotate(-11 500 402)' : undefined}
      stroke={book.stroke || 'none'}
      strokeWidth={book.stroke ? 1.4 : 0}
    >
      <rect x={book.x} y={y} width={book.w} height={book.h} rx="4" fill={book.fill} />
      <rect x={book.x + 4} y={labelY} width={book.w - 8} height="12" rx="1.5" fill={book.accent} opacity="0.95" />
      <rect x={book.x + 6} y={labelY + 20} width={book.w - 12} height="2" rx="1" fill={book.accent} opacity="0.7" />
      <rect x={book.x + 6} y={labelY + 27} width={Math.max(8, book.w - 16)} height="2" rx="1" fill={book.accent} opacity="0.45" />
      <path
        d={'M' + (book.x + 5) + ' ' + (y + book.h - 14) + 'h' + (book.w - 10)}
        fill="none"
        stroke={book.accent}
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.65"
      />
      <circle cx={book.x + book.w / 2} cy={y + book.h - 28} r="2.4" fill={book.accent} opacity="0.85" />
    </g>
  );
}

export default function BookSpineArt() {
  return (
    <svg
      className="book-art"
      viewBox="0 0 560 600"
      role="img"
      aria-labelledby="book-art-title book-art-desc"
      data-testid="book-spine-art"
      data-book-spine-art="true"
    >
      <title id="book-art-title">Original bookcase illustration</title>
      <desc id="book-art-desc">
        A hand-built vector bookcase with twelve rows of warm paper, ink-green, vermilion and mustard spines,
        a mustard sun and a hand-labelled stockroom card.
      </desc>
      <defs>
        <pattern id="book-grain" width="26" height="26" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="6" r="0.9" fill="#16352B" opacity="0.16" />
          <circle cx="18" cy="19" r="0.7" fill="#16352B" opacity="0.11" />
          <path d="M9 22h4M21 5h3" stroke="#16352B" strokeWidth="0.7" opacity="0.12" />
        </pattern>
        <clipPath id="book-frame">
          <rect x="1" y="1" width="558" height="598" rx="17" />
        </clipPath>
      </defs>

      <g clipPath="url(#book-frame)">
        <rect width="560" height="600" fill="#EADCC3" />
        <rect width="560" height="600" fill="url(#book-grain)" />
        <circle cx="438" cy="118" r="106" fill="#E6B23B" />
        <circle cx="438" cy="118" r="76" fill="none" stroke="#16352B" strokeWidth="1.1" opacity="0.35" />
        <path d="M38 92h196" stroke="#16352B" strokeWidth="1.2" opacity="0.55" />
        <path d="M38 100h132" stroke="#16352B" strokeWidth="1.2" opacity="0.28" />

        <text x="38" y="48" fill="#16352B" fontFamily="Georgia, serif" fontSize="17" fontStyle="italic">
          The stockroom
        </text>
        <text x="38" y="72" fill="#16352B" fontSize="9.5" letterSpacing="2.2" fontFamily="Arial, sans-serif">
          TOMETALLY · PLATE 01
        </text>
        <text x="522" y="58" fill="#16352B" fontSize="10" textAnchor="end" letterSpacing="1.4" fontFamily="Arial, sans-serif">
          ORIGINAL VECTOR
        </text>

        <rect x="32" y="124" width="496" height="500" fill="none" stroke="#16352B" strokeWidth="1" opacity="0.12" />
        <rect x="32" y="102" width="496" height="6" fill="#16352B" opacity="0.2" />

        {ROWS.map((row, rowIndex) => (
          <g key={row.shelfY}>
            <rect x="32" y={row.shelfY + 7} width="496" height="10" fill="#16352B" opacity="0.12" />
            {row.books.map((book, index) => (
              <Spine
                key={book.x}
                book={book}
                shelfY={row.shelfY}
                number={String(rowIndex * 12 + index + 1).padStart(2, '0')}
              />
            ))}
            <rect x="30" y={row.shelfY} width="500" height="11" rx="3" fill="#16352B" />
            <path d={'M42 ' + (row.shelfY + 3) + 'h476'} stroke="#F3EBDD" strokeWidth="1" opacity="0.26" />
          </g>
        ))}

        <g data-spine="30" transform="rotate(-11 500 402)">
          <rect x="486" y="306" width="28" height="96" rx="4" fill="#FBF7EE" stroke="#16352B" strokeWidth="1.4" />
          <rect x="490" y="320" width="20" height="12" rx="1.5" fill="#B83A2B" />
          <path d="M492 350h16M492 358h10" stroke="#16352B" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
        </g>

        <g>
          <rect x="428" y="560" width="82" height="14" rx="4" fill="#16352B" />
          <rect x="438" y="546" width="64" height="14" rx="4" fill="#E6B23B" />
          <rect x="448" y="532" width="48" height="14" rx="4" fill="#B83A2B" />
          <path d="M434 567h70M444 553h52M454 539h34" stroke="#FBF7EE" strokeWidth="1.3" strokeLinecap="round" opacity="0.6" />
        </g>

        <path d="M70 126v-13M63.5 119.5l13 13M76.5 119.5l-13 13" stroke="#16352B" strokeWidth="1.5" strokeLinecap="round" opacity="0.55" />
      </g>

      <rect x="1" y="1" width="558" height="598" rx="17" fill="none" stroke="#16352B" strokeWidth="1" opacity="0.25" />
    </svg>
  );
}
