export function icon(name, size = 20) {
  const paths = {
    sparkle: '<path d="m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4L12 3Z"/>',
    hanger: '<path d="M9 6a3 3 0 0 1 6 0c0 2-3 2-3 4v1L3 17a2 2 0 0 0 1 3h16a2 2 0 0 0 1-3l-9-6"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>',
    edit: '<path d="m16 3 5 5-12 12-6 1 1-6L16 3ZM13 6l5 5"/>',
    upload: '<path d="M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1-4 2 2 0 0 1 1-4h3a3 3 0 0 0 3-3c0-4-4-7-9-7Z"/><circle cx="7" cy="11" r=".6"/><circle cx="10" cy="7" r=".6"/><circle cx="15" cy="7" r=".6"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4M12 14v3"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    shuffle: '<path d="M3 5h3c4 0 8 14 12 14h3M3 19h3C10 19 14 5 18 5h3M18 2l3 3-3 3m0 8 3 3-3 3"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.sparkle}</svg>`;
}
export function garment(category, color, label = '') {
  const paths = {
    top: '<path d="m72 35 24-10q14 20 28 0l24 10 30 32-22 23-14-15v103H78V75L64 90 22 67Z"/><path class="seam" d="M96 25q14 36 28 0M80 166h60M73 36l5 39M147 36l-5 39"/>',
    outerwear: '<path d="m76 30 25-9 9 21 9-21 25 9 30 128-27 7-11-76v93H84V89l-11 76-27-7Z"/><path class="seam" d="m101 21-10 30 19 16 19-16-10-30M110 42v140M88 148h14M118 148h14M85 172h50"/><g fill="#fff" stroke="none"><circle cx="114" cy="84" r="2"/><circle cx="114" cy="109" r="2"/><circle cx="114" cy="134" r="2"/><circle cx="114" cy="159" r="2"/></g>',
    bottom: '<path d="M74 25h72l7 160h-33l-10-103-10 103H67Z"/><path class="seam" d="M74 39h72M110 39v43M77 39q0 23 19 23M142 39q0 23-17 23M70 175h28M122 175h28"/>',
    dress: '<path d="m89 25 12 9h18l12-9 12 19-15 35 34 104H58L92 79 77 44Z"/><path class="seam" d="M92 79h36M101 34q9 13 18 0M85 104l-11 63M135 104l11 63M60 174h100"/>',
    accessory: '<path fill="none" stroke-width="8" d="M78 94V68q0-55 64-20 12 10 0 46"/><path d="M58 85q52-12 104 0l7 79q-60 25-118 0Z"/><path class="seam" d="M58 102q52 18 104 0M60 151q52 20 101 0"/><rect x="102" y="97" width="16" height="14" rx="3" fill="#D1B87C" stroke="none"/>',
    shoes: '<path d="m46 96 34 10 18-25 22 9-6 38 51 15q19 7 15 22H40l-3-32Z"/><path d="m62 55 34 10 18-25 22 9-6 38 51 15q19 7 15 22h-65l-17-12 6-22-22-9-18 25-25-7Z" opacity=".8"/><path class="seam" d="M40 154h138M97 112l20 5M91 122l26 5M105 74l25 5M112 64l19 5"/>',
  };
  return `<svg class="garment" viewBox="0 0 220 210" role="img" aria-label="${label || 'Иллюстрация вещи'}" fill="${color}" stroke="${color}" stroke-linejoin="round" stroke-width="2">${paths[category] || paths.top}</svg>`;
}
