import { createMemo, createSignal, For, onCleanup, onMount, Show } from "solid-js";
import { countDaysBetween, formatShortDate } from "../../../shared/dates.js";
import { formatNumber } from "../lib/format.js";

const CHART_HEIGHT = 190;
const MARGIN = { top: 26, right: 30, bottom: 30, left: 44 };
const MINIMUM_RANGE = 2; // si casi no cambió, el gráfico no exagera la diferencia
const TICK_STEPS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50];

function buildTicks(lowestValue, highestValue) {
  const padding = Math.max(0, (MINIMUM_RANGE - (highestValue - lowestValue)) / 2);
  const lowest = lowestValue - padding;
  const highest = highestValue + padding;
  const step = TICK_STEPS.find((candidate) => (highest - lowest) / candidate <= 3) ?? 50;
  const first = Math.floor(lowest / step) * step;
  const count = Math.max(1, Math.ceil((highest - first) / step));
  return Array.from({ length: count + 1 }, (_item, index) => Number((first + index * step).toFixed(2)));
}

// points: [{ date, value }] del más antiguo al más nuevo.
export function LineChart(props) {
  let container;
  const [width, setWidth] = createSignal(320);
  const [activeIndex, setActiveIndex] = createSignal(null);
  onMount(() => {
    const sizeObserver = new ResizeObserver(([entry]) => setWidth(Math.max(240, entry.contentRect.width)));
    sizeObserver.observe(container);
    onCleanup(() => sizeObserver.disconnect());
  });

  const ticks = createMemo(() => {
    const values = props.points.map((point) => point.value);
    return buildTicks(Math.min(...values), Math.max(...values));
  });
  const marks = createMemo(() => {
    const firstDate = props.points[0].date;
    const totalDays = countDaysBetween(firstDate, props.points.at(-1).date) || 1;
    const lowest = ticks()[0];
    const range = ticks().at(-1) - lowest || 1;
    return props.points.map((point) => ({
      ...point,
      horizontal: MARGIN.left + (countDaysBetween(firstDate, point.date) / totalDays) * (width() - MARGIN.left - MARGIN.right),
      vertical: CHART_HEIGHT - MARGIN.bottom - ((point.value - lowest) / range) * (CHART_HEIGHT - MARGIN.top - MARGIN.bottom),
    }));
  });
  const getTickPosition = (tick) => {
    const range = ticks().at(-1) - ticks()[0] || 1;
    return CHART_HEIGHT - MARGIN.bottom - ((tick - ticks()[0]) / range) * (CHART_HEIGHT - MARGIN.top - MARGIN.bottom);
  };
  const activeMark = () => marks()[activeIndex() ?? marks().length - 1] ?? marks().at(-1);

  function selectNearest(event) {
    const position = event.clientX - container.getBoundingClientRect().left;
    const distances = marks().map((mark) => Math.abs(mark.horizontal - position));
    setActiveIndex(distances.indexOf(Math.min(...distances)));
  }
  function moveWithKeyboard(event) {
    const movement = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!movement) return;
    event.preventDefault();
    const current = activeIndex() ?? marks().length - 1;
    setActiveIndex(Math.min(marks().length - 1, Math.max(0, current + movement)));
  }

  return (
    <figure class="chart">
      <figcaption>
        <span>{props.title}</span>
        <span aria-live="polite"><b>{formatNumber(activeMark().value)} {props.unit}</b> el {formatShortDate(activeMark().date)}</span>
      </figcaption>
      <div ref={container} class="chart-area" tabindex="0" role="img"
        aria-label={`${props.title}: ${props.points.map((point) => `${formatNumber(point.value)} ${props.unit} el ${formatShortDate(point.date)}`).join("; ")}`}
        onPointerMove={selectNearest} onPointerDown={selectNearest} onPointerLeave={() => setActiveIndex(null)} onKeyDown={moveWithKeyboard}>
        <svg width={width()} height={CHART_HEIGHT} aria-hidden="true">
          <For each={ticks()}>
            {(tick) => (
              <>
                <line x1={MARGIN.left} x2={width() - MARGIN.right} y1={getTickPosition(tick)} y2={getTickPosition(tick)} class="chart-grid" />
                <text x={MARGIN.left - 8} y={getTickPosition(tick) + 4} text-anchor="end">{formatNumber(tick)}</text>
              </>
            )}
          </For>
          <text x={MARGIN.left} y={CHART_HEIGHT - 6}>{formatShortDate(props.points[0].date)}</text>
          <text x={width() - 4} y={CHART_HEIGHT - 6} text-anchor="end">{formatShortDate(props.points.at(-1).date)}</text>
          <Show when={activeIndex() !== null}>
            <line x1={activeMark().horizontal} x2={activeMark().horizontal} y1={MARGIN.top - 10} y2={CHART_HEIGHT - MARGIN.bottom} class="chart-cursor" />
          </Show>
          <polyline points={marks().map((mark) => `${mark.horizontal},${mark.vertical}`).join(" ")} class="chart-line" />
          <For each={marks()}>
            {(mark) => <circle cx={mark.horizontal} cy={mark.vertical} r={mark.date === activeMark().date ? 7 : 4.5} class="chart-point" />}
          </For>
        </svg>
      </div>
    </figure>
  );
}
