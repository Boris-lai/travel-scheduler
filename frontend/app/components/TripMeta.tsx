type Props = {
  days: number;
  startDate: string | null;
};

// 行程的天數和出發日，例如「3 天　2026-12-20 出發」
// 分成兩塊、用間距隔開，不用「・」串在一起。編輯頁、分享頁、我的行程都用這個
export default function TripMeta({ days, startDate }: Props) {
  return (
    <p className="flex flex-wrap gap-x-4 text-ink-2">
      <span>
        <span className="mr-1 font-num font-bold text-ink">{days}</span>天
      </span>
      {startDate && (
        <span>
          <span className="mr-1 font-num font-bold text-ink">{startDate}</span>
          出發
        </span>
      )}
    </p>
  );
}
