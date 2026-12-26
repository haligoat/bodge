// Getting an order to its owner: free meet-ups near Cupertino, USPS everywhere else. And the sales tax line. Used by the shop, the server and order-link/orders.mjs.
window.BODGE_SHIP = {
  // ZIP codes whose middle is within 10 miles of the middle of Cupertino (looked up Dec 26 2026).
  near: "94022 94024 94040 94041 94043 94085 94086 94087 94089 94305 94306 95002 95008 95009 95011 95014 95015 95030 95032 95036 95050 95051 95052 95053 95054 95055 95056 95070 95071 95110 95112 95113 95114 95115 95117 95118 95124 95125 95126 95128 95129 95130 95131 95134 95137 95150 95154 95155 95157 95158 95159 95161 95190 95191 95192 95194 95196".split(" "),
  // Santa Clara County, for sales tax. ZIP codes that cross the county line count as inside.
  county: "94022 94024 94035 94039-94043 94085-94089 94301-94306 94309 95002 95008-95009 95011 95013-95015 95020-95021 95026 95030-95033 95035-95038 95042 95044 95046 95050-95056 95070-95071 95101-95196".split(" "),
  // USPS commercial prices from Jan 17 2027, the 11% fuel charge included: one row per pound (1 to 10), zones 1 to 9.
  // You only pay these if you buy the label online (USPS Click-N-Ship or Pirate Ship, both free). The post office counter costs more.
  ground: [[8.85, 8.90, 9.16, 9.27, 9.73, 10.62, 10.78, 11.30, 11.30], [9.15, 9.21, 9.36, 9.55, 10.87, 12.61, 12.79, 13.63, 13.63], [9.66, 9.67, 10.06, 10.64, 12.60, 14.80, 15.07, 16.66, 16.66], [10.16, 10.39, 10.67, 11.60, 13.99, 16.52, 16.85, 19.07, 19.07], [10.67, 10.72, 11.04, 12.00, 14.69, 17.30, 17.69, 20.31, 20.31],
    [10.88, 10.94, 11.29, 12.58, 15.55, 18.39, 18.83, 21.90, 21.90], [10.96, 11.00, 11.57, 12.96, 16.23, 19.23, 19.80, 23.10, 23.10], [11.07, 11.20, 12.51, 13.54, 16.87, 19.98, 20.65, 24.23, 24.23], [11.99, 12.25, 13.50, 14.86, 17.55, 20.83, 21.61, 25.50, 25.50], [12.98, 13.35, 14.35, 15.73, 18.26, 21.72, 22.58, 26.82, 26.82]],
  priority: [[10.33, 10.64, 11.10, 11.89, 14.82, 15.43, 16.07, 16.22, 34.62], [10.48, 10.80, 11.26, 12.41, 15.05, 16.35, 17.39, 17.46, 37.25], [10.88, 11.18, 12.37, 14.99, 17.66, 20.10, 21.87, 21.93, 46.82], [12.63, 12.91, 14.40, 16.86, 21.20, 26.12, 28.54, 28.59, 61.02], [13.11, 13.30, 14.99, 17.73, 22.95, 28.09, 31.02, 31.11, 66.39],
    [13.91, 13.99, 15.63, 18.80, 24.60, 30.01, 33.42, 34.02, 72.58], [14.41, 14.62, 16.00, 19.41, 27.51, 32.29, 36.23, 37.28, 79.56], [14.75, 14.89, 16.49, 19.97, 28.62, 33.59, 37.95, 39.60, 84.53], [15.12, 15.26, 17.74, 20.48, 29.65, 34.79, 39.55, 41.85, 89.30], [16.24, 16.39, 18.66, 21.98, 30.68, 35.98, 41.13, 44.01, 93.93]],
  long: { ground: [5.25, 12], priority: [5.25, 24] },   // extra for a box over 22 inches, and over 30
  box: 1.5,                                             // a box and padding (estimated)
  // USPS zones from Cupertino (950), by the first 3 digits of the ZIP: the USPS Domestic Zone Chart, Dec 1 2026.
  zones: "005-089:8 090-099:8 100-212:8 214-268:8 270-342:8 344:8 346-347:8 349-352:8 354-374:8 375:7 376-379:8 380-381:7 382-385:8 386-387:7 388:8 389:7 390:8 391-392:7 393-395:8 396:7 397-418:8 420-427:8 430-498:8 499-510:7 511:6 512-516:7 520-528:7 530-531:7 532:8 534:8 535:7 537-540:7 541-543:8 544-551:7 553-567:7 570-577:6 580-582:7 583-588:6 590-591:5 592-593:6 594:5 595:6 596-599:5 600:8 601:7 602-604:8 605:7 606-609:8 610-617:7 618-619:8 620:7 622-623:7 624:8 625-631:7 633-641:7 644-658:7 660-662:7 664-666:6 667:7 668-672:6 673:7 674-681:6 683-693:6 700-701:8 703-704:8 705-708:7 710-714:7 716-729:7 730-731:6 733:7 734-740:6 741:7 743-745:7 746:6 747:7 748:6 749-759:7 760-764:6 765-767:7 768-769:6 770:7 772-787:7 788:6 789:7 790-798:6 799-806:5 807-808:6 809-816:5 820-832:5 833:4 834-835:5 836-837:4 838:5 840:5 841-844:4 845:5 846-847:4 850:4 851:5 852-853:4 855-857:5 859:5 860:4 863-864:4 865:5 870-871:5 873-880:5 881-882:6 883-885:5 889-891:4 893-894:4 895:3 897:3 898:4 900-908:3 910-918:3 919-922:4 923-924:3 925-926:4 927-928:3 930-931:3 932:2 933:3 934:2 935:3 936-938:2 939:1 940-941:2 942:3 943-949:2 950-951:1 952-953:2 954-955:3 956:2 957:3 958:2 959:3 960:4 961:3 962-966:8 967-968:8 969:9 970-971:4 972:5 973-979:4 980-986:5 988-994:5 995-997:8 998:7 999:6",
  states: "005:NY 006-007:PR 008:VI 009:PR 010-027:MA 028-029:RI 030-038:NH 039-049:ME 050-054:VT 055:MA 056-059:VT 060-069:CT 070-089:NJ 090-099:AE 100-149:NY 150-196:PA 197-199:DE 200:DC 201:VA 202-205:DC 206-219:MD 220-246:VA 247-268:WV 270-289:NC 290-299:SC 300-319:GA 320-339:FL 340:AA 341-349:FL 350-369:AL 370-385:TN 386-397:MS 398-399:GA 400-427:KY 430-459:OH 460-479:IN 480-499:MI 500-528:IA 530-549:WI 550-567:MN 570-577:SD 580-588:ND 590-599:MT 600-629:IL 630-658:MO 660-679:KS 680-693:NE 700-714:LA 716-729:AR 730-732:OK 733:TX 734-749:OK 750-799:TX 800-816:CO 820-831:WY 832-838:ID 840-847:UT 850-865:AZ 870-884:NM 885:TX 889-898:NV 900-961:CA 962-966:AP 967-968:HI 969:GU 970-979:OR 980-994:WA 995-999:AK",
  // How heavy and how long a build is, worked out from the real case files (solid plastic, so it errs on the heavy side). One u2 is the room one key takes.
  grams: { case: 50, casePerU2: 4.7, boardPerU2: 1.27, key: 4.5, knob: 12, rest: 40, box: 100, boxPerU2: 1.7 }, edge: 65,   // edge: mm of case and padding around the keys
};
(() => {
  const S = window.BODGE_SHIP, r2 = n => Math.round(n * 100) / 100;
  const table = s => { const m = {}; for (const e of s.split(" ")) { const [r, v] = e.split(":"), [a, b = a] = r.split("-"); for (let n = +a; n <= +b; n++) m[n] = v; } return m; };
  const zone = table(S.zones), state = table(S.states), near = new Set(S.near);
  /** What we know about a ZIP code, or null if USPS has no such area. */
  window.bodgeZip = zip => { const n = +String(zip).slice(0, 3); return /^\d{5}$/.test(zip) && zone[n] && state[n] ? { zip, state: state[n], zone: +zone[n], local: near.has(zip) } : null; };
  /** lines: [{ layout, qty }]. The boxes it takes, the pounds each one weighs (rounded up, as USPS does) and the longest side in inches. */
  window.bodgeParcel = lines => {
    const g = S.grams; let sum = 0, mm = 0;
    for (const { layout: L, qty } of lines) {
      const span = (a, s) => Math.max(...L.map(i => i[a] + i[s])) - Math.min(...L.map(i => i[a])), W = span("x", "w"), H = span("y", "h"), area = W * H, knobs = L.filter(i => i.t === "e").length;
      sum += qty * (g.case + g.rest + g.box + area * (g.casePerU2 + g.boardPerU2 + g.boxPerU2) + (L.length - knobs) * g.key + knobs * g.knob); mm = Math.max(mm, W * 19.05 + S.edge, H * 19.05 + S.edge);
    }
    const boxes = Math.max(1, Math.ceil(sum / 4535)); return { boxes, lb: Math.min(10, Math.max(1, Math.ceil(sum / boxes / 453.6))), inches: Math.ceil(mm / 25.4) };
  };
  /** Every way to get these builds to a ZIP code, lowest price first. null: no such ZIP. */
  window.bodgeShip = (zip, lines) => {
    const z = window.bodgeZip(zip); if (!z || !lines.length) return null;
    const p = window.bodgeParcel(lines), far = ["AK", "HI", "PR", "VI", "GU", "AE", "AP", "AA"].includes(z.state);
    const usps = id => r2(p.boxes * (S[id][p.lb - 1][z.zone - 1] + (p.inches > 30 ? S.long[id][1] : p.inches > 22 ? S.long[id][0] : 0) + S.box));
    return { ...z, parcel: p, options: [...(z.local ? [{ id: "local", name: "Local meet-up", note: "Free. We agree on a time and a public place by email.", price: 0 }] : []),
      { id: "ground", name: "USPS Ground Advantage", note: far ? "Tracked. Can take a few weeks this far away." : "Tracked, about 2 to 5 business days.", price: usps("ground") },
      { id: "priority", name: "USPS Priority Mail", note: far ? "Tracked. The quicker way this far away." : "Tracked, about 2 to 3 business days.", price: usps("priority") }].map(o => ({ ...o, key: `ship:${o.id}:${zip}` })) };
  };
  /** The sales tax line of an order, or null if none is due. It holds the rate and the price of the box ("tax:9.75:1.5"); bodgeTaxDue turns it into dollars. */
  window.bodgeTax = (zip, way, boxes, at) => {
    const T = window.BODGE.tax, z = window.bodgeZip(zip), local = way === "local"; if (!T.since || new Date(at || Date.now()) < new Date(T.since) || !z || (!local && z.state !== "CA")) return null;
    const rate = local || S.county.some(r => { const [a, b = a] = r.split("-"); return +zip >= +a && +zip <= +b; }) ? T.home : T.state;
    return { key: `tax:${rate}:${local ? 0 : r2(boxes * S.box)}`, qty: 1, name: `Sales tax, ${rate}%`, price: 0 };
  };
  window.bodgeIsTax = key => /^tax:\d{1,2}(\.\d{1,3})?:\d{1,4}(\.\d{1,2})?$/.test(key);
  window.bodgeIsShip = key => /^ship:(local|ground|priority):\d{5}$/.test(key);
})();
