/**
 * <algorithm-bar-chart> and <algorithm-results-chart>
 *
 * Shared visualization components used by every sorting/search page. Each
 * page's algorithm-specific wiring script (e.g. bubble_sort.js) drives these
 * through their public methods from the onCompare/onSwap/onWrite/onCompare
 * hooks of its pure core algorithm function — the components own the D3
 * rendering and are otherwise unaware of which algorithm is running.
 *
 * Both elements render into a shadow root so the chart markup/CSS can't leak
 * into or collide with page styles. CSS custom properties (--color-* etc.)
 * still cross the shadow boundary, so the components inherit the page's
 * theme from :root without redefining it.
 *
 * Requires the D3 v7 global (`d3`) to already be loaded on the page.
 */

const SVG_WIDTH = 600;
const SVG_HEIGHT = 400;

const BAR_CHART_STYLE = `
  :host {
    display: block;
  }
  .viz-container {
    position: relative;
    display: flex;
    justify-content: center;
    background: var(--color-bg);
    border: 1px solid var(--color-border);
    border-radius: 8px;
    padding: 12px;
    overflow-x: auto;
  }
  .viz-container svg {
    max-width: 100%;
    height: auto;
  }
  .stat {
    margin: 16px 0 0;
    font-size: .9rem;
    color: var(--color-text-muted);
  }
  .stat span {
    color: var(--color-text);
    font-weight: 600;
  }
  .status-line[hidden] {
    display: none;
  }
  .axis-label {
    font-size: 12px;
    fill: var(--color-text-muted);
  }
  .warning-overlay {
    position: absolute;
    top: 8px;
    left: 8px;
    right: 8px;
    display: flex;
    align-items: center;
    gap: 8px;
    background: #fef3c7;
    color: #92400e;
    border: 1px solid #fcd34d;
    border-radius: 8px;
    padding: 8px 10px;
    font-size: .8rem;
    line-height: 1.4;
    z-index: 5;
  }
  .warning-overlay[hidden] {
    display: none;
  }
  .warning-overlay .warning-message {
    flex: 1;
  }
  .warning-overlay .warning-dismiss {
    appearance: none;
    border: none;
    background: none;
    color: inherit;
    cursor: pointer;
    font-size: 1rem;
    line-height: 1;
    padding: 0 2px;
  }
`;

class AlgorithmBarChart extends HTMLElement {
  constructor() {
    super();
    this._data = [];
    this._delay = 750;

    const root = this.attachShadow({mode: "open"});
    root.innerHTML = `
      <style>${BAR_CHART_STYLE}</style>
      <div class="viz-container">
        <svg class="main-viz"></svg>
        <div class="warning-overlay" hidden>
          <span class="warning-message"></span>
          <button class="warning-dismiss" type="button" aria-label="Dismiss warning">&times;</button>
        </div>
      </div>
      <p class="stat">Comparison count: <span class="comparison-count">0</span></p>
      <p class="stat status-line" hidden>Result: <span class="status-text"></span></p>
    `;

    this._comparisonCountEl = root.querySelector(".comparison-count");
    this._statusLineEl = root.querySelector(".status-line");
    this._statusTextEl = root.querySelector(".status-text");
    this._warningEl = root.querySelector(".warning-overlay");
    this._warningTextEl = root.querySelector(".warning-message");
    root.querySelector(".warning-dismiss").addEventListener("click", () => this.clearWarning());

    const margin = {top: 20, right: 30, bottom: 40, left: 40};
    this._margin = margin;
    this._width = SVG_WIDTH - margin.left - margin.right;
    this._height = SVG_HEIGHT - margin.top - margin.bottom;

    this._svg = d3.select(root.querySelector(".main-viz"))
      .attr("width", SVG_WIDTH)
      .attr("height", SVG_HEIGHT)
      .attr("viewBox", `0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`);

    this._g = this._svg.append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    this._x = d3.scaleBand().range([0, this._width]).padding(0.2);
    this._y = d3.scaleLinear().range([this._height, 0]);

    this._xAxis = this._g.append("g")
      .attr("class", "x-axis")
      .attr("transform", `translate(0,${this._height})`);
    this._yAxis = this._g.append("g")
      .attr("class", "y-axis");

    this._g.append("text")
      .attr("class", "axis-label")
      .attr("x", -this._height / 2)
      .attr("y", -margin.left)
      .attr("dy", "0.75em")
      .attr("transform", "rotate(-90)")
      .style("text-anchor", "middle")
      .text("Value");

    this._g.append("text")
      .attr("class", "axis-label")
      .attr("x", this._width / 2)
      .attr("y", this._height + margin.bottom - 10)
      .style("text-anchor", "middle")
      .text("Index");
  }

  get data() {
    return this._data.slice();
  }

  set data(values) {
    this._data = values.slice();
    this._render();
  }

  get delay() {
    return this._delay;
  }

  set delay(ms) {
    this._delay = ms;
  }

  set status(text) {
    this._statusTextEl.textContent = text;
    this._statusLineEl.hidden = false;
  }

  get comparisonCount() {
    return parseInt(this._comparisonCountEl.textContent, 10);
  }

  set comparisonCount(n) {
    this._comparisonCountEl.textContent = n.toString();
  }

  reset() {
    this.comparisonCount = 0;
    this._statusTextEl.textContent = "";
    this._statusLineEl.hidden = true;
    this._g.selectAll("rect").attr("fill", "steelblue").attr("opacity", 1);
    this.clearWarning();
  }

  /** Shows a dismissible banner over the chart, e.g. to flag a violated precondition. */
  warn(message) {
    this._warningTextEl.textContent = message;
    this._warningEl.hidden = false;
  }

  clearWarning() {
    this._warningEl.hidden = true;
  }

  /**
   * Dims every bar outside [low, high], e.g. to show the portion of the list
   * a range-narrowing search (binary/jump/exponential search) has eliminated.
   */
  setActiveRange(low, high) {
    this._g.selectAll("rect")
      .attr("opacity", (_d, i) => (i < low || i > high) ? 0.25 : 1);
  }

  /** Highlights one or two bars (by index) while a comparison is examined. */
  async highlight(indices, {color = "green", duration} = {}) {
    const sel = this._filterBars(indices);
    sel.attr("fill", color);
    await this._wait(duration ?? this._delay);
    sel.attr("fill", "steelblue");
  }

  /** Persists a color on the given bars (e.g. the sorted-in-place or found element). */
  mark(indices, color = "green") {
    this._filterBars(indices).attr("fill", color);
  }

  /** Briefly flashes every bar a color, e.g. to signal a failed search. */
  async flash(color = "crimson", duration) {
    this._g.selectAll("rect").attr("fill", color);
    await this._wait(Math.min(duration ?? this._delay, 400));
    this._g.selectAll("rect").attr("fill", "steelblue");
  }

  /** Swaps the values at two indices (used by swap-based sorts). */
  swap(i, j) {
    if (i === j) {
      return;
    }
    [this._data[i], this._data[j]] = [this._data[j], this._data[i]];
    this._redrawValues();
  }

  /** Overwrites the value at a single index (used by merge sort's writes). */
  overwrite(i, value) {
    this._data[i] = value;
    this._redrawValues();
  }

  _redrawValues() {
    this._g.selectAll("rect")
      .data(this._data)
      .attr("y", d => this._y(d))
      .attr("height", d => this._height - this._y(d));

    this._g.selectAll("text.value-label")
      .data(this._data)
      .attr("y", d => this._y(d) - 5)
      .text(d => d);
  }

  _filterBars(indices) {
    const set = new Set(indices);
    return this._g.selectAll("rect").filter((_d, i) => set.has(i));
  }

  _wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  _render() {
    this.clearWarning();

    this._x.domain(this._data.map((_, i) => i));
    this._y.domain([0, d3.max(this._data) || 0]).nice();

    this._g.selectAll("rect").remove();
    this._g.selectAll("text.value-label").remove();

    this._g.selectAll("rect")
      .data(this._data, (d, i) => i)
      .enter().append("rect")
      .attr("fill", "steelblue")
      .attr("x", (d, i) => this._x(i))
      .attr("y", d => this._y(d))
      .attr("width", this._x.bandwidth())
      .attr("height", d => this._height - this._y(d));

    this._g.selectAll("text.value-label")
      .data(this._data, (d, i) => i)
      .enter().append("text")
      .attr("class", "value-label")
      .attr("x", (d, i) => this._x(i) + this._x.bandwidth() / 2)
      .attr("y", d => this._y(d) - 5)
      .attr("text-anchor", "middle")
      .text(d => d);

    this._yAxis.transition().duration(1000).call(d3.axisLeft(this._y));
    this._xAxis.call(d3.axisBottom(this._x));
  }
}

const RESULTS_CHART_STYLE = `
  :host {
    display: block;
  }
  .viz-container {
    display: flex;
    justify-content: center;
    background: var(--color-bg);
    border: 1px solid var(--color-border);
    border-radius: 8px;
    padding: 12px;
    overflow-x: auto;
  }
  .viz-container svg {
    max-width: 100%;
    height: auto;
  }
  .results-viz-container {
    position: relative;
  }
  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 20px;
    margin-top: 12px;
    font-size: .85rem;
    color: var(--color-text-muted);
  }
  .legend-item {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .legend-swatch {
    flex-shrink: 0;
  }
  .chart-tooltip {
    position: absolute;
    top: 0;
    left: 0;
    pointer-events: none;
    background: var(--color-text);
    color: #fff;
    font-size: .75rem;
    line-height: 1.4;
    padding: 6px 10px;
    border-radius: 6px;
    white-space: nowrap;
    opacity: 0;
    transform: translate(-50%, -125%);
    transition: opacity .1s ease;
    z-index: 10;
  }
  .chart-tooltip.visible {
    opacity: 1;
  }
`;

const RESULTS_SVG_WIDTH = 650;
const RESULTS_SVG_HEIGHT = 400;
const RESULTS_MARGIN = {top: 20, right: 30, bottom: 30, left: 40};
const RESULTS_WIDTH = RESULTS_SVG_WIDTH - RESULTS_MARGIN.left - RESULTS_MARGIN.right - 50;
const RESULTS_HEIGHT = RESULTS_SVG_HEIGHT - RESULTS_MARGIN.top - RESULTS_MARGIN.bottom;

class AlgorithmResultsChart extends HTMLElement {
  constructor() {
    super();

    const root = this.attachShadow({mode: "open"});
    root.innerHTML = `
      <style>${RESULTS_CHART_STYLE}</style>
      <div class="viz-container results-viz-container">
        <svg class="results-viz" width="${RESULTS_SVG_WIDTH}" height="${RESULTS_SVG_HEIGHT}" viewBox="0 0 ${RESULTS_SVG_WIDTH} ${RESULTS_SVG_HEIGHT}"></svg>
        <div class="chart-tooltip"></div>
      </div>
      <div class="legend">
        <span class="legend-item">
          <svg class="legend-swatch" width="18" height="12" aria-hidden="true">
            <line x1="0" y1="6" x2="18" y2="6" stroke="steelblue" stroke-width="2"></line>
            <circle cx="9" cy="6" r="3" fill="red"></circle>
          </svg>
          <span class="reference-legend"></span>
        </span>
        <span class="legend-item">
          <svg class="legend-swatch" width="18" height="12" aria-hidden="true">
            <circle cx="9" cy="6" r="4" fill="green"></circle>
          </svg>
          Actual comparisons (this run)
        </span>
      </div>
    `;

    this._svgEl = root.querySelector(".results-viz");
    this._containerEl = root.querySelector(".results-viz-container");
    this._tooltipEl = root.querySelector(".chart-tooltip");
    this._referenceLegendEl = root.querySelector(".reference-legend");
  }

  reset() {
    d3.select(this._svgEl).selectAll("*").remove();
    this._tooltipEl.classList.remove("visible");
  }

  /**
   * @param {{n: number, actualComparisons: number, reference: (n: number) => number,
   *   legendLabel: string, tooltipFormat: (n: number, value: number) => string}} options
   */
  render({n, actualComparisons, reference, legendLabel, tooltipFormat}) {
    this.reset();
    this._referenceLegendEl.textContent = legendLabel;

    const width = RESULTS_WIDTH;
    const height = RESULTS_HEIGHT;
    const margin = RESULTS_MARGIN;

    const svg = d3.select(this._svgEl)
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    const data = d3.range(0, n + 1).map(k => ({n: k, value: reference(k)}));

    const x = d3.scaleLinear().domain([0, n]).range([0, width]);
    const y = d3.scaleLinear()
      .domain([0, Math.max(reference(n), actualComparisons, 1)])
      .nice()
      .range([height, 0]);

    const line = d3.line().x(d => x(d.n)).y(d => y(d.value));

    svg.append("g")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(x));

    svg.append("g").call(d3.axisLeft(y));

    svg.append("path")
      .datum(data)
      .attr("fill", "none")
      .attr("stroke", "steelblue")
      .attr("stroke-width", 2)
      .attr("d", line);

    const tooltip = d3.select(this._tooltipEl);
    const containerEl = this._containerEl;

    const showTooltip = (event, html) => {
      const [mx, my] = d3.pointer(event, containerEl);
      tooltip
        .html(html)
        .classed("visible", true)
        .style("left", `${mx}px`)
        .style("top", `${my}px`);
    };

    const hideTooltip = () => tooltip.classed("visible", false);

    svg.selectAll("circle.reference-point")
      .data(data)
      .enter()
      .append("circle")
      .attr("class", "reference-point")
      .attr("cx", d => x(d.n))
      .attr("cy", d => y(d.value))
      .attr("r", 3)
      .attr("fill", "red")
      .on("mouseover mousemove", (event, d) => showTooltip(event, tooltipFormat(d.n, d.value)))
      .on("mouseout", hideTooltip);

    svg.append("circle")
      .attr("class", "actual-point")
      .attr("cx", x(n))
      .attr("cy", y(actualComparisons))
      .attr("r", 4)
      .attr("fill", "green")
      .on("mouseover mousemove", (event) => showTooltip(event, `Items: ${n}<br>Actual comparisons: ${actualComparisons}`))
      .on("mouseout", hideTooltip);
  }
}

customElements.define("algorithm-bar-chart", AlgorithmBarChart);
customElements.define("algorithm-results-chart", AlgorithmResultsChart);
