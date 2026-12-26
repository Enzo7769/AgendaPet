// Dibujo propio de AgendaDog: un perro blanco con una mancha, siempre con su collar puesto.
export function DogFace(props) {
  return (
    <svg viewBox="0 0 200 206" class="dog-face" role="img" aria-label={props.label ?? "Dibujo de un perro"}>
      <path d="M50 156 Q100 206 150 156 L153 176 Q100 222 47 176Z" class="dog-collar" />
      <path d="M100 30c36 0 58 28 58 64 0 20-6 32-16 41-5 25-22 37-42 37s-37-12-42-37c-10-9-16-21-16-41 0-36 22-64 58-64Z" fill="#fff" />
      <path d="M78 34c-20 8-36 30-36 60 0 13 3 23 8 31 16 6 38-4 44-24 6-22 2-50-16-67Z" fill="#8fa3e6" />
      <path d="M62 48C40 34 14 50 12 88c-1 26 10 46 23 42 13-5 8-30 18-48 5-10 12-20 9-34Z" fill="#1b2757" />
      <path d="M138 48c22-14 48 2 50 40 1 26-10 46-23 42-13-5-8-30-18-48-5-10-12-20-9-34Z" fill="#1b2757" />
      <ellipse cx="100" cy="134" rx="34" ry="27" fill="#fff" />
      <circle cx="74" cy="95" r="9.5" fill="#101736" /><circle cx="77" cy="91.500" r="3.200" fill="#fff" />
      <circle cx="126" cy="95" r="9.5" fill="#101736" /><circle cx="129" cy="91.500" r="3.200" fill="#fff" />
      <path d="M90 142c0 16 4 24 10 24s10-8 10-24Z" fill="#f0767c" />
      <path d="M100 128v13m0 0c-4 8-16 8-20 1m20-1c4 8 16 8 20 1" fill="none" stroke="#101736" stroke-width="4" stroke-linecap="round" />
      <path d="M84 116c0-6 7-9 16-9s16 3 16 9c0 7-9 14-16 14s-16-7-16-14Z" fill="#101736" />
      <circle cx="100" cy="196" r="10" class="dog-tag" />
    </svg>
  );
}
