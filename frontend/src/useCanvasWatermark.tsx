import { useEffect } from "react";

interface WatermarkOptions {
  text: string;
  font?: string;
  color?: string;
  opacity?: number;
  rotate?: number;
}

export const useCanvasWatermark = ({
  text,
  font = "16px Arial",
  color = "#000",
  opacity = 0.3,
  rotate = -30
}: WatermarkOptions) => {
  useEffect(() => {
    if (!text) return;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    const width = 400;
    const height = 200;

    canvas.width = width;
    canvas.height = height;

    ctx.clearRect(0, 0, width, height);
    ctx.globalAlpha = opacity;
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.translate(width / 2, height / 2);
    ctx.rotate((rotate * Math.PI) / 180);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 0, 0);

    const base64Url = canvas.toDataURL();

    const watermarkDiv = document.createElement("div");
    watermarkDiv.id = "canvas-watermark";
    watermarkDiv.style.position = "fixed";
    watermarkDiv.style.top = "0";
    watermarkDiv.style.left = "0";
    watermarkDiv.style.width = "100vw";
    watermarkDiv.style.height = "100vh";
    watermarkDiv.style.pointerEvents = "none";
    watermarkDiv.style.zIndex = "9999";
    watermarkDiv.style.backgroundImage = `url(${base64Url})`;
    watermarkDiv.style.backgroundRepeat = "repeat";

    document.body.appendChild(watermarkDiv);

    // Prevent removal
    const observer = new MutationObserver(() => {
      if (!document.getElementById("canvas-watermark")) {
        document.body.appendChild(watermarkDiv);
      }
    });

    observer.observe(document.body, { childList: true });

    return () => {
      observer.disconnect();
      watermarkDiv.remove();
    };
  }, [text, font, color, opacity, rotate]);
};