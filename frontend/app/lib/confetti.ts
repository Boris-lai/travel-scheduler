import confetti from "canvas-confetti";

import { lineColor } from "@/app/lib/lineColors";

// 存檔成功的彩帶：用這一天的路線色，再加上站名藍和白色
export function celebrateSave(day: number) {
  confetti({
    particleCount: 80, // 幾片彩帶
    spread: 70, // 噴出去的角度有多開
    origin: { y: 0.7 }, // 從哪裡噴：畫面中間、偏下面
    colors: [lineColor(day), "#13294B", "#FFFFFF"],
    disableForReducedMotion: true, // 系統設定了「減少動態效果」的人：不噴
  });
}
