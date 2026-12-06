export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface NavHoverState {
  hoveredLink: "features" | "signup" | "dashboard" | "auth" | null;
}

export interface PanelHoverState {
  primaryCta: boolean;
  secondaryLink: boolean;
}

export interface NavLayoutMetrics {
  w: number;
  h: number;
  S: number;
  padX: number;
  logoRect: Rect;
  brandTextX: number;
  brandFontSize: number;
  links: Array<{
    key: "features" | "signup" | "dashboard";
    label: string;
    rect: Rect;
    fontSize: number;
  }>;
  authRect: Rect;
  authLabel: string;
  authFontSize: number;
  showCenterLinks: boolean;
}

export interface PanelLayoutMetrics {
  w: number;
  h: number;
  S: number;
  padX: number;
  eyebrowY: number;
  eyebrowFontSize: number;
  headlineLines: [string, string];
  headlineY: number;
  headlineFontSize: number;
  headlineLineHeight: number;
  subLines: [string, string];
  subY: number;
  subFontSize: number;
  subLineHeight: number;
  primaryCtaRect: Rect;
  primaryCtaRadius: number;
  primaryCtaFontSize: number;
  primaryCtaLabel: string;
  secondaryLinkRect: Rect;
  secondaryLinkFontSize: number;
  secondaryLinkLabel: string;
  footerY: number;
  footerFontSize: number;
}

const FONT_STACK = `"Be Vietnam Pro", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;

function measureTextWidth(text: string, font: string, letterSpacingPx = 0): number {
  if (typeof document === "undefined") {
    return text.length * 10;
  }
  const canvas = (measureTextWidth as any)._c || ((measureTextWidth as any)._c = document.createElement("canvas"));
  const ctx = canvas.getContext("2d");
  if (!ctx) return text.length * 10;
  ctx.font = font;
  const base = ctx.measureText(text).width;
  return base + Math.max(0, text.length - 1) * letterSpacingPx;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function fillTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  letterSpacingPx: number
) {
  if (Math.abs(letterSpacingPx) < 0.05) {
    ctx.fillText(text, x, y);
    return;
  }
  let cursor = x;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    ctx.fillText(ch, cursor, y);
    cursor += ctx.measureText(ch).width + letterSpacingPx;
  }
}

/**
 * Compute shared pixel-exact layout for the Nav Slab (used by BOTH Canvas & DOM homography).
 */
export function computeNavLayout(
  navW: number,
  navH: number,
  S: number,
  isLoggedIn: boolean
): NavLayoutMetrics {
  const uiS = Math.max(0.68, S);
  const padX = Math.max(20, 34 * uiS);
  const logoSize = Math.min(navH * 0.44, Math.max(22, 26 * uiS));
  const logoY = (navH - logoSize) * 0.5;
  const brandFontSize = Math.max(13, 16 * uiS);
  const linkFontSize = Math.max(12, 13.5 * uiS);
  const authFontSize = Math.max(12, 13.5 * uiS);

  const showCenterLinks = navW >= 620;
  const rawLinks: Array<{ key: "features" | "signup" | "dashboard"; label: string }> = [
    { key: "features", label: "Tính năng" },
    { key: "signup", label: "Đăng ký" },
    { key: "dashboard", label: "Không gian học" },
  ];

  const linkFont = `500 ${linkFontSize}px ${FONT_STACK}`;
  const linkGap = Math.max(24, 38 * uiS);
  const measured = rawLinks.map((l) => ({
    ...l,
    tw: measureTextWidth(l.label, linkFont),
  }));
  const totalLinksW =
    measured.reduce((acc, item) => acc + item.tw, 0) + linkGap * (measured.length - 1);

  let cx = (navW - totalLinksW) * 0.5;
  const links = measured.map((item) => {
    const hitPadX = 10;
    const hitH = Math.min(navH - 8, 36);
    const rect: Rect = {
      x: cx - hitPadX,
      y: (navH - hitH) * 0.5,
      w: item.tw + hitPadX * 2,
      h: hitH,
    };
    cx += item.tw + linkGap;
    return {
      key: item.key,
      label: item.label,
      rect,
      fontSize: linkFontSize,
    };
  });

  const authLabel = isLoggedIn ? "Vào Dashboard →" : "Đăng nhập";
  const authFont = `600 ${authFontSize}px ${FONT_STACK}`;
  const authW = measureTextWidth(authLabel, authFont) + Math.max(20, 26 * uiS);
  const authH = Math.min(navH - 12, Math.max(32, 36 * uiS));

  return {
    w: navW,
    h: navH,
    S,
    padX,
    logoRect: { x: padX, y: logoY, w: logoSize, h: logoSize },
    brandTextX: padX + logoSize + Math.max(10, 12 * uiS),
    brandFontSize,
    links,
    authRect: {
      x: navW - padX - authW,
      y: (navH - authH) * 0.5,
      w: authW,
      h: authH,
    },
    authLabel,
    authFontSize,
    showCenterLinks,
  };
}

/**
 * Compute shared pixel-exact layout for the Hero Shard Panel (used by BOTH Canvas & DOM homography).
 */
export function computePanelLayout(
  panelW: number,
  panelH: number,
  S: number,
  isPortrait: boolean,
  isLoggedIn: boolean
): PanelLayoutMetrics {
  const uiS = Math.max(0.66, S);
  const padX = isPortrait ? Math.max(22, panelW * 0.065) : Math.max(36, 68 * S);

  const eyebrowY = panelH * (isPortrait ? 0.11 : 0.14);
  const eyebrowFontSize = Math.max(10, 11.5 * Math.max(0.85, S));

  const headlineLines: [string, string] = ["Quản lý đại học", "trên một màn hình."];
  let headlineFontSize = Math.min(
    panelW * (isPortrait ? 0.095 : 0.074),
    panelH * (isPortrait ? 0.11 : 0.185)
  );
  headlineFontSize = Math.max(30, headlineFontSize);

  // Dynamically ensure neither line ever overflows panel width
  const maxHeadlineW = panelW - padX * 2;
  for (const line of headlineLines) {
    const f = `600 ${headlineFontSize}px ${FONT_STACK}`;
    const w = measureTextWidth(line, f, -0.04 * headlineFontSize);
    if (w > maxHeadlineW && w > 0) {
      headlineFontSize *= (maxHeadlineW / w) * 0.96;
    }
  }

  const headlineLineHeight = headlineFontSize * 1.04;
  const headlineY = eyebrowY + Math.max(24, 34 * uiS);

  const subLines: [string, string] = isPortrait
    ? ["Môn học, lịch học, điểm danh & GPA 4.0.", "Đồng bộ thời gian thực, dữ liệu riêng tư."]
    : [
        "Môn học, lịch học, điểm danh, GPA 4.0 và đồ án nhóm trên một nền tảng.",
        "Đồng bộ thời gian thực, bảo mật riêng tư theo từng tài khoản.",
      ];
  let subFontSize = Math.max(13, Math.min(18, 17 * Math.max(0.78, S)));
  const maxSubW = panelW - padX * 2;
  for (const line of subLines) {
    const w = measureTextWidth(line, `400 ${subFontSize}px ${FONT_STACK}`);
    if (w > maxSubW && w > 0) {
      subFontSize = Math.max(12, subFontSize * (maxSubW / w) * 0.96);
    }
  }
  const subLineHeight = subFontSize * 1.55;
  const subY = headlineY + headlineLineHeight * 2 + Math.max(18, 28 * uiS);

  const primaryCtaLabel = isLoggedIn ? "Vào Dashboard" : "Bắt đầu ngay";
  const primaryCtaFontSize = Math.max(12.5, 13.5 * uiS);
  const primaryCtaW = Math.max(
    132 * uiS,
    measureTextWidth(primaryCtaLabel, `700 ${primaryCtaFontSize}px ${FONT_STACK}`) + 40 * uiS
  );
  const primaryCtaH = Math.max(40, 42 * uiS);
  const primaryCtaRadius = Math.max(6, 6 * uiS); // LEVRN Rule 1.6: sharp 5-10% radius
  const actionsY = subY + subLineHeight * 2 + Math.max(24, 34 * uiS);

  const secondaryLinkLabel = "Khám phá 5 phân hệ →";
  const secondaryLinkFontSize = Math.max(12.5, 13.5 * uiS);
  const secondaryW =
    measureTextWidth(secondaryLinkLabel, `500 ${secondaryLinkFontSize}px ${FONT_STACK}`) + 16;

  const secondaryX = isPortrait ? padX : padX + primaryCtaW + Math.max(20, 28 * uiS);
  const secondaryY = isPortrait ? actionsY + primaryCtaH + 14 : actionsY;

  const footerFontSize = Math.max(10, 11 * Math.max(0.85, S));
  const footerY = panelH - Math.max(22, 32 * uiS);

  return {
    w: panelW,
    h: panelH,
    S,
    padX,
    eyebrowY,
    eyebrowFontSize,
    headlineLines,
    headlineY,
    headlineFontSize,
    headlineLineHeight,
    subLines,
    subY,
    subFontSize,
    subLineHeight,
    primaryCtaRect: {
      x: padX,
      y: actionsY,
      w: primaryCtaW,
      h: primaryCtaH,
    },
    primaryCtaRadius,
    primaryCtaFontSize,
    primaryCtaLabel,
    secondaryLinkRect: {
      x: secondaryX,
      y: secondaryY,
      w: secondaryW,
      h: primaryCtaH,
    },
    secondaryLinkFontSize,
    secondaryLinkLabel,
    footerY,
    footerFontSize,
  };
}

/**
 * Draw the crisp LEVRN Nav Slab artwork onto a transparent high-DPI canvas.
 */
export function drawNavCanvas(
  ctx: CanvasRenderingContext2D,
  layout: NavLayoutMetrics,
  hover: NavHoverState,
  dpr: number
) {
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, layout.w, layout.h);

  // 1. Exact LEVRN Geometric Mark (#C6FF33 rounded-md square + #7D39EB polygon glyph)
  const { x: lx, y: ly, w: lw, h: lh } = layout.logoRect;
  drawRoundedRectPath(ctx, lx, ly, lw, lh, lw * 0.2);
  ctx.fillStyle = "#C6FF33";
  ctx.fill();

  const sc = lw / 512;
  ctx.beginPath();
  ctx.moveTo(lx + 120 * sc, ly + 227 * sc);
  ctx.lineTo(lx + 199 * sc, ly + 227 * sc);
  ctx.lineTo(lx + 231 * sc, ly + 313 * sc);
  ctx.lineTo(lx + 243 * sc, ly + 313 * sc);
  ctx.lineTo(lx + 310 * sc, ly + 133 * sc);
  ctx.lineTo(lx + 391 * sc, ly + 133 * sc);
  ctx.lineTo(lx + 295 * sc, ly + 378 * sc);
  ctx.lineTo(lx + 179 * sc, ly + 378 * sc);
  ctx.closePath();
  ctx.fillStyle = "#7D39EB";
  ctx.fill();

  // Brand name "LEVRN"
  ctx.font = `800 ${layout.brandFontSize}px ${FONT_STACK}`;
  ctx.fillStyle = "rgba(244, 245, 249, 0.96)";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  fillTrackedText(ctx, "LEVRN", layout.brandTextX, layout.h * 0.5 + 0.5, 0.06 * layout.brandFontSize);

  // 2. Center navigation links
  if (layout.showCenterLinks) {
    for (const item of layout.links) {
      const isHovered = hover.hoveredLink === item.key;
      ctx.font = `500 ${item.fontSize}px ${FONT_STACK}`;
      ctx.fillStyle = isHovered ? "rgba(255, 255, 255, 0.98)" : "rgba(255, 255, 255, 0.60)";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(item.label, item.rect.x + item.rect.w * 0.5, item.rect.y + item.rect.h * 0.5 + 0.5);
    }
  }

  // 3. Right action ("Đăng nhập" / "Vào Dashboard →")
  const authHovered = hover.hoveredLink === "auth";
  const ar = layout.authRect;
  drawRoundedRectPath(ctx, ar.x, ar.y, ar.w, ar.h, 6);
  ctx.fillStyle = authHovered ? "#7D39EB" : "rgba(255, 255, 255, 0.07)";
  ctx.fill();
  ctx.strokeStyle = authHovered ? "#9A66F5" : "rgba(255, 255, 255, 0.18)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = `600 ${layout.authFontSize}px ${FONT_STACK}`;
  ctx.fillStyle = authHovered ? "#FFFFFF" : "rgba(244, 245, 249, 0.92)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(layout.authLabel, ar.x + ar.w * 0.5, ar.y + ar.h * 0.5 + 0.5);

  ctx.restore();
}

/**
 * Draw the Hero Shard Panel content onto a transparent high-DPI canvas.
 * The texture is sliced & UV-mapped across the 5 glass shards in Three.js!
 */
export function drawPanelCanvas(
  ctx: CanvasRenderingContext2D,
  layout: PanelLayoutMetrics,
  hover: PanelHoverState,
  dpr: number
) {
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, layout.w, layout.h);

  // Subtle architectural corner crosshair marks (Sharp Tech aesthetic)
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 1;
  const cm = 10;
  // Top-right micro crosshair
  const rx = layout.w - layout.padX;
  const ry = layout.eyebrowY;
  ctx.beginPath();
  ctx.moveTo(rx - cm, ry);
  ctx.lineTo(rx, ry);
  ctx.moveTo(rx, ry - cm * 0.5);
  ctx.lineTo(rx, ry + cm * 0.5);
  ctx.stroke();

  // 1. Eyebrow: lime square indicator + "LEVRN · STUDY OS"
  const dotSize = Math.max(5, 6 * Math.max(0.85, layout.S));
  ctx.fillStyle = "#C6FF33";
  ctx.fillRect(layout.padX, layout.eyebrowY - dotSize * 0.55, dotSize, dotSize);

  ctx.font = `600 ${layout.eyebrowFontSize}px ${FONT_STACK}`;
  ctx.fillStyle = "rgba(255, 255, 255, 0.44)";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  fillTrackedText(
    ctx,
    "LEVRN · STUDY OS",
    layout.padX + dotSize + 10,
    layout.eyebrowY,
    layout.eyebrowFontSize * 0.2
  );

  // 2. Headline (2 lines, #ECECF2 -> #B6B6C2 vertical gradient)
  const hTop = layout.headlineY;
  const hBottom = layout.headlineY + layout.headlineLineHeight * 2;
  const grad = ctx.createLinearGradient(0, hTop, 0, hBottom);
  grad.addColorStop(0, "#ECECF2");
  grad.addColorStop(1, "#B6B6C2");

  ctx.font = `600 ${layout.headlineFontSize}px ${FONT_STACK}`;
  ctx.fillStyle = grad;
  ctx.textBaseline = "top";
  ctx.textAlign = "left";

  const trackingPx = -0.04 * layout.headlineFontSize;
  fillTrackedText(ctx, layout.headlineLines[0], layout.padX, layout.headlineY, trackingPx);
  fillTrackedText(
    ctx,
    layout.headlineLines[1],
    layout.padX,
    layout.headlineY + layout.headlineLineHeight,
    trackingPx
  );

  // 3. Concise two-line product capability statement (56% white)
  ctx.font = `400 ${layout.subFontSize}px ${FONT_STACK}`;
  ctx.fillStyle = "rgba(255, 255, 255, 0.56)";
  ctx.textBaseline = "top";
  ctx.fillText(layout.subLines[0], layout.padX, layout.subY);
  ctx.fillText(layout.subLines[1], layout.padX, layout.subY + layout.subLineHeight);

  // 4. Primary CTA button (Light #F4F5F9 -> turns LEVRN Lime #C6FF33 on hover, sharp 6px radius)
  const cta = layout.primaryCtaRect;
  drawRoundedRectPath(ctx, cta.x, cta.y, cta.w, cta.h, layout.primaryCtaRadius);
  ctx.fillStyle = hover.primaryCta ? "#C6FF33" : "#F0F1F5";
  ctx.fill();

  ctx.font = `700 ${layout.primaryCtaFontSize}px ${FONT_STACK}`;
  ctx.fillStyle = "#0D0E12";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(layout.primaryCtaLabel, cta.x + cta.w * 0.5, cta.y + cta.h * 0.5 + 0.5);

  // 5. Secondary Shatter link ("Khám phá 5 phân hệ →", underlines on hover)
  const sec = layout.secondaryLinkRect;
  ctx.font = `500 ${layout.secondaryLinkFontSize}px ${FONT_STACK}`;
  ctx.fillStyle = hover.secondaryLink ? "#FFFFFF" : "rgba(255, 255, 255, 0.78)";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const secTextX = sec.x + 4;
  const secTextY = sec.y + sec.h * 0.5 + 0.5;
  ctx.fillText(layout.secondaryLinkLabel, secTextX, secTextY);

  if (hover.secondaryLink) {
    const lineW = ctx.measureText(layout.secondaryLinkLabel).width;
    ctx.strokeStyle = "#C6FF33";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(secTextX, secTextY + layout.secondaryLinkFontSize * 0.65);
    ctx.lineTo(secTextX + lineW, secTextY + layout.secondaryLinkFontSize * 0.65);
    ctx.stroke();
  }

  // 6. Bottom-left & Bottom-right micro marks (11·S px, 35% white)
  ctx.font = `500 ${layout.footerFontSize}px ${FONT_STACK}`;
  ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillText("© LEVRN Studio", layout.padX, layout.footerY);

  ctx.textAlign = "right";
  ctx.fillText("REAL-TIME ACADEMIC OS", layout.w - layout.padX, layout.footerY);

  ctx.restore();
}
