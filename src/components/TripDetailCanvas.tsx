import { useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Clapperboard,
  FileCode2,
  Images,
  MapPin,
  Palette,
  Pencil,
  Trash2,
  Video,
} from 'lucide-react';
import { formatChineseDate } from '../utils/tripStats';
import type { ThemeMode, Trip } from '../types/trip';
import { EcoBadgeIcon } from './EcoBadgeIcon';

interface TripDetailCanvasProps {
  trip: Trip;
  theme: ThemeMode;
  isFixtureMode?: boolean;
  onEditTrip?: (trip: Trip) => void;
  onDeleteTrip?: (trip: Trip) => void;
}

export function TripDetailCanvas({
  trip,
  theme,
  isFixtureMode = false,
  onEditTrip,
  onDeleteTrip,
}: TripDetailCanvasProps) {
  const [heroError, setHeroError] = useState(false);

  useEffect(() => {
    setHeroError(false);
  }, [trip.coverImage, trip.id]);

  const badgeAccent =
    theme === 'night' ? trip.ecoBadge.accentDark : trip.ecoBadge.accentLight;

  return (
    <article
      aria-label={`旅程详情：${trip.title}`}
      className="tt-animate-crossfade mx-auto w-full max-w-5xl px-4 pb-16 pt-5 sm:px-8 lg:px-10 lg:pt-8"
    >
      {/* 1. Hero 封面头图 */}
      <header className="relative overflow-hidden rounded-2xl border border-[var(--tt-border-subtle)] bg-[#142029] shadow-[var(--tt-shadow-soft)]">
        <div className="relative aspect-[16/9] min-h-[270px] w-full sm:min-h-[360px]">
          {!heroError ? (
            <img
              src={trip.coverImage}
              alt={trip.coverAlt}
              onError={() => setHeroError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div
              className="flex h-full w-full items-center justify-center p-8 text-center font-serif text-2xl text-[#FAF7F0]"
              style={{ backgroundColor: badgeAccent }}
            >
              {trip.title}
            </div>
          )}

          {/* Dual top & bottom gradient scrims for crisp readable typography */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/84 via-black/26 to-black/52"
          />

          <div className="absolute inset-x-0 top-0 flex flex-wrap items-center justify-between gap-2 px-5 py-4 text-xs text-white/95 sm:px-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-black/45 px-2.5 py-1 font-medium backdrop-blur-xs">
                {trip.isDemo ? '示范旅程' : '本地旅程'}
              </span>
              <span className="hidden text-white/85 sm:inline">
                {trip.assetAttribution}
              </span>
            </div>

            {!isFixtureMode && (onEditTrip || onDeleteTrip) && (
              <div className="flex items-center gap-1.5">
                {onEditTrip && (
                  <button
                    type="button"
                    data-testid="edit-trip-btn"
                    onClick={() => onEditTrip(trip)}
                    className="tt-interactive inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/20 bg-black/45 px-3 text-xs font-medium text-white hover:bg-black/65 backdrop-blur-xs cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>编辑</span>
                  </button>
                )}
                {onDeleteTrip && (
                  <button
                    type="button"
                    data-testid="delete-trip-btn"
                    onClick={() => onDeleteTrip(trip)}
                    className="tt-interactive inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-red-300/30 bg-black/45 px-3 text-xs font-medium text-red-100 hover:bg-red-900/70 backdrop-blur-xs cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>删除</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="absolute inset-x-0 bottom-0 px-5 pb-6 pt-12 text-[#FAF7F0] sm:px-8 sm:pb-8">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/90 sm:text-sm">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {trip.location}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {formatChineseDate(trip.date)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <EcoBadgeIcon
                  category={trip.ecoBadge.id}
                  className="h-3.5 w-3.5 shrink-0"
                />
                {trip.ecoBadge.label}（{trip.ecoBadge.seasonLabel}）
              </span>
            </div>

            <h1 className="mt-2.5 font-serif text-[clamp(1.75rem,3.3vw,2.85rem)] font-semibold leading-[1.16] tracking-tight text-white [text-wrap:balance]">
              {trip.title}
            </h1>

            <p className="mt-1.5 text-sm text-white/88 sm:text-base">
              {trip.subtitle}
            </p>

            <p className="mt-4 max-w-2xl font-serif text-sm italic leading-relaxed text-[#F5E7C4] sm:text-base">
              「{trip.treeQuote}」
            </p>
          </div>
        </div>
      </header>

      {/* 2. 影院放映区（M3-02 规划中） */}
      <section
        aria-labelledby="cinema-section-heading"
        className="mt-8 rounded-2xl border border-[var(--tt-border-subtle)] bg-[var(--tt-surface-1)] p-6 shadow-[var(--tt-shadow-soft)] sm:p-8"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[var(--tt-border-subtle)] pb-4">
          <div>
            <h2
              id="cinema-section-heading"
              className="font-serif text-xl font-semibold text-[var(--tt-text-primary)]"
            >
              沉浸影院放映区
            </h2>
            <p className="mt-1 text-xs text-[var(--tt-text-secondary)]">
              双标签切换：AI 卡点 Vlog 影集与实拍 MP4/WebM 视频播放
            </p>
          </div>
          <span className="font-mono text-xs font-medium text-[var(--tt-accent-primary)]">
            规划中 · M3-02 阶段实现
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="tt-interactive rounded-xl border border-[var(--tt-border-subtle)] bg-[var(--tt-bg-workbench)] p-5 hover:border-[var(--tt-border-strong)]">
            <div className="flex items-center gap-2 text-sm font-medium text-[var(--tt-text-primary)]">
              <Clapperboard
                className="h-4 w-4 text-[var(--tt-accent-primary)]"
                aria-hidden="true"
              />
              <span>AI 卡点 Vlog 影集（待实现）</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[var(--tt-text-secondary)]">
              将在 M3-02 提供浏览器照片动画（Ken Burns 运镜）、分镜字幕轨、进度条拖动、16:9 / 9:16 比例切换与可选伴奏开关。当前 M1 阶段不模拟播放。
            </p>
          </div>

          <div className="tt-interactive rounded-xl border border-[var(--tt-border-subtle)] bg-[var(--tt-bg-workbench)] p-5 hover:border-[var(--tt-border-strong)]">
            <div className="flex items-center gap-2 text-sm font-medium text-[var(--tt-text-primary)]">
              <Video
                className="h-4 w-4 text-[var(--tt-accent-primary)]"
                aria-hidden="true"
              />
              <span>实拍 MP4 / WebM 视频（待实现）</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[var(--tt-text-secondary)]">
              依赖 M2-02 本地视频上传与 IndexedDB Blob 存储，支持真实播放、切换标签自动暂停及异常编码错误反馈。
            </p>
          </div>
        </div>
      </section>

      {/* 3. 园丁散文游记与旅程 5 色卡 */}
      <section
        aria-labelledby="prose-section-heading"
        className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_272px]"
      >
        <div className="rounded-2xl border border-[var(--tt-border-subtle)] bg-[var(--tt-surface-1)] p-6 shadow-[var(--tt-shadow-soft)] sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--tt-border-subtle)] pb-4">
            <h2
              id="prose-section-heading"
              className="inline-flex items-center gap-2 font-serif text-xl font-semibold text-[var(--tt-text-primary)]"
            >
              <BookOpen
                className="h-4 w-4 text-[var(--tt-accent-primary)]"
                aria-hidden="true"
              />
              <span>园丁散文游记</span>
            </h2>
            <span className="text-xs text-[var(--tt-text-muted)]">
              {trip.isDemo
                ? '示范文本 · 自动生成将于 M4-01 接入'
                : '本地手记 · 已存本机 IndexedDB'}
            </span>
          </div>

          <div className="mt-5 space-y-4 text-[15px] leading-[1.85] text-[var(--tt-text-primary)]">
            {trip.prose.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--tt-border-subtle)] bg-[var(--tt-surface-1)] p-6 shadow-[var(--tt-shadow-soft)]">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--tt-border-subtle)] pb-4">
            <h2 className="inline-flex items-center gap-2 font-serif text-xl font-semibold text-[var(--tt-text-primary)]">
              <Palette
                className="h-4 w-4 text-[var(--tt-accent-primary)]"
                aria-hidden="true"
              />
              <span>旅程色卡</span>
            </h2>
            <span className="font-mono text-xs text-[var(--tt-text-muted)] tabular-nums">
              {trip.palette.length} 色
            </span>
          </div>

          <ul className="mt-5 space-y-2.5">
            {trip.palette.map((swatch) => (
              <li
                key={swatch.hex}
                className="tt-interactive flex items-center gap-3 rounded-xl border border-[var(--tt-border-subtle)] bg-[var(--tt-bg-workbench)] p-2.5 hover:border-[var(--tt-border-strong)]"
              >
                <span
                  aria-hidden="true"
                  className="h-9 w-9 rounded-lg border border-black/10 shrink-0"
                  style={{ backgroundColor: swatch.hex }}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-medium text-[var(--tt-text-primary)] truncate">
                      {swatch.name}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--tt-text-secondary)] tabular-nums shrink-0">
                      {swatch.hex}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[var(--tt-text-muted)] truncate">
                    {swatch.note}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 4. 底部不对称照片画廊（M3-03）与独立 HTML 导出（M4-03） */}
      <section
        aria-label="后续阶段规划模块"
        className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2"
      >
        <div className="tt-interactive rounded-2xl border border-[var(--tt-border-subtle)] bg-[var(--tt-surface-1)] p-6 shadow-[var(--tt-shadow-soft)] hover:border-[var(--tt-border-strong)]">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 font-serif text-lg font-semibold text-[var(--tt-text-primary)]">
              <Images
                className="h-4 w-4 text-[var(--tt-accent-primary)]"
                aria-hidden="true"
              />
              <span>不对称照片画廊与灯箱</span>
            </h2>
            <span className="font-mono text-xs text-[var(--tt-accent-primary)] shrink-0">
              M3-03 规划中
            </span>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[var(--tt-text-secondary)]">
            当前示范旅程含 {trip.photoCount} 张离线封面图；多图不对称排版、全屏灯箱及键盘左右切换与 Esc 焦点恢复将在 M3-03 实现。
          </p>
        </div>

        <div className="tt-interactive rounded-2xl border border-[var(--tt-border-subtle)] bg-[var(--tt-surface-1)] p-6 shadow-[var(--tt-shadow-soft)] hover:border-[var(--tt-border-strong)]">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 font-serif text-lg font-semibold text-[var(--tt-text-primary)]">
              <FileCode2
                className="h-4 w-4 text-[var(--tt-accent-primary)]"
                aria-hidden="true"
              />
              <span>单文件 HTML 游记导出</span>
            </h2>
            <span className="font-mono text-xs text-[var(--tt-accent-primary)] shrink-0">
              M4-03 规划中
            </span>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[var(--tt-text-secondary)]">
            将在 M4-03 支持预览并下载可离线独立打开的单文件 HTML 游记（包含媒体体积提示与安全文本转义），不依赖原站临时链接。
          </p>
        </div>
      </section>
    </article>
  );
}
