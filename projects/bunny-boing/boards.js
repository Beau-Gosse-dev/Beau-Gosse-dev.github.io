// Coordinates are in a 1200-wide design space. Fold matching halves around x = 600.
export const names = [
  'Cloud Hop',
  'Love Bug',
  'Double Dip',
  'Meow Mix',
  'Star Shower',
  'Butterfly Bop',
  'Donut Day',
  'Wave Rider',
  'Silly Snake',
  'Bunny Ears',
  'Popcorn',
  'Big Dipper',
];

export function layout(level) {
  const pegs = [];
  const put = (x, y, kind = 'b') => pegs.push({ x, y, kind });
  function mirror(x, y, kind) {
    put(x, y, kind);
    if (x !== 600) put(1200 - x, y, kind);
  }
  function line(x, y, x2, y2, kinds, both = false) {
    [...kinds].forEach((k, i) => {
      const t = i / (kinds.length - 1);
      (both ? mirror : put)(x + (x2 - x) * t, y + (y2 - y) * t, k);
    });
  }
  function ring(x, y, rx, ry, kinds, offset = 0, both = false) {
    [...kinds].forEach((k, i) => {
      const a = offset + (Math.PI * 2 * i) / kinds.length;
      (both ? mirror : put)(x + rx * Math.sin(a), y - ry * Math.cos(a), k);
    });
  }
  function pairs(rows) {
    for (const [x, y, k] of rows) mirror(x, y, k);
  }
  // b = blue, p = purple, s = star, z = split
  switch (level) {
    case 0:
      pairs([
        [56, 357],
        [131, 289],
        [220, 253, 's'],
        [313, 268],
        [393, 319, 'z'],
        [475, 369, 'p'],
        [600, 402, 's'],
        [48, 514, 'p'],
        [153, 437],
        [258, 401],
        [361, 447],
        [439, 515, 'p'],
        [528, 560],
        [600, 572, 'p'],
        [142, 580],
        [245, 555, 's'],
        [342, 610],
        [57, 705],
        [150, 745, 'p'],
        [248, 751],
        [340, 719],
        [421, 675, 's'],
        [515, 716],
        [600, 749, 's'],
      ]);
      break;
    case 1:
      pairs([
        [600, 376, 's'],
        [523, 307],
        [442, 254],
        [339, 245, 's'],
        [241, 271],
        [172, 342],
        [155, 443, 'p'],
        [187, 539],
        [260, 604, 's'],
        [342, 662],
        [429, 713],
        [514, 762],
        [600, 807, 's'],
        [48, 320, 'p'],
        [68, 631, 'z'],
        [133, 727],
        [235, 788, 'p'],
        [352, 391, 'z'],
        [273, 467],
        [385, 515, 'p'],
        [493, 446],
        [600, 532, 's'],
        [514, 603],
        [600, 668, 'p'],
      ]);
      break;
    case 2:
      ring(291, 464, 232, 201, 'sbpbbsbbpbbsbb', 0, true);
      ring(291, 464, 108, 93, 'zbpsbb', 0, true);
      pairs([
        [600, 338, 'p'],
        [600, 496, 's'],
        [600, 650, 'z'],
        [69, 668],
        [164, 738, 's'],
        [286, 781],
        [401, 776, 'p'],
        [495, 735],
        [600, 795],
      ]);
      break;
    case 3:
      pairs([
        [600, 385, 'z'],
        [502, 363],
        [414, 348, 'p'],
        [316, 303],
        [233, 242, 's'],
        [201, 342],
        [165, 441],
        [144, 545, 's'],
        [179, 641],
        [267, 710, 'p'],
        [371, 759],
        [480, 779],
        [600, 791, 's'],
        [366, 481, 's'],
        [278, 495, 'p'],
        [454, 495, 'p'],
        [600, 563, 's'],
        [512, 635],
        [600, 689],
        [428, 643],
        [64, 585, 'z'],
        [55, 737],
      ]);
      break;
    case 4:
      for (let r = 0; r < 5; r++) {
        const x = 64 + r * 230;
        line(x + 124, 247, x, 452, r % 2 ? 'bpb' : 'sbb');
        line(x + 124, 580, x, 785, r % 2 ? 'bbs' : 'pbz');
        put(x + 64, 515, r === 2 ? 's' : 'p');
        put(x + 165, 405, 'b');
        put(x - 22, 623, 'b');
      }
      break;
    case 5:
      ring(309, 391, 211, 146, 'sbpbzbsbbpbp', 0, true);
      ring(344, 704, 158, 94, 'bbpsbbpb', 0, true);
      pairs([
        [309, 391, 's'],
        [344, 704, 'z'],
        [600, 358, 'z'],
        [600, 470, 'p'],
        [600, 577, 's'],
        [600, 686, 'p'],
        [600, 788],
        [538, 249],
        [80, 601],
        [60, 743, 's'],
      ]);
      break;
    case 6:
      ring(600, 529, 351, 287, 'spbbsbpbbsbbsbpbbsbb');
      ring(600, 529, 198, 158, 'bzbsbpbsbpbz');
      put(600, 529, 's');
      pairs([
        [84, 296],
        [187, 332, 's'],
        [83, 421, 'p'],
        [135, 529, 'z'],
        [83, 637, 'p'],
        [187, 726, 's'],
        [84, 762],
      ]);
      break;
    case 7:
      for (let r = 0; r < 3; r++) {
        [...['bbsbbpbbbsbp', 'psbbzbbsbbzp', 'bsbpbbsbpbbs'][r]].forEach((k, i) => {
          put(61 + 98 * i, 323 + r * 205 + Math.sin(i * 0.9) * 77, k);
        });
      }
      pairs([
        [181, 248, 'p'],
        [77, 802, 'z'],
        [355, 457],
      ]);
      break;
    case 8:
      line(78, 270, 935, 270, 'bsbbpbbsbb');
      line(935, 516, 240, 516, 'sbpbbzbs');
      line(240, 772, 1110, 772, 'bbzbbpsbbs');
      pairs([
        [290, 392, 's'],
        [140, 396, 'p'],
        [376, 640, 's'],
        [492, 639, 'p'],
      ]);
      for (let i = 1; i < 5; i++) {
        const a = (Math.PI * i) / 5;
        put(935 + 215 * Math.sin(a), 393 - 123 * Math.cos(a), i === 2 ? 'z' : 'p');
        put(240 - 180 * Math.sin(a), 644 - 128 * Math.cos(a), i === 3 ? 'z' : 'b');
      }
      put(600, 395, 'z');
      break;
    case 9:
      pairs([
        [414, 247, 's'],
        [323, 295],
        [300, 390, 'p'],
        [326, 493],
        [427, 440, 's'],
        [513, 489],
        [521, 381],
        [509, 288, 'p'],
        [600, 550, 'z'],
        [434, 550],
        [303, 574, 'z'],
        [219, 648],
        [241, 742, 'p'],
        [341, 792, 's'],
        [452, 804],
        [600, 799],
        [600, 703, 's'],
        [431, 663, 'p'],
        [95, 332, 's'],
        [166, 431],
        [95, 535, 'p'],
        [65, 693],
      ]);
      break;
    case 10:
      ring(230, 389, 173, 139, 'spbzbspbbb', 0, true);
      ring(600, 527, 128, 145, 'zbbsbbsp', 0);
      ring(320, 701, 142, 111, 'sbpsbbpb', 0, true);
      pairs([
        [69, 605],
        [61, 752, 'z'],
        [600, 803, 's'],
        [483, 279, 'p'],
        [600, 253],
      ]);
      break;
    case 11:
      pairs([
        [600, 251, 's'],
        [539, 328],
        [477, 404],
        [372, 410, 'p'],
        [266, 416, 's'],
        [166, 426],
        [247, 498],
        [325, 557],
        [391, 625, 'z'],
        [359, 724],
        [332, 818, 's'],
        [427, 777],
        [520, 737, 'p'],
        [600, 696, 's'],
        [517, 590],
        [465, 503, 's'],
        [600, 477, 'z'],
        [64, 278, 'p'],
        [196, 279],
        [334, 277, 'z'],
        [104, 584, 's'],
        [170, 676],
        [75, 759, 'p'],
      ]);
  }
  return pegs;
}
