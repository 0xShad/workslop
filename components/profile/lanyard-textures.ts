import * as THREE from "three";

export interface PassTextureData {
  fullName: string;
  email: string;
  memberId: string;
  statusLabel: string;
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

export function createFrontPassTexture(
  data: PassTextureData
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = TEX_W;
  canvas.height = TEX_H;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Off-white paper base (#faf9f6)
    ctx.fillStyle = "#faf9f6";
    ctx.fillRect(0, 0, TEX_W, TEX_H);

    // Subtle dot-grid paper texture
    ctx.fillStyle = "rgba(11, 12, 11, 0.065)";
    for (let y = 26; y < TEX_H - 150; y += 28) {
      for (let x = 26; x < TEX_W - 26; x += 28) {
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Top punch slot visual inset
    const slotW = 128;
    const slotH = 26;
    const slotX = (TEX_W - slotW) / 2;
    const slotY = 44;
    ctx.fillStyle = "#e6e4df";
    ctx.beginPath();
    ctx.roundRect(slotX, slotY, slotW, slotH, 13);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.12)";
    ctx.lineWidth = 2;
    ctx.stroke();

    const padX = 62;

    // Brand header: workslop + CAREER PASS
    ctx.fillStyle = "#0b0c0b";
    ctx.font = `700 68px ${FONT_FAMILY}`;
    ctx.textBaseline = "top";
    ctx.fillText("workslop", padX, 134);

    ctx.fillStyle = "#8a8b8a";
    ctx.font = `600 22px ${FONT_FAMILY}`;
    ctx.fillText("C A R E E R   P A S S", padX + 2, 214);

    // Candidate Name + green verified check circle
    ctx.fillStyle = "#0b0c0b";
    ctx.font = `700 44px ${FONT_FAMILY}`;
    const nameMaxW = TEX_W - padX * 2 - 58;
    const measuredNameW = Math.min(ctx.measureText(data.fullName).width, nameMaxW);
    drawTruncatedText(ctx, data.fullName, padX, 392, nameMaxW);

    // Verified green circle badge
    const badgeCx = padX + measuredNameW + 26;
    const badgeCy = 416;
    ctx.fillStyle = "#22c55e";
    ctx.beginPath();
    ctx.arc(badgeCx, badgeCy, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(badgeCx - 7, badgeCy);
    ctx.lineTo(badgeCx - 2, badgeCy + 6);
    ctx.lineTo(badgeCx + 8, badgeCy - 6);
    ctx.stroke();

    // Email
    ctx.fillStyle = "#747574";
    ctx.font = `400 28px ${FONT_FAMILY}`;
    drawTruncatedText(ctx, data.email, padX, 452, TEX_W - padX * 2);

    // Hairline divider
    ctx.strokeStyle = "rgba(11, 12, 11, 0.08)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX, 536);
    ctx.lineTo(TEX_W - padX, 536);
    ctx.stroke();

    // 2x2 Metadata grid
    const col2X = TEX_W / 2 + 12;

    // Row 1 labels
    ctx.fillStyle = "#8a8b8a";
    ctx.font = `600 20px ${FONT_FAMILY}`;
    ctx.fillText("MEMBER ID", padX, 578);
    ctx.fillText("STATUS", col2X, 578);

    // Row 1 values
    ctx.fillStyle = "#0b0c0b";
    ctx.font = `600 32px ${MONO_FAMILY}`;
    ctx.fillText(data.memberId, padX, 610);
    ctx.font = `600 32px ${FONT_FAMILY}`;
    drawTruncatedText(ctx, data.statusLabel, col2X, 610, TEX_W - col2X - padX);

    // Row 2 labels
    ctx.fillStyle = "#8a8b8a";
    ctx.font = `600 20px ${FONT_FAMILY}`;
    ctx.fillText("APPLICATIONS", padX, 696);
    ctx.fillText("INTERVIEWS", col2X, 696);

    // Row 2 values
    ctx.fillStyle = "#0b0c0b";
    ctx.font = `600 36px ${MONO_FAMILY}`;
    ctx.fillText(String(data.applicationsCount), padX, 728);
    ctx.fillText(String(data.interviewsCount), col2X, 728);

    // Bottom dark barcode footer strip
    const footerH = 152;
    const footerY = TEX_H - footerH;
    ctx.fillStyle = "#18181a";
    ctx.fillRect(0, footerY, TEX_W, footerH);

    // Barcode bars
    let bx = padX;
    const barTop = footerY + 38;
    const barH = 74;
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    for (const barW of BARCODE_BARS) {
      if (bx + barW > TEX_W - 235) break;
      ctx.fillRect(bx, barTop, barW, barH);
      bx += barW + 5;
    }

    // Right-aligned workslop stamp in footer
    ctx.textAlign = "right";
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 28px ${FONT_FAMILY}`;
    ctx.fillText("workslop", TEX_W - padX, footerY + 46);
    ctx.fillStyle = "rgba(255, 255, 255, 0.52)";
    ctx.font = `500 18px ${MONO_FAMILY}`;
    ctx.fillText(data.memberId, TEX_W - padX, footerY + 84);
    ctx.textAlign = "left";
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

export function createBackPassTexture(memberId: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = TEX_W;
  canvas.height = TEX_H;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Sleek dark obsidian back face
    ctx.fillStyle = "#141518";
    ctx.fillRect(0, 0, TEX_W, TEX_H);

    // Subtle dark grid
    ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
    for (let y = 32; y < TEX_H - 32; y += 32) {
      for (let x = 32; x < TEX_W - 32; x += 32) {
        ctx.beginPath();
        ctx.arc(x, y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Top slot
    ctx.fillStyle = "#0b0c0d";
    ctx.beginPath();
    ctx.roundRect((TEX_W - 128) / 2, 44, 128, 26, 13);
    ctx.fill();

    // Centered branding
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 64px ${FONT_FAMILY}`;
    ctx.fillText("workslop", TEX_W / 2, TEX_H / 2 - 44);

    ctx.fillStyle = "rgba(255, 255, 255, 0.62)";
    ctx.font = `500 24px ${FONT_FAMILY}`;
    ctx.fillText("Your potential, all in one place.", TEX_W / 2, TEX_H / 2 + 22);

    ctx.fillStyle = "rgba(255, 255, 255, 0.38)";
    ctx.font = `500 20px ${MONO_FAMILY}`;
    ctx.fillText(memberId, TEX_W / 2, TEX_H - 96);
    ctx.textAlign = "left";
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

    // Woven ribbed fabric texture
    ctx.fillStyle = "rgba(255, 255, 255, 0.045)";
    for (let y = 0; y < 1024; y += 6) {
      ctx.fillRect(0, y, 256, 2);
    }
    ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
    for (let x = 0; x < 256; x += 10) {
      ctx.fillRect(x, 0, 3, 1024);
    }

    // Edge stitching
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

    // Subtle vertical "WORKSLOP" woven lettering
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
