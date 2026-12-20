// Hand-drawn layers, with deterministic skyline and rain.
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
export function scene({ animal, color, scene }) {
  const [sky, haze, tower] = {
    rain: ["#45487b", "#e29ba5", "#49466c"],
    sun: ["#72bfc8", "#ffe2a4", "#888195"],
    night: ["#18193e", "#63539a", "#272645"],
  }[scene];
  const fur = { black: "#272237", cream: "#fff0cf", brown: "#a15641" }[color];
  const ink = color === "black" ? "#ffe4a5" : "#342337";
  const ears =
    animal === "cat"
      ? '<path d="M-56 -24L-52 -73Q-50 -78 -19 -47H19Q50 -78 52 -73L56 -24Z"/>'
      : repeat(2, (i) =>
          animal === "bear"
            ? '<circle cx="' + (i ? 44 : -44) + '" cy="-39" r="22"/>'
            : '<ellipse cx="' + (i ? 24 : -24) + '" cy="-63" rx="16" ry="48"/>',
        );
  return `<svg viewBox="0 0 800 430" width="100%" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
 <defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${haze}"/></linearGradient>
 <radialGradient id="glow"><stop stop-color="#ffdc8a" stop-opacity=".85"/><stop offset="1" stop-color="#ffac68" stop-opacity="0"/></radialGradient>
 <linearGradient id="desk" x2="0.9" y2=".2"><stop stop-color="#c37154"/><stop offset="1" stop-color="#693f53"/></linearGradient>
 </defs>
 <path fill="url(#sky)" d="M0 0H800V360H0Z"/>
 <circle fill="url(#glow)" cx="510" cy="106" r="110"/>
 <circle fill="#ffe4b1" cx="510" cy="106" r="${scene === "night" ? 24 : 39}"/>
 ${repeat(55, (i) => `<circle fill="#fffad6" opacity=".65" cx="${(i * 189) % 800}" cy="${(i * i * 17) % 175}" r="${(i % 3) * 0.7}"/>`)}
 <path fill="#efc1c3" opacity=".48" d="M240 123q16-15 46-11q20-38 65-16q25-3 40 15q29 2 42 12ZM460 155q25-22 58-17q44-35 76 0q40-8 60 17Z"/>
 ${repeat(2, (j) =>
   repeat(18, (i) => {
     const y = 134 + ((i * i * 71 + j * 49) % 106) + j * 75;
     return `<g transform="translate(${i * 49 - 20} ${y})" fill="${tower}" opacity="${j ? 1 : 0.6}"><path d="M0 230V0H12V-9H33V0H48V230Z"/>${repeat(24, (k) => ((k * 17 + i * 9) % 7 < 3 ? `<rect x="${7 + (k % 3) * 13}" y="${10 + Math.floor(k / 3) * 15}" width="6" height="8" fill="#ffce87" opacity=".8"/>` : ""))}</g>`;
   }),
 )}
 ${scene === "rain" ? repeat(165, (i) => `<path d="M${(i * 137) % 800} ${(i * i * 71) % 350}l-4 15" stroke="#eeeaff" opacity=".32"/>`) : ""}
 <path stroke="#342942" stroke-width="14" d="M213 0V350M600 0V350M0 312H800"/>
 <path stroke="#342942" stroke-width="3" fill="none" d="M0 4Q365 146 800 4"/>
 ${repeat(13, (i) => {
   const x = i * 64 + 7,
     y = 5 + x * (800 - x) * 0.00044;
   return `<circle cx="${x}" cy="${y}" r="23" fill="url(#glow)"/><circle cx="${x}" cy="${y}" r="5" fill="#ffedb2"/>`;
 })}
 <path fill="#38273b" d="M0 337H800V430H0Z"/>
 <path fill="url(#desk)" d="M0 348H800V430H0Z"/>
 <path fill="#342538" d="M50 360L28 261L117 161L129 173L47 266L69 360Z"/>
 <path fill="#f09a51" d="M99 178Q145 110 178 189L194 208L92 186Z"/>
 <ellipse cx="145" cy="198" rx="47" ry="7" fill="#fff7ab" transform="rotate(13 145 198)"/>
 <circle cx="160" cy="260" r="158" fill="url(#glow)"/>
 <ellipse fill="#3d293f" cx="70" cy="359" rx="60" ry="11"/>
 ${repeat(3, (i) => `<g transform="translate(${95 + (i % 2) * 16} ${350 - i * 24})"><rect width="156" height="24" rx="6" fill="${["#3b425a", "#ce6954", "#628580"][i]}"/><path stroke="#ffdda7" stroke-width="13" d="M20 12H154"/></g>`)}
 <g transform="translate(410 366)"><path d="M-115 0Q-42 -12 0 4Q32 -10 115 0L147 47Q53 35 0 50Q-55 34 -147 47Z" fill="#ffe2ad" stroke="#7e4951" stroke-width="5"/>
 <path stroke="#d8a47f" stroke-width="3" d="M0 4V48M-94 12L-23 16M-102 22L-36 26M23 16L94 11M24 26L69 23"/></g>
 <g transform="translate(464 288)" fill="${fur}">
 <ellipse cy="48" rx="52" ry="56"/>${ears}<rect x="-59" y="-49" width="118" height="94" rx="46"/>
 <path stroke="${ink}" fill="none" stroke-width="4" stroke-linecap="round" d="M-35 1q8 10 16 0M19 1q8 10 16 0M-8 14q4 6 8 0q4 6 8 0"/>
 <path fill="#ed947f" d="M-5 8H5L0 14Z"/>
 <path fill="none" stroke="#f5a849" stroke-width="10" d="M-37 39Q0 53 37 39"/>
 <circle cy="53" r="7" fill="#ffdc72"/>
 <ellipse cx="-33" cy="84" rx="19" ry="12"/><ellipse cx="33" cy="84" rx="19" ry="12"/></g>
 <g transform="translate(596 327)">
 <path d="M50 8Q94 3 78 29Q73 40 54 37" stroke="#e9aa7d" stroke-width="9" fill="none"/>
 <path fill="#f39d70" d="M0 0H62V39Q59 60 31 59Q2 60 0 39Z"/><ellipse cx="31" rx="31" ry="9" fill="#faddaf"/><ellipse cx="31" cy="2" rx="26" ry="6" fill="#593647"/>
 <path stroke="#fff" opacity=".55" stroke-width="4" fill="none" d="M26 -18q-16-12 0-25t0-27M40 -19q-9-11 2-20"/></g>
 <g fill="#32565c">${repeat(9, (i) => `<ellipse cx="761" cy="221" rx="24" ry="98" transform="rotate(${i * 21 - 80} 761 314)" fill="${i % 2 ? "#426c69" : "#284c54"}"/>`)}
 <path fill="#eb9064" d="M706 291H811L800 357H719Z"/>
 </svg>`;
}
