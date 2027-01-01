// Custom cartoony SVG illustrations for the 7 Bristol consistency types
// Colorful, expressive, friendly characters!

export const CONSISTENCY_TYPES = [
  {
    type: 1,
    name: "Pebble Party",
    shortName: "Pebbles",
    badge: "Type 1",
    desc: "Separate hard little nuggets",
    vibe: "Stubborn & dry",
    color: "#E07A5F",
    bg: "#FFF0EB",
    ideal: false,
    svg: `
      <svg viewBox="0 0 100 100" class="poo-svg" aria-hidden="true">
        <defs>
          <radialGradient id="g1" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#A66B46"/>
            <stop offset="100%" stop-color="#6B3E26"/>
          </radialGradient>
        </defs>
        <!-- Soft shadow -->
        <ellipse cx="50" cy="86" rx="34" ry="7" fill="#E9D8CE"/>
        <!-- Pebble 1 (top) -->
        <circle cx="48" cy="30" r="15" fill="url(#g1)" stroke="#4A2715" stroke-width="2.8"/>
        <ellipse cx="43" cy="24" rx="4" ry="2.2" fill="#C9926E" opacity="0.65" transform="rotate(-25 43 24)"/>
        <circle cx="44" cy="30" r="2" fill="#2B160B"/>
        <circle cx="52" cy="30" r="2" fill="#2B160B"/>
        <path d="M45 36 Q48 33 51 36" stroke="#2B160B" stroke-width="2" fill="none" stroke-linecap="round"/>
        <!-- Pebble 2 (left) -->
        <circle cx="29" cy="59" r="14" fill="url(#g1)" stroke="#4A2715" stroke-width="2.8"/>
        <ellipse cx="24" cy="53" rx="3.5" ry="2" fill="#C9926E" opacity="0.6" transform="rotate(-20 24 53)"/>
        <circle cx="25" cy="58" r="1.8" fill="#2B160B"/>
        <circle cx="33" cy="58" r="1.8" fill="#2B160B"/>
        <line x1="27" y1="64" x2="31" y2="64" stroke="#2B160B" stroke-width="2" stroke-linecap="round"/>
        <!-- Pebble 3 (right) -->
        <circle cx="67" cy="60" r="16" fill="url(#g1)" stroke="#4A2715" stroke-width="2.8"/>
        <ellipse cx="61" cy="53" rx="4" ry="2.2" fill="#C9926E" opacity="0.6" transform="rotate(-20 61 53)"/>
        <circle cx="62" cy="59" r="2" fill="#2B160B"/>
        <circle cx="71" cy="59" r="2" fill="#2B160B"/>
        <path d="M64 66 Q67 64 70 66" stroke="#2B160B" stroke-width="2" fill="none" stroke-linecap="round"/>
        <!-- Tiny Pebble 4 -->
        <circle cx="48" cy="74" r="9" fill="url(#g1)" stroke="#4A2715" stroke-width="2.5"/>
        <!-- Little sweat drop -->
        <path d="M76 34 C76 34 81 40 78 44 C76 46 73 45 73 42 C73 39 76 34 76 34 Z" fill="#6EC6FF" stroke="#2980B9" stroke-width="1.5"/>
      </svg>
    `,
  },
  {
    type: 2,
    name: "Lumpy Log",
    shortName: "Lumpy",
    badge: "Type 2",
    desc: "Sausage-shaped but lumpy",
    vibe: "Bumpy buddy",
    color: "#F2994A",
    bg: "#FFF5EB",
    ideal: false,
    svg: `
      <svg viewBox="0 0 100 100" class="poo-svg" aria-hidden="true">
        <defs>
          <linearGradient id="g2" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#B07144"/>
            <stop offset="100%" stop-color="#744323"/>
          </linearGradient>
        </defs>
        <ellipse cx="50" cy="86" rx="36" ry="7" fill="#EFE0D3"/>
        <!-- Lumpy cluster body -->
        <path d="M24 62 C16 56 17 43 26 40 C27 30 39 24 48 29 C57 22 71 26 73 37 C83 41 85 55 77 63 C81 73 71 81 60 78 C53 83 42 82 37 76 C26 79 18 70 24 62 Z"
              fill="url(#g2)" stroke="#4A2715" stroke-width="3" stroke-linejoin="round"/>
        <!-- Bump highlights -->
        <circle cx="37" cy="40" r="5" fill="#CD9265" opacity="0.45"/>
        <circle cx="62" cy="39" r="5.5" fill="#CD9265" opacity="0.45"/>
        <circle cx="49" cy="67" r="4.5" fill="#5D3319" opacity="0.3"/>
        <!-- Cute determined eyes -->
        <circle cx="40" cy="52" r="4.2" fill="#FFF"/>
        <circle cx="60" cy="52" r="4.2" fill="#FFF"/>
        <circle cx="41" cy="52" r="2.2" fill="#2B160B"/>
        <circle cx="61" cy="52" r="2.2" fill="#2B160B"/>
        <!-- Eyebrows -->
        <path d="M35 46 L44 48" stroke="#4A2715" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M65 46 L56 48" stroke="#4A2715" stroke-width="2.2" stroke-linecap="round"/>
        <!-- Squiggly mouth -->
        <path d="M44 63 Q47 60 50 63 Q53 66 56 63" stroke="#2B160B" stroke-width="2.3" fill="none" stroke-linecap="round"/>
      </svg>
    `,
  },
  {
    type: 3,
    name: "Cracked Classic",
    shortName: "Classic",
    badge: "Type 3",
    desc: "Like a sausage with surface cracks",
    vibe: "Solid & chill",
    color: "#27AE60",
    bg: "#EAFBF0",
    ideal: true,
    svg: `
      <svg viewBox="0 0 100 100" class="poo-svg" aria-hidden="true">
        <defs>
          <linearGradient id="g3" x1="20%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stop-color="#B97A4B"/>
            <stop offset="100%" stop-color="#7C4A25"/>
          </linearGradient>
        </defs>
        <ellipse cx="50" cy="86" rx="35" ry="7" fill="#DDF2E4"/>
        <!-- Curved sausage body -->
        <path d="M22 65 C15 55 21 38 35 33 C47 28 63 26 75 35 C86 43 85 60 74 68 C62 76 34 78 22 65 Z"
              fill="url(#g3)" stroke="#4A2715" stroke-width="3"/>
        <!-- Surface cracks -->
        <path d="M35 34 L38 41 L34 45" stroke="#4A2715" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M68 33 L65 40 L69 44" stroke="#4A2715" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M52 73 L50 67 L54 64" stroke="#4A2715" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Shine -->
        <ellipse cx="48" cy="36" rx="9" ry="3.2" fill="#DCA57A" opacity="0.55"/>
        <!-- Happy chill face -->
        <circle cx="40" cy="52" r="4.2" fill="#FFF"/>
        <circle cx="60" cy="52" r="4.2" fill="#FFF"/>
        <circle cx="41" cy="52" r="2.2" fill="#2B160B"/>
        <circle cx="61" cy="52" r="2.2" fill="#2B160B"/>
        <circle cx="34" cy="57" r="3" fill="#FF9AA2" opacity="0.7"/>
        <circle cx="66" cy="57" r="3" fill="#FF9AA2" opacity="0.7"/>
        <path d="M44 59 Q50 65 56 59" stroke="#2B160B" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      </svg>
    `,
  },
  {
    type: 4,
    name: "Golden Smooth",
    shortName: "Golden",
    badge: "Type 4 ★",
    desc: "Smooth & soft like a snake — perfection!",
    vibe: "VIP Royal Flush",
    color: "#2ECC71",
    bg: "#E8FFF1",
    ideal: true,
    svg: `
      <svg viewBox="0 0 100 100" class="poo-svg" aria-hidden="true">
        <defs>
          <linearGradient id="g4" x1="15%" y1="10%" x2="85%" y2="90%">
            <stop offset="0%" stop-color="#C88751"/>
            <stop offset="100%" stop-color="#874F24"/>
          </linearGradient>
        </defs>
        <ellipse cx="50" cy="87" rx="34" ry="7" fill="#D5F5E3"/>
        <!-- Little golden crown -->
        <path d="M38 26 L41 15 L47 21 L50 13 L53 21 L59 15 L62 26 Z" fill="#FFD166" stroke="#B7791F" stroke-width="2" stroke-linejoin="round"/>
        <!-- Classic cute swirl / smooth body -->
        <path d="M50 26 C58 26 64 33 62 40 C72 42 78 50 74 59 C83 63 83 78 70 81 L30 81 C17 78 17 63 26 59 C22 50 28 42 38 40 C36 33 42 26 50 26 Z"
              fill="url(#g4)" stroke="#4A2715" stroke-width="3" stroke-linejoin="round"/>
        <!-- Glossy highlights -->
        <path d="M34 51 Q40 46 47 47" stroke="#EAB88C" stroke-width="3.5" fill="none" stroke-linecap="round" opacity="0.7"/>
        <!-- Starry happy eyes -->
        <circle cx="40" cy="59" r="4.8" fill="#FFF"/>
        <circle cx="60" cy="59" r="4.8" fill="#FFF"/>
        <circle cx="41" cy="59" r="2.6" fill="#2B160B"/>
        <circle cx="61" cy="59" r="2.6" fill="#2B160B"/>
        <circle cx="42.2" cy="57.8" r="1" fill="#FFF"/>
        <circle cx="62.2" cy="57.8" r="1" fill="#FFF"/>
        <!-- Rosy cheeks -->
        <ellipse cx="33" cy="65" rx="3.8" ry="2.4" fill="#FF8FA3" opacity="0.8"/>
        <ellipse cx="67" cy="65" rx="3.8" ry="2.4" fill="#FF8FA3" opacity="0.8"/>
        <!-- Big joyful smile -->
        <path d="M43 66 Q50 74 57 66 Z" fill="#FF6B6B" stroke="#2B160B" stroke-width="2" stroke-linejoin="round"/>
        <!-- Sparkles -->
        <path d="M18 32 L20 27 L22 32 L27 34 L22 36 L20 41 L18 36 L13 34 Z" fill="#FFD166"/>
        <path d="M80 28 L81.5 24 L83 28 L87 29.5 L83 31 L81.5 35 L80 31 L76 29.5 Z" fill="#FFD166"/>
      </svg>
    `,
  },
  {
    type: 5,
    name: "Soft Blobs",
    shortName: "Blobs",
    badge: "Type 5",
    desc: "Soft blobs with clear-cut edges",
    vibe: "Squishy squad",
    color: "#3498DB",
    bg: "#EAF6FF",
    ideal: false,
    svg: `
      <svg viewBox="0 0 100 100" class="poo-svg" aria-hidden="true">
        <defs>
          <radialGradient id="g5" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#C98A55"/>
            <stop offset="100%" stop-color="#8B5429"/>
          </radialGradient>
        </defs>
        <ellipse cx="50" cy="86" rx="36" ry="7" fill="#D8ECF8"/>
        <!-- Blob 1 (top left) -->
        <path d="M22 44 C18 32 31 23 43 27 C52 30 53 45 44 50 C34 55 24 53 22 44 Z"
              fill="url(#g5)" stroke="#4A2715" stroke-width="2.8"/>
        <circle cx="32" cy="38" r="2" fill="#2B160B"/>
        <circle cx="40" cy="38" r="2" fill="#2B160B"/>
        <path d="M33 43 Q36 46 39 43" stroke="#2B160B" stroke-width="1.8" fill="none" stroke-linecap="round"/>
        <!-- Blob 2 (right) -->
        <path d="M55 46 C55 34 69 29 79 37 C87 44 83 59 71 61 C60 62 55 56 55 46 Z"
              fill="url(#g5)" stroke="#4A2715" stroke-width="2.8"/>
        <circle cx="66" cy="46" r="2" fill="#2B160B"/>
        <circle cx="74" cy="46" r="2" fill="#2B160B"/>
        <circle cx="70" cy="52" r="2.2" fill="#2B160B"/>
        <!-- Blob 3 (bottom center) -->
        <path d="M26 70 C24 59 39 54 51 59 C62 63 62 77 50 80 C38 83 28 79 26 70 Z"
              fill="url(#g5)" stroke="#4A2715" stroke-width="2.8"/>
        <circle cx="39" cy="68" r="2" fill="#2B160B"/>
        <circle cx="47" cy="68" r="2" fill="#2B160B"/>
        <path d="M40 73 Q43 76 46 73" stroke="#2B160B" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      </svg>
    `,
  },
  {
    type: 6,
    name: "Mushy Mess",
    shortName: "Mushy",
    badge: "Type 6",
    desc: "Fluffy pieces with ragged edges",
    vibe: "Fluffy & chaotic",
    color: "#9B59B6",
    bg: "#F6ECFF",
    ideal: false,
    svg: `
      <svg viewBox="0 0 100 100" class="poo-svg" aria-hidden="true">
        <defs>
          <linearGradient id="g6" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#C68B59"/>
            <stop offset="100%" stop-color="#87542A"/>
          </linearGradient>
        </defs>
        <ellipse cx="50" cy="86" rx="38" ry="7" fill="#EADCF5"/>
        <!-- Fluffy ragged splat cloud -->
        <path d="M18 68 C12 61 17 50 25 49 C22 39 33 32 42 36 C46 27 60 27 64 36 C74 34 83 43 79 52 C88 57 86 71 75 74 C72 82 59 83 52 78 C45 84 31 82 29 74 C21 76 16 72 18 68 Z"
              fill="url(#g6)" stroke="#4A2715" stroke-width="2.8" stroke-linejoin="round"/>
        <!-- Little detached fluff bits -->
        <circle cx="16" cy="40" r="4" fill="#B67B4A" stroke="#4A2715" stroke-width="2"/>
        <circle cx="84" cy="36" r="3.5" fill="#B67B4A" stroke="#4A2715" stroke-width="2"/>
        <!-- Dizzy cute eyes -->
        <circle cx="40" cy="54" r="5" fill="#FFF" stroke="#4A2715" stroke-width="1.5"/>
        <circle cx="60" cy="54" r="5" fill="#FFF" stroke="#4A2715" stroke-width="1.5"/>
        <circle cx="39" cy="55" r="2.2" fill="#2B160B"/>
        <circle cx="61" cy="53" r="2.2" fill="#2B160B"/>
        <!-- Wavy "whoa" mouth -->
        <path d="M43 66 Q46 62 50 66 Q54 70 57 66" stroke="#2B160B" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      </svg>
    `,
  },
  {
    type: 7,
    name: "Splash Zone",
    shortName: "Splash",
    badge: "Type 7",
    desc: "Watery, entirely liquid — send help!",
    vibe: "Tsunami alert",
    color: "#E74C3C",
    bg: "#FFECEC",
    ideal: false,
    svg: `
      <svg viewBox="0 0 100 100" class="poo-svg" aria-hidden="true">
        <defs>
          <linearGradient id="g7" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#C88B52"/>
            <stop offset="100%" stop-color="#8A5527"/>
          </linearGradient>
        </defs>
        <!-- Splashy puddle -->
        <path d="M12 72 C10 62 22 57 30 60 C32 45 43 32 50 32 C57 32 68 45 70 60 C78 57 90 62 88 72 C86 82 70 86 50 86 C30 86 14 82 12 72 Z"
              fill="url(#g7)" stroke="#4A2715" stroke-width="2.8" stroke-linejoin="round"/>
        <!-- Flying droplets -->
        <path d="M22 38 C22 38 28 45 25 49 C22 52 18 50 18 46 C18 43 22 38 22 38 Z" fill="#B57842" stroke="#4A2715" stroke-width="2"/>
        <path d="M78 36 C78 36 84 43 81 47 C78 50 74 48 74 44 C74 41 78 36 78 36 Z" fill="#B57842" stroke="#4A2715" stroke-width="2"/>
        <circle cx="50" cy="21" r="4.5" fill="#B57842" stroke="#4A2715" stroke-width="2"/>
        <!-- Wide shocked cartoon eyes -->
        <circle cx="40" cy="58" r="5.5" fill="#FFF" stroke="#4A2715" stroke-width="1.5"/>
        <circle cx="60" cy="58" r="5.5" fill="#FFF" stroke="#4A2715" stroke-width="1.5"/>
        <circle cx="40" cy="58" r="2.2" fill="#2B160B"/>
        <circle cx="60" cy="58" r="2.2" fill="#2B160B"/>
        <!-- Shocked O mouth -->
        <ellipse cx="50" cy="72" rx="5.5" ry="6.5" fill="#FF6B6B" stroke="#2B160B" stroke-width="2.2"/>
      </svg>
    `,
  },
];

export function getConsistencyInfo(type) {
  return CONSISTENCY_TYPES.find((c) => c.type === Number(type)) || CONSISTENCY_TYPES[3];
}

export const RATING_META = {
  1: { label: "Rough Ride", emoji: "😣", color: "#E74C3C" },
  2: { label: "Meh...", emoji: "😕", color: "#F39C12" },
  3: { label: "Solid Effort", emoji: "🙂", color: "#F1C40F" },
  4: { label: "Great Relief", emoji: "😄", color: "#2ECC71" },
  5: { label: "Legendary Throne", emoji: "🤩", color: "#9B59B6" },
};

export const LOCATION_PRESETS = [
  { name: "Home", emoji: "🏠", color: "#FF6B6B" },
  { name: "Work", emoji: "🏢", color: "#4ECDC4" },
  { name: "School", emoji: "🏫", color: "#45B7D1" },
  { name: "Restaurant", emoji: "🍽️", color: "#FFA07A" },
  { name: "Friend's Place", emoji: "🛋️", color: "#A29BFE" },
  { name: "Travel", emoji: "✈️", color: "#FDCB6E" },
  { name: "Outdoors", emoji: "🌲", color: "#55EFC4" },
];

export const FRIEND_EMOJIS = ["👑", "🦄", "🐸", "🦊", "🐼", "🐙", "🦖", "🐝", "🌈", "🔥", "🍕", "🚀"];
export const FRIEND_COLORS = [
  "#FF6B6B",
  "#4ECDC4",
  "#845EC2",
  "#FF9671",
  "#00C9A7",
  "#F9A826",
  "#EC4899",
  "#3B82F6",
];
