"use client";

import { closestCenter, DndContext, type DragEndEvent } from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import toast from "react-hot-toast";
import GooglePlaceSearch from "@/app/components/GooglePlaceSearch";
import PlaceThumb from "@/app/components/PlaceThumb";
import DayBadge from "@/app/components/DayBadge";
import DayTabs from "@/app/components/DayTabs";
import EditTour from "@/app/components/EditTour";
import ShareBox from "@/app/components/ShareBox";
import SortableStop from "@/app/components/SortableStop";
import TripMap from "@/app/components/TripMap";
import TripMeta from "@/app/components/TripMeta";

import {
  addToDay,
  getTrip,
  listTripItinerary,
  listTripPlaces,
  removeItineraryItem,
  removeTripPlace,
  saveDayItinerary,
} from "@/app/lib/api";
import { celebrateSave } from "@/app/lib/confetti";
import { lineColor } from "@/app/lib/lineColors";

import type { ItineraryItem, TimeField, TravelMode } from "@/app/lib/types";

export default function TripEditPage() {
  // 網址 /trips/1 裡的「1」。資料夾叫 [tripId]，所以這裡就叫 tripId
  const params = useParams<{ tripId: string }>();
  const tripId = Number(params.tripId);
  const queryClient = useQueryClient();
  const [activeDay, setActiveDay] = useState(1); // 現在看第幾天
  // 草稿：這一天拖拉、改時間之後，還沒儲存的樣子。null ＝ 沒有改，直接顯示後端的資料
  const [draft, setDraft] = useState<ItineraryItem[] | null>(null);

  const tripQuery = useQuery({
    queryKey: ["trip", tripId],
    queryFn: () => getTrip(tripId),
    retry: false, // 找不到行程（404）就直接顯示，不要重試
  });
  const placesQuery = useQuery({
    queryKey: ["tripPlaces", tripId],
    queryFn: () => listTripPlaces(tripId),
    enabled: tripQuery.isSuccess, // 確定有這個行程，才去拿景點池
  });
  // 整個行程每一天的每一站，一次拿回來（才知道每個景點排在第幾天）
  const itineraryQuery = useQuery({
    queryKey: ["itinerary", tripId],
    queryFn: () => listTripItinerary(tripId),
    enabled: tripQuery.isSuccess,
  });

  // 改完資料後，景點池和每日行程都作廢重抓，最不容易漏
  function refresh() {
    queryClient.invalidateQueries({ queryKey: ["tripPlaces", tripId] });
    queryClient.invalidateQueries({ queryKey: ["itinerary", tripId] });
  }

  // 出錯了：跳通知。錯誤訊息如果放在頁面最上面，人在下面操作時看不到
  function showError(error: Error) {
    toast.error(error.message);
  }

  const addItem = useMutation({
    mutationFn: (destinationId: number) =>
      addToDay(tripId, activeDay, destinationId),
    // item：後端回傳的那一站，裡面有排在第幾天
    onSuccess: (item) => {
      refresh();
      // 手機上每日行程在景點池下面，排進去了也看不到，所以通知一下
      toast.success(`已排到第 ${item.day_index} 天`);
    },
    onError: showError,
  });
  const removeItem = useMutation({
    mutationFn: (itemId: number) => removeItineraryItem(tripId, itemId),
    onSuccess: refresh, // 那一站就在眼前消失，看得到，不用通知
    onError: showError,
  });
  const removePlace = useMutation({
    mutationFn: (destinationId: number) =>
      removeTripPlace(tripId, destinationId),
    onSuccess: refresh, // 資料庫會連帶刪掉排好的那一站（CASCADE），所以每日行程也要重抓
    onError: showError,
  });
  const saveDay = useMutation({
    mutationFn: (items: ItineraryItem[]) =>
      saveDayItinerary(tripId, activeDay, items),
    onSuccess: async () => {
      // 先等新的資料回來，再丟掉草稿；順序反過來的話，畫面會閃一下舊的順序
      await queryClient.invalidateQueries({ queryKey: ["itinerary", tripId] });
      setDraft(null);
      // id 一樣的通知會互相取代：上一次「儲存失敗」的通知，直接換成「已儲存」
      toast.success(`第 ${activeDay} 天已儲存`, { id: "save-day" });
      celebrateSave(activeDay); // 彩帶：這一天的路線色
    },
    onError: (error) => toast.error(error.message, { id: "save-day" }),
  });

  if (tripQuery.isError) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <p className="mb-4 rounded-md border-l-4 border-[#E5302F] bg-board p-3">
          {tripQuery.error.message}
        </p>
        <Link href="/trips" className="font-bold hover:underline">
          ← 回我的行程
        </Link>
      </main>
    );
  }

  const trip = tripQuery.data;
  if (!trip) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-8 text-ink-2 sm:px-6">
        載入中…
      </main>
    );
  }

  const allItems = itineraryQuery.data ?? [];
  // 這一天的每一站：有草稿就顯示草稿，沒有就顯示後端的資料
  const dayItems =
    draft ?? allItems.filter((item) => item.day_index === activeDay);
  const dirty = draft !== null; // 有沒有還沒儲存的變更
  // 每個景點排在第幾天：景點 id → 第幾天
  const scheduledDay = new Map(
    allItems.map((item) => [item.destination.id, item.day_index]),
  );

  // 丟掉草稿，回到後端的資料
  function discardDraft() {
    setDraft(null);
  }

  function changeDay(day: number) {
    if (day === activeDay) return;
    if (
      dirty &&
      !confirm(`第 ${activeDay} 天的變更還沒儲存，要放棄這些變更嗎？`)
    ) {
      return;
    }
    discardDraft();
    setActiveDay(day);
  }

  // 拖拉放開時：dnd-kit 只告訴我們「誰被拖到誰的位置」，順序要自己改
  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return; // 放在原地，或拖到清單外面
    const from = dayItems.findIndex((item) => item.id === active.id);
    const to = dayItems.findIndex((item) => item.id === over.id);
    setDraft(arrayMove(dayItems, from, to)); // 把第 from 個搬到第 to 個，回傳新的陣列
  }

  function changeTime(itemId: number, field: TimeField, value: string | null) {
    setDraft(
      dayItems.map((item) =>
        item.id === itemId ? { ...item, [field]: value } : item,
      ),
    );
  }

  function changeMode(itemId: number, mode: TravelMode | null) {
    setDraft(
      dayItems.map((item) =>
        item.id === itemId ? { ...item, travel_mode: mode } : item,
      ),
    );
  }

  function handleRemovePlace(destinationId: number, name: string) {
    const day = scheduledDay.get(destinationId);
    if (
      day &&
      !confirm(
        `「${name}」已經排在第 ${day} 天，移除後那一站也會一起刪掉。確定嗎？`,
      )
    ) {
      return;
    }
    removePlace.mutate(destinationId);
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {/* 標題在左，「乘車指南」按鈕在右 */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black sm:text-4xl">{trip.title}</h1>
          <div className="mt-2">
            <TripMeta days={trip.days} startDate={trip.start_date} />
          </div>
        </div>
        <EditTour ready={placesQuery.isSuccess && itineraryQuery.isSuccess} />
      </div>

      <div className="mt-4 mb-6" data-tour="share">
        <ShareBox trip={trip} />
      </div>

      <div className="grid gap-6 md:grid-cols-[1fr_2fr]">
        {/* 左邊：景點池 */}
        <section
          className="rounded-md border border-rule bg-board p-5"
          data-tour="pool"
        >
          <h2 className="mb-3 text-xl font-black">景點池</h2>
          <GooglePlaceSearch tripId={tripId} />
          {placesQuery.isError && (
            <p className="text-sm text-[#E5302F]">
              {placesQuery.error.message}
            </p>
          )}
          {placesQuery.data?.length === 0 && (
            <p className="text-sm text-ink-2">
              還沒有景點，到
              <Link href="/" className="font-bold text-ink hover:underline">
                搜尋頁
              </Link>
              加入吧
            </p>
          )}
          {/* 一列一個景點，中間用細線隔開，像站名表 */}
          <ul>
            {/* initial={false}：剛打開頁面時不播，只有加入、移除景點時才動 */}
            <AnimatePresence initial={false}>
              {placesQuery.data?.map((place) => {
                const day = scheduledDay.get(place.id); // 排在第幾天；還沒排是 undefined
                return (
                  <motion.li
                    key={place.id}
                    // 加進來：從 0 高度長出來；移除：縮回 0 高度、變透明，再拿掉
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden border-b border-rule last:border-b-0"
                  >
                    {/* 上下的留白放在裡面這一層：高度縮成 0 時，留白也一起縮掉 */}
                    <div className="flex items-center gap-3 py-3">
                      <PlaceThumb
                        destinationId={place.id}
                        name={place.place_name}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="leading-snug font-bold">
                          {place.place_name}
                        </p>
                        <p className="text-xs text-ink-2">{place.city_name}</p>
                      </div>
                      {day ? (
                        // 已經排了：顯示那一天的路線標誌
                        <span title={`排在第 ${day} 天`}>
                          <DayBadge day={day} />
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addItem.mutate(place.id)}
                          disabled={dirty || addItem.isPending}
                          className="shrink-0 rounded-full border-2 border-ink px-3 py-0.5 text-xs font-bold hover:bg-ink hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-ink"
                        >
                          排到第 {activeDay} 天
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          handleRemovePlace(place.id, place.place_name)
                        }
                        disabled={dirty}
                        title="從景點池移除"
                        className="px-1 text-ink-2 hover:text-[#E5302F] disabled:opacity-30 disabled:hover:text-ink-2"
                      >
                        ✕
                      </button>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>

          {/* Google 規定：顯示 Google 的照片要標出處。小照片寫不下拍照的人，點照片就看得到 */}
          {placesQuery.data && placesQuery.data.length > 0 && (
            <p className="mt-3 text-xs text-ink-2">
              照片來自 Google Maps，點照片可以看大圖和拍照的人
            </p>
          )}
        </section>

        {/* 右邊：每日行程 */}
        <section className="rounded-md border border-rule bg-board p-5">
          <div className="mb-5" data-tour="days">
            <DayTabs
              days={trip.days}
              startDate={trip.start_date}
              activeDay={activeDay}
              onChange={changeDay}
            />
          </div>

          {/* 有草稿才出現：像車站的電子看板，深藍底白字。出現時往下長出來，存好或取消時收起來 */}
          <AnimatePresence>
            {dirty && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="mb-5 flex flex-wrap items-center gap-3 rounded-md bg-ink p-3 text-sm text-white">
                  <div className="flex-1">
                    <p className="font-bold">第 {activeDay} 天有變更還沒儲存</p>
                    <p className="text-xs text-white/70">
                      儲存或取消之後，才能新增、刪除景點
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={discardDraft}
                    disabled={saveDay.isPending}
                    className="rounded-full border border-white/60 px-3 py-1 font-bold hover:bg-white hover:text-ink disabled:opacity-50"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={() => saveDay.mutate(dayItems)}
                    disabled={saveDay.isPending}
                    className="rounded-full bg-white px-4 py-1 font-bold text-ink hover:bg-white/85 disabled:opacity-50"
                  >
                    {saveDay.isPending ? "儲存中…" : "儲存"}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          {/* 乘車指南的第 3 站：這一天的每一站。還沒排景點時，亮起來的是「還沒有排景點」那句話 */}
          <div data-tour="route">
            {itineraryQuery.isPending && (
              <p className="text-sm text-ink-2">載入中…</p>
            )}
            {itineraryQuery.isError && (
              <p className="text-sm text-[#E5302F]">
                {itineraryQuery.error.message}
              </p>
            )}
            {itineraryQuery.isSuccess && dayItems.length === 0 && (
              <p className="text-sm text-ink-2">
                這一天還沒有排景點，從左邊的景點池排進來吧
              </p>
            )}
            {/* DndContext：拖拉的範圍，放開時呼叫 handleDragEnd
              SortableContext：這一串可以排序，順序就是 items 裡 id 的順序 */}
            <DndContext
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={dayItems.map((item) => item.id)}
                strategy={verticalListSortingStrategy}
              >
                <ol>
                  {dayItems.map((item, index) => (
                    <SortableStop
                      key={item.id}
                      item={item}
                      index={index}
                      next={dayItems[index + 1]}
                      color={lineColor(activeDay)}
                      onTimeChange={(field, value) =>
                        changeTime(item.id, field, value)
                      }
                      onModeChange={(mode) => changeMode(item.id, mode)}
                      onRemove={() => removeItem.mutate(item.id)}
                      removeDisabled={dirty}
                    />
                  ))}
                </ol>
              </SortableContext>
            </DndContext>
          </div>

          {/* 地圖跟清單用同一份 dayItems：拖拉、換天，地圖都會跟著變 */}
          <div className="mt-4">
            <TripMap day={activeDay} items={dayItems} />
          </div>
        </section>
      </div>
    </main>
  );
}
