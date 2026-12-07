import * as THREE from "three";

export interface PassTextureData {
  fullName: string;
  email: string;
  avatarUrl?: string;
  memberId: string;
  statusLabel: string;
  university: string;
  location: string;
  skills: string[];
  applicationsCount: number;
  interviewsCount: number;
}

const TEX_W = 768;
const TEX_H = 1024;
const FONT_FAMILY =
  'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
const MONO_FAMILY =
  'ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace';

const BARCODE_BARS = [
  5, 3, 8, 3, 3, 5, 3, 9, 5, 3, 3, 5, 8, 3, 5, 3, 3, 8, 3, 5, 5, 3, 3, 5, 8, 3,
  3, 5, 3, 8, 5, 3, 5, 3, 3, 8, 3, 5, 3, 7,
];

function drawTruncatedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number
) {
  if (ctx.measureText(text).width <= maxWidth) {
    ctx.fillText(text, x, y);
    return;
  }
  let clipped = text;
  while (clipped.length > 1 && ctx.measureText(`${clipped}…`).width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  ctx.fillText(`${clipped}…`, x, y);
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "WS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function createFrontPassTexture(
  data: PassTextureData
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = TEX_W;
  canvas.height = TEX_H;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Crisp off-white paper card (#faf9f6)
    ctx.fillStyle = "#faf9f6";
    ctx.fillRect(0, 0, TEX_W, TEX_H);

    // Subtle editorial dot-grid pattern
    ctx.fillStyle = "rgba(11, 12, 11, 0.055)";
    for (let y = 26; y < TEX_H - 160; y += 28) {
      for (let x = 26; x < TEX_W - 26; x += 28) {
        ctx.beginPath();
        ctx.arc(x, y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Top punch slot
    const slotW = 128;
    const slotH = 26;
    ctx.fillStyle = "#e6e4df";
    ctx.beginPath();
    ctx.roundRect((TEX_W - slotW) / 2, 42, slotW, slotH, 13);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.12)";
    ctx.lineWidth = 2;
    ctx.stroke();

    const padX = 58;

    // Top Header Row: workslop left + ACTIVE green pill right
    ctx.textBaseline = "top";
    ctx.fillStyle = "#0b0c0b";
    ctx.font = `700 44px ${FONT_FAMILY}`;
    ctx.fillText("workslop", padX, 112);

    // Active green status pill
    const pillW = 148;
    const pillH = 40;
    const pillX = TEX_W - padX - pillW;
    const pillY = 114;
    ctx.fillStyle = "#dff3e7";
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 20);
    ctx.fill();

    ctx.fillStyle = "#22a055";
    ctx.beginPath();
    ctx.arc(pillX + 24, pillY + 20, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#17643a";
    ctx.font = `700 18px ${FONT_FAMILY}`;
    ctx.fillText("ACTIVE", pillX + 42, pillY + 11);

    // Oversized Editorial Identity Block: Initials Crest + 2-Line Bold Name
    const crestSize = 96;
    const crestY = 216;
    ctx.fillStyle = "#3b34a4";
    ctx.beginPath();
    ctx.roundRect(padX, crestY, crestSize, crestSize, 26);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = `700 38px ${FONT_FAMILY}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      getInitials(data.fullName),
      padX + crestSize / 2,
      crestY + crestSize / 2 + 2
    );
    ctx.textAlign = "left";
    ctx.textBaseline = "top";

    // Role / Pass eyebrow next to crest
    ctx.fillStyle = "#8a8b8a";
    ctx.font = `600 18px ${FONT_FAMILY}`;
    ctx.fillText("CAREER PASS  ·  2026", padX + crestSize + 24, crestY + 12);

    // Status pill next to crest
    ctx.fillStyle = "#0b0c0b";
    ctx.font = `600 28px ${FONT_FAMILY}`;
    drawTruncatedText(
      ctx,
      data.statusLabel,
      padX + crestSize + 24,
      crestY + 42,
      TEX_W - (padX + crestSize + 24) - padX
    );

    // Oversized 2-line editorial name
    const nameParts = data.fullName.trim().split(/\s+/).filter(Boolean);
    const firstLine = nameParts[0] ?? "Student";
    const secondLine = nameParts.slice(1).join(" ");

    ctx.fillStyle = "#0b0c0b";
    ctx.font = `700 72px ${FONT_FAMILY}`;
    drawTruncatedText(ctx, firstLine, padX, 360, TEX_W - padX * 2);

    if (secondLine) {
      ctx.fillStyle = "#0b0c0b";
      ctx.font = `700 58px ${FONT_FAMILY}`;
      drawTruncatedText(ctx, secondLine, padX, 444, TEX_W - padX * 2);
    }

    // University / Email subtitle
    const subLine = data.university.trim() || data.email;
    ctx.fillStyle = "#747574";
    ctx.font = `500 26px ${FONT_FAMILY}`;
    drawTruncatedText(
      ctx,
      subLine,
      padX,
      secondLine ? 524 : 454,
      TEX_W - padX * 2
    );

    // Clean warm-cream 3-column metrics strip
    const stripY = 636;
    const stripH = 156;
    ctx.fillStyle = "#f2f1ee";
    ctx.beginPath();
    ctx.roundRect(padX, stripY, TEX_W - padX * 2, stripH, 24);
    ctx.fill();

    const innerW = TEX_W - padX * 2;
    const colW = innerW / 3;

    const metrics = [
      { label: "MEMBER ID", value: data.memberId.replace("WKS-", "#") },
      { label: "APPLIED", value: String(data.applicationsCount) },
      { label: "INTERVIEWS", value: String(data.interviewsCount) },
    ];

    metrics.forEach((m, idx) => {
      const cx = padX + idx * colW + 26;
      if (idx > 0) {
        ctx.strokeStyle = "#ddddd7";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padX + idx * colW, stripY + 28);
        ctx.lineTo(padX + idx * colW, stripY + stripH - 28);
        ctx.stroke();
      }
      ctx.fillStyle = "#8a8b8a";
      ctx.font = `600 17px ${FONT_FAMILY}`;
      ctx.fillText(m.label, cx, stripY + 34);

      ctx.fillStyle = "#0b0c0b";
      ctx.font = `700 38px ${MONO_FAMILY}`;
      ctx.fillText(m.value, cx, stripY + 72);
    });

    // Bottom dark barcode footer
    const footerH = 152;
    const footerY = TEX_H - footerH;
    ctx.fillStyle = "#16171a";
    ctx.fillRect(0, footerY, TEX_W, footerH);

    let bx = padX;
    const barTop = footerY + 38;
    const barH = 74;
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    for (const barW of BARCODE_BARS) {
      if (bx + barW > TEX_W - 235) break;
      ctx.fillRect(bx, barTop, barW, barH);
      bx += barW + 5;
    }

    ctx.textAlign = "right";
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 26px ${FONT_FAMILY}`;
    ctx.fillText("workslop", TEX_W - padX, footerY + 46);
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.font = `500 18px ${MONO_FAMILY}`;
    ctx.fillText(data.memberId, TEX_W - padX, footerY + 82);
    ctx.textAlign = "left";
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;

  const avatarUrl = data.avatarUrl?.trim();
  if (ctx && avatarUrl && typeof window !== "undefined") {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.referrerPolicy = "no-referrer";
    img.onload = () => {
      const padX = 58;
      const crestSize = 96;
      const crestY = 216;
      const scale = Math.max(crestSize / img.width, crestSize / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const drawX = padX + (crestSize - drawW) / 2;
      const drawY = crestY + (crestSize - drawH) / 2;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(padX, crestY, crestSize, crestSize, 26);
      ctx.clip();
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
      ctx.restore();
      texture.needsUpdate = true;
    };
    img.src = avatarUrl;
  }

  return texture;
}

export function createBackPassTexture(
  data: PassTextureData
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = TEX_W;
  canvas.height = TEX_H;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Sleek dark obsidian back face (#141518)
    ctx.fillStyle = "#141518";
    ctx.fillRect(0, 0, TEX_W, TEX_H);

    // Subtle dot grid
    ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
    for (let y = 32; y < TEX_H - 32; y += 30) {
      for (let x = 32; x < TEX_W - 32; x += 30) {
        ctx.beginPath();
        ctx.arc(x, y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Top punch slot
    ctx.fillStyle = "#0b0c0d";
    ctx.beginPath();
    ctx.roundRect((TEX_W - 128) / 2, 42, 128, 26, 13);
    ctx.fill();

    const padX = 58;
    ctx.textBaseline = "top";

    // Header
    ctx.fillStyle = "rgba(255, 255, 255, 0.48)";
    ctx.font = `600 18px ${FONT_FAMILY}`;
    ctx.fillText("VERIFIED CANDIDATE PROFILE", padX, 118);

    ctx.fillStyle = "#ffffff";
    ctx.font = `700 40px ${FONT_FAMILY}`;
    drawTruncatedText(ctx, data.fullName, padX, 152, TEX_W - padX * 2);

    ctx.fillStyle = "rgba(255, 255, 255, 0.62)";
    ctx.font = `500 24px ${FONT_FAMILY}`;
    const locLine = `${data.statusLabel}  ·  ${data.location.trim() || "Philippines"}`;
    drawTruncatedText(ctx, locLine, padX, 208, TEX_W - padX * 2);

    // Divider
    ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX, 272);
    ctx.lineTo(TEX_W - padX, 272);
    ctx.stroke();

    // Top Skills section
    ctx.fillStyle = "rgba(255, 255, 255, 0.48)";
    ctx.font = `600 18px ${FONT_FAMILY}`;
    ctx.fillText("CORE SKILLS", padX, 308);

    const displaySkills =
      data.skills.length > 0
        ? data.skills.slice(0, 8)
        : ["Add skills in Settings"];

    let pillX = padX;
    let pillY = 350;
    ctx.font = `600 22px ${FONT_FAMILY}`;

    for (const skill of displaySkills) {
      const label = skill.length > 18 ? `${skill.slice(0, 17)}…` : skill;
      const textW = ctx.measureText(label).width;
      const boxW = textW + 36;
      const boxH = 48;

      if (pillX + boxW > TEX_W - padX) {
        pillX = padX;
        pillY += 62;
      }
      if (pillY > 560) break;

      ctx.fillStyle = "rgba(255, 255, 255, 0.1)";
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, boxW, boxH, 24);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.fillText(label, pillX + 18, pillY + 12);
      pillX += boxW + 14;
    }

    // Bottom QR-style verification block + slogan
    const cardY = 668;
    const cardH = 264;
    ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
    ctx.beginPath();
    ctx.roundRect(padX, cardY, TEX_W - padX * 2, cardH, 26);
    ctx.fill();

    // Deterministic 7x7 QR-style verification matrix
    const qrSize = 156;
    const qrX = padX + 34;
    const qrY = cardY + (cardH - qrSize) / 2;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(qrX - 12, qrY - 12, qrSize + 24, qrSize + 24, 16);
    ctx.fill();

    let seed = 0;
    for (let i = 0; i < data.memberId.length; i += 1) {
      seed = (seed * 33 + data.memberId.charCodeAt(i)) % 9973;
    }
    const cell = qrSize / 7;
    ctx.fillStyle = "#141518";
    for (let row = 0; row < 7; row += 1) {
      for (let col = 0; col < 7; col += 1) {
        const isCorner =
          (row < 2 && col < 2) || (row < 2 && col > 4) || (row > 4 && col < 2);
        const bit = ((seed + row * 13 + col * 29) % 3) !== 0;
        if (isCorner || bit) {
          ctx.fillRect(qrX + col * cell + 2, qrY + row * cell + 2, cell - 4, cell - 4);
        }
      }
    }

    // Right side of QR card
    const infoX = qrX + qrSize + 44;
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 32px ${FONT_FAMILY}`;
    ctx.fillText("workslop", infoX, cardY + 54);

    ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
    ctx.font = `500 22px ${FONT_FAMILY}`;
    ctx.fillText("Your potential,", infoX, cardY + 104);
    ctx.fillText("all in one place.", infoX, cardY + 134);

    ctx.fillStyle = "#6ab760";
    ctx.font = `600 20px ${MONO_FAMILY}`;
    ctx.fillText(data.memberId, infoX, cardY + 186);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;

  return texture;
}

export function createStrapTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#191a1d";
    ctx.fillRect(0, 0, 256, 1024);

    ctx.fillStyle = "rgba(255, 255, 255, 0.045)";
    for (let y = 0; y < 1024; y += 6) {
      ctx.fillRect(0, y, 256, 2);
    }
    ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
    for (let x = 0; x < 256; x += 10) {
      ctx.fillRect(x, 0, 3, 1024);
    }

    ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(18, 1024);
    ctx.moveTo(238, 0);
    ctx.lineTo(238, 1024);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.save();
    ctx.translate(128, 512);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
    ctx.font = `700 34px ${FONT_FAMILY}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("WORKSLOP  ·  WORKSLOP  ·  WORKSLOP", 0, 0);
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 2.2);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
