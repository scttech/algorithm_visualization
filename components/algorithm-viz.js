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

const TREE_NODE_RADIUS = 20;
const TREE_NODE_DX = 60;
const TREE_NODE_DY = 74;

const TREE_CHART_STYLE = `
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
  .node circle {
    stroke: var(--color-border);
    stroke-width: 1.5px;
  }
  .node text.value-label {
    fill: #fff;
    font-size: 13px;
    text-anchor: middle;
    dominant-baseline: central;
    pointer-events: none;
  }
  .node text.order-badge {
    fill: var(--color-text);
    font-size: 11px;
    font-weight: 600;
    text-anchor: middle;
    pointer-events: none;
  }
  .empty-message {
    fill: var(--color-text-muted);
    font-size: 13px;
    text-anchor: middle;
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

/**
 * <algorithm-tree-chart>
 *
 * Renders a binary tree with D3's hierarchy/tree layout. Nodes are plain
 * objects shaped `{id, value, left, right}` (id must be a stable, unique key
 * so re-renders after a mutation — an insert, a rotation, a heap sift —
 * transition existing nodes instead of tearing down the whole tree). Setting
 * `.data` to `null` renders an empty-tree placeholder.
 *
 * The public API intentionally mirrors <algorithm-bar-chart> (reset/warn/
 * highlight/mark/flash/status/comparisonCount) so wiring scripts feel the
 * same regardless of which chart a given algorithm page uses.
 */
class AlgorithmTreeChart extends HTMLElement {
  constructor() {
    super();
    this._data = null;
    this._delay = 750;

    const root = this.attachShadow({mode: "open"});
    root.innerHTML = `
      <style>${TREE_CHART_STYLE}</style>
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

    this._svg = d3.select(root.querySelector(".main-viz"));
    this._g = this._svg.append("g");
    // Separate, permanent groups (rather than appending both kinds of
    // element straight into this._g) so links always paint underneath
    // nodes: a link entering on a later render would otherwise land after
    // — and so on top of — node circles already in the DOM from an
    // earlier render.
    this._linksG = this._g.append("g").attr("class", "links");
    this._nodesG = this._g.append("g").attr("class", "nodes");

    this._render();
  }

  get data() {
    return this._data;
  }

  set data(root) {
    this._data = root;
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
    this._nodesG.selectAll("circle").attr("fill", "steelblue").attr("opacity", 1);
    this._linksG.selectAll("path.link").attr("opacity", 1);
    this._nodesG.selectAll("text.order-badge").remove();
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

  /** Highlights one or more nodes (by id) while a comparison is examined. */
  async highlight(ids, {color = "orange", duration} = {}) {
    const sel = this._filterNodes(ids).select("circle");
    sel.attr("fill", color);
    await this._wait(duration ?? this._delay);
    sel.attr("fill", "steelblue");
  }

  /** Persists a color on the given nodes (e.g. a found target or a sorted subtree). */
  mark(ids, color = "green") {
    this._filterNodes(ids).select("circle").attr("fill", color);
  }

  /** Attaches a small persistent badge (e.g. a traversal visit order number) above a node. */
  markBadge(id, text) {
    this._filterNodes([id]).select("text.order-badge").text(text);
  }

  /** Briefly flashes every node a color, e.g. to signal a failed search. */
  async flash(color = "crimson", duration) {
    this._nodesG.selectAll("circle").attr("fill", color);
    await this._wait(Math.min(duration ?? this._delay, 400));
    this._nodesG.selectAll("circle").attr("fill", "steelblue");
  }

  _filterNodes(ids) {
    const set = new Set(ids);
    return this._nodesG.selectAll("g.node").filter(d => set.has(d.data.id));
  }

  _wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  _render() {
    this.clearWarning();
    this._g.selectAll("text.empty-message").remove();

    if (!this._data) {
      this._svg.attr("viewBox", "0 0 300 120").attr("width", 300);
      this._linksG.selectAll("path.link").remove();
      this._nodesG.selectAll("g.node").remove();
      this._g.append("text")
        .attr("class", "empty-message")
        .attr("x", 150)
        .attr("y", 60)
        .text("(empty tree)");
      return;
    }

    const hierarchyRoot = d3.hierarchy(this._data, d => [d.left, d.right].filter(Boolean));
    d3.tree().nodeSize([TREE_NODE_DX, TREE_NODE_DY])(hierarchyRoot);

    let minX = Infinity, maxX = -Infinity, maxY = 0;
    hierarchyRoot.each(d => {
      minX = Math.min(minX, d.x);
      maxX = Math.max(maxX, d.x);
      maxY = Math.max(maxY, d.y);
    });

    const width = maxX - minX + TREE_NODE_DX;
    const height = maxY + TREE_NODE_DY;
    const offsetX = -minX + TREE_NODE_DX / 2;
    const offsetY = TREE_NODE_RADIUS + 16;

    this._svg.attr("viewBox", `0 0 ${width} ${height}`).attr("width", Math.max(width, 200));
    this._g.attr("transform", `translate(${offsetX},${offsetY})`);

    const links = this._linksG.selectAll("path.link").data(hierarchyRoot.links(), d => d.target.data.id);
    links.exit().remove();
    links.enter().append("path")
      .attr("class", "link")
      .attr("fill", "none")
      .attr("stroke", "#cbd5e1")
      .attr("stroke-width", 2)
      .merge(links)
      .transition().duration(300)
      .attr("d", d3.linkVertical().x(d => d.x).y(d => d.y));

    const nodes = this._nodesG.selectAll("g.node").data(hierarchyRoot.descendants(), d => d.data.id);
    nodes.exit().remove();

    const nodesEnter = nodes.enter().append("g").attr("class", "node")
      .attr("transform", d => `translate(${d.x},${d.y})`);
    nodesEnter.append("circle").attr("r", TREE_NODE_RADIUS).attr("fill", "steelblue");
    nodesEnter.append("text").attr("class", "value-label");
    nodesEnter.append("text").attr("class", "order-badge").attr("y", -TREE_NODE_RADIUS - 6);

    const merged = nodesEnter.merge(nodes);
    merged.transition().duration(300).attr("transform", d => `translate(${d.x},${d.y})`);
    merged.select("text.value-label").text(d => d.data.value);
  }
}

const STRING_CHART_STYLE = `
  :host {
    display: block;
  }
  .viz-container {
    position: relative;
    background: var(--color-bg);
    border: 1px solid var(--color-border);
    border-radius: 8px;
    padding: 16px 12px;
    overflow-x: auto;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 10px 0;
  }
  .row-label {
    flex: 0 0 60px;
    font-size: .75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: .04em;
    color: var(--color-text-muted);
  }
  .tiles {
    display: flex;
    gap: 6px;
    min-height: 40px;
  }
  .tile {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    flex: 0 0 auto;
    border-radius: 6px;
    background: steelblue;
    color: #fff;
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
    font-size: 1rem;
    font-weight: 600;
    transition: background-color .2s ease;
  }
  .rule-line {
    min-height: 1.2em;
    font-size: .85rem;
    font-style: italic;
    color: var(--color-text-muted);
    text-align: center;
    margin: 4px 0;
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

/**
 * <algorithm-string-chart>
 *
 * Visualizes a string-transformation algorithm (a phonetic encoder, in this
 * project) as two rows of letter tiles: the input word, and the output code
 * being built up one piece at a time, with a "rule" line in between
 * describing what the current step is doing. There's no D3 dependency here
 * — unlike the bar/tree charts, this is plain DOM tiles with a CSS
 * transition for the highlight fade, since there's no layout math to do.
 *
 * The public API mirrors the other charts (reset/warn/status/
 * comparisonCount) so wiring scripts feel the same; highlight/mark are
 * split into an *Input and *Output variant since a step typically reads
 * from one row and writes to the other.
 */
class AlgorithmStringChart extends HTMLElement {
  constructor() {
    super();
    this._delay = 750;

    const root = this.attachShadow({mode: "open"});
    root.innerHTML = `
      <style>${STRING_CHART_STYLE}</style>
      <div class="viz-container">
        <div class="row">
          <span class="row-label">Input</span>
          <div class="tiles input-tiles"></div>
        </div>
        <p class="rule-line"></p>
        <div class="row">
          <span class="row-label">Output</span>
          <div class="tiles output-tiles"></div>
        </div>
        <div class="warning-overlay" hidden>
          <span class="warning-message"></span>
          <button class="warning-dismiss" type="button" aria-label="Dismiss warning">&times;</button>
        </div>
      </div>
      <p class="stat">Steps: <span class="comparison-count">0</span></p>
      <p class="stat status-line" hidden>Result: <span class="status-text"></span></p>
    `;

    this._inputTilesEl = root.querySelector(".input-tiles");
    this._outputTilesEl = root.querySelector(".output-tiles");
    this._ruleLineEl = root.querySelector(".rule-line");
    this._comparisonCountEl = root.querySelector(".comparison-count");
    this._statusLineEl = root.querySelector(".status-line");
    this._statusTextEl = root.querySelector(".status-text");
    this._warningEl = root.querySelector(".warning-overlay");
    this._warningTextEl = root.querySelector(".warning-message");
    root.querySelector(".warning-dismiss").addEventListener("click", () => this.clearWarning());
  }

  /** Renders the word being encoded, one tile per character, and clears the output row. */
  set input(word) {
    this._input = word;
    this._inputTilesEl.innerHTML = "";
    for (const char of word) {
      const tile = document.createElement("div");
      tile.className = "tile";
      tile.textContent = char;
      this._inputTilesEl.appendChild(tile);
    }
    this._outputTilesEl.innerHTML = "";
    this._ruleLineEl.textContent = "";
  }

  get input() {
    return this._input;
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

  /** Describes what the current step is doing, e.g. "M -> 5" or "vowel, skipped". */
  setRule(text) {
    this._ruleLineEl.textContent = text;
  }

  reset() {
    this.comparisonCount = 0;
    this._statusTextEl.textContent = "";
    this._statusLineEl.hidden = true;
    this._ruleLineEl.textContent = "";
    this._outputTilesEl.innerHTML = "";
    for (const tile of this._inputTilesEl.children) {
      tile.style.background = "steelblue";
    }
    this.clearWarning();
  }

  warn(message) {
    this._warningTextEl.textContent = message;
    this._warningEl.hidden = false;
  }

  clearWarning() {
    this._warningEl.hidden = true;
  }

  /** Highlights one or more input letters (by index) while a rule is examined. */
  async highlightInput(indices, {color = "orange", duration} = {}) {
    const tiles = this._tilesAt(this._inputTilesEl, indices);
    tiles.forEach(t => t.style.background = color);
    await this._wait(duration ?? this._delay);
    tiles.forEach(t => t.style.background = "steelblue");
  }

  /** Persists a color on the given input letters, e.g. gray for a dropped vowel. */
  markInput(indices, color = "steelblue") {
    this._tilesAt(this._inputTilesEl, indices).forEach(t => t.style.background = color);
  }

  /**
   * Replaces a span of input tiles with a new (possibly different-length)
   * span of letters — e.g. a whole-word rewrite rule like NYSIIS's leading
   * "KN" -> "NN", or a suffix "IE" -> "Y" that shortens the word by one
   * letter. Briefly flashes the new tiles so the rewrite is visible.
   */
  async spliceInput(start, deleteCount, newChars, {color = "orange", duration} = {}) {
    const tiles = [...this._inputTilesEl.children];
    for (let k = 0; k < deleteCount; k++) {
      tiles[start + k]?.remove();
    }
    const anchor = this._inputTilesEl.children[start] || null;
    const inserted = [];
    for (const ch of newChars) {
      const tile = document.createElement("div");
      tile.className = "tile";
      tile.textContent = ch;
      tile.style.background = color;
      this._inputTilesEl.insertBefore(tile, anchor);
      inserted.push(tile);
    }
    await this._wait(duration ?? this._delay);
    inserted.forEach(t => t.style.background = "steelblue");
  }

  /** Appends one tile (a digit or letter) to the output code, returning its index. */
  appendOutput(char, color = "steelblue") {
    const tile = document.createElement("div");
    tile.className = "tile";
    tile.textContent = char;
    tile.style.background = color;
    this._outputTilesEl.appendChild(tile);
    return this._outputTilesEl.children.length - 1;
  }

  /** Persists a color on the given output tiles, e.g. green once the code is final. */
  markOutput(indices, color = "green") {
    this._tilesAt(this._outputTilesEl, indices).forEach(t => t.style.background = color);
  }

  /** Removes every output tile, e.g. to rebuild the row once a cleanup pass replaces it. */
  clearOutput() {
    this._outputTilesEl.innerHTML = "";
  }

  /** Briefly flashes every input tile a color, e.g. to signal an invalid/empty word. */
  async flash(color = "crimson", duration) {
    const tiles = [...this._inputTilesEl.children];
    tiles.forEach(t => t.style.background = color);
    await this._wait(Math.min(duration ?? this._delay, 400));
    tiles.forEach(t => t.style.background = "steelblue");
  }

  _tilesAt(container, indices) {
    const set = new Set(indices);
    return [...container.children].filter((_t, i) => set.has(i));
  }

  _wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

const MATRIX_CHART_STYLE = `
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
    padding: 16px 12px;
    overflow-x: auto;
  }
  table.matrix {
    border-collapse: collapse;
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
  }
  table.matrix th,
  table.matrix td {
    width: 36px;
    height: 36px;
    min-width: 36px;
    text-align: center;
    font-size: .9rem;
    border: 1px solid var(--color-border);
  }
  table.matrix th {
    background: var(--color-bg);
    color: var(--color-text-muted);
    font-weight: 600;
  }
  table.matrix td.cell {
    background: var(--color-surface, #fff);
    color: var(--color-text);
    transition: background-color .2s ease;
  }
  .rule-line {
    min-height: 1.2em;
    font-size: .85rem;
    font-style: italic;
    color: var(--color-text-muted);
    text-align: center;
    margin: 10px 0 0;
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

/**
 * <algorithm-matrix-chart>
 *
 * Visualizes a dynamic-programming table (Levenshtein distance, in this
 * project — but generic enough for any two-sequence DP like LCS) as an HTML
 * table: `setWords` lays out the (rows+1) x (cols+1) grid with an "ε"
 * (empty-prefix) row/column, `setCell` fills in a value as it's computed,
 * `highlightCell` briefly lights up a cell together with the (up to three)
 * cells its value was derived from, and `mark` persists a color on a set of
 * cells — typically the backtraced edit path once the table is complete.
 *
 * The public API mirrors the other charts (reset/warn/status/
 * comparisonCount) so wiring scripts feel the same regardless of which
 * chart a given algorithm page uses.
 */
class AlgorithmMatrixChart extends HTMLElement {
  constructor() {
    super();
    this._delay = 750;

    const root = this.attachShadow({mode: "open"});
    root.innerHTML = `
      <style>${MATRIX_CHART_STYLE}</style>
      <div class="viz-container">
        <table class="matrix"></table>
        <div class="warning-overlay" hidden>
          <span class="warning-message"></span>
          <button class="warning-dismiss" type="button" aria-label="Dismiss warning">&times;</button>
        </div>
      </div>
      <p class="rule-line"></p>
      <p class="stat">Cells filled: <span class="comparison-count">0</span></p>
      <p class="stat status-line" hidden>Result: <span class="status-text"></span></p>
    `;

    this._tableEl = root.querySelector("table.matrix");
    this._ruleLineEl = root.querySelector(".rule-line");
    this._comparisonCountEl = root.querySelector(".comparison-count");
    this._statusLineEl = root.querySelector(".status-line");
    this._statusTextEl = root.querySelector(".status-text");
    this._warningEl = root.querySelector(".warning-overlay");
    this._warningTextEl = root.querySelector(".warning-message");
    root.querySelector(".warning-dismiss").addEventListener("click", () => this.clearWarning());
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

  /**
   * Builds an empty (rowWord.length+1) x (colWord.length+1) grid: rowWord
   * runs down the side, colWord runs across the top, each prefixed with an
   * "ε" header cell for the empty-prefix base case.
   */
  setWords(rowWord, colWord) {
    this._tableEl.innerHTML = "";
    this._ruleLineEl.textContent = "";

    const headerRow = document.createElement("tr");
    headerRow.appendChild(this._headerCell(""));
    headerRow.appendChild(this._headerCell("ε"));
    for (const ch of colWord) {
      headerRow.appendChild(this._headerCell(ch));
    }
    this._tableEl.appendChild(headerRow);

    for (let i = 0; i <= rowWord.length; i++) {
      const tr = document.createElement("tr");
      tr.appendChild(this._headerCell(i === 0 ? "ε" : rowWord[i - 1]));
      for (let j = 0; j <= colWord.length; j++) {
        const td = document.createElement("td");
        td.className = "cell";
        td.dataset.i = i;
        td.dataset.j = j;
        tr.appendChild(td);
      }
      this._tableEl.appendChild(tr);
    }
  }

  _headerCell(text) {
    const th = document.createElement("th");
    th.textContent = text;
    return th;
  }

  _cell(i, j) {
    return this._tableEl.querySelector(`td[data-i="${i}"][data-j="${j}"]`);
  }

  /** Sets a cell's value, e.g. once its base case or DP recurrence is computed. */
  setCell(i, j, value) {
    const cell = this._cell(i, j);
    if (cell) {
      cell.textContent = value;
    }
  }

  /** Highlights the cell being computed and the (up to three) source cells its value was derived from, then settles back to the plain filled look. */
  async highlightCell(i, j, {sources = [], color = "orange", sourceColor = "#bfdbfe", duration} = {}) {
    const target = this._cell(i, j);
    const sourceCells = sources.map(([si, sj]) => this._cell(si, sj)).filter(Boolean);
    if (target) {
      target.style.background = color;
    }
    sourceCells.forEach(c => c.style.background = sourceColor);
    await this._wait(duration ?? this._delay);
    if (target) {
      target.style.background = "";
    }
    sourceCells.forEach(c => c.style.background = "");
  }

  /** Persists a color on the given [i, j] cells, e.g. the backtraced edit path. */
  mark(cells, color = "#86efac") {
    cells.forEach(([i, j]) => {
      const cell = this._cell(i, j);
      if (cell) {
        cell.style.background = color;
      }
    });
  }

  /** Describes what the current step is doing, e.g. "Substitute 'k' -> 's'". */
  setRule(text) {
    this._ruleLineEl.textContent = text;
  }

  reset() {
    this.comparisonCount = 0;
    this._statusTextEl.textContent = "";
    this._statusLineEl.hidden = true;
    this._ruleLineEl.textContent = "";
    this._tableEl.querySelectorAll("td.cell").forEach(c => {
      c.textContent = "";
      c.style.background = "";
    });
    this.clearWarning();
  }

  warn(message) {
    this._warningTextEl.textContent = message;
    this._warningEl.hidden = false;
  }

  clearWarning() {
    this._warningEl.hidden = true;
  }

  /** Briefly flashes every cell a color, e.g. to signal an invalid input. */
  async flash(color = "crimson", duration) {
    const cells = [...this._tableEl.querySelectorAll("td.cell")];
    cells.forEach(c => c.style.background = color);
    await this._wait(Math.min(duration ?? this._delay, 400));
    cells.forEach(c => c.style.background = "");
  }

  _wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

const DUAL_STRING_CHART_STYLE = `
  :host {
    display: block;
  }
  .viz-container {
    position: relative;
    background: var(--color-bg);
    border: 1px solid var(--color-border);
    border-radius: 8px;
    padding: 16px 12px;
    overflow-x: auto;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 10px 0;
  }
  .row-label {
    flex: 0 0 60px;
    font-size: .75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: .04em;
    color: var(--color-text-muted);
  }
  .tiles {
    display: flex;
    gap: 6px;
    min-height: 52px;
  }
  .tile-wrap {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
  }
  .badge {
    display: block;
    height: 12px;
    font-size: .65rem;
    font-weight: 700;
    color: var(--color-primary);
  }
  .tile {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    flex: 0 0 auto;
    border-radius: 6px;
    background: steelblue;
    color: #fff;
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
    font-size: 1rem;
    font-weight: 600;
    transition: background-color .2s ease, box-shadow .2s ease;
  }
  .tile.in-window {
    box-shadow: 0 0 0 3px var(--color-primary);
  }
  .tile.prefix {
    box-shadow: inset 0 0 0 3px #f59e0b;
  }
  .tile.in-window.prefix {
    box-shadow: 0 0 0 3px var(--color-primary), inset 0 0 0 3px #f59e0b;
  }
  .rule-line {
    min-height: 1.2em;
    font-size: .85rem;
    font-style: italic;
    color: var(--color-text-muted);
    text-align: center;
    margin: 4px 0;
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

/**
 * <algorithm-dual-string-chart>
 *
 * Visualizes an algorithm that compares two independent strings (Jaro-
 * Winkler, in this project) as two rows of letter tiles, "A" and "B" — as
 * opposed to <algorithm-string-chart>'s single input-becomes-output layout.
 * Each tile can carry a small badge above it (e.g. a shared match-order
 * number for a matched pair), a dashed ring to show it currently sits
 * inside the other row's active search window, and a persistent gold inset
 * ring to show it's part of a scored common prefix.
 *
 * The public API mirrors the other charts (reset/warn/status/
 * comparisonCount); highlight/mark take a `row` ("A" or "B") since either
 * row can be the one being read from at a given step.
 */
class AlgorithmDualStringChart extends HTMLElement {
  constructor() {
    super();
    this._delay = 750;

    const root = this.attachShadow({mode: "open"});
    root.innerHTML = `
      <style>${DUAL_STRING_CHART_STYLE}</style>
      <div class="viz-container">
        <div class="row">
          <span class="row-label">A</span>
          <div class="tiles tiles-a"></div>
        </div>
        <p class="rule-line"></p>
        <div class="row">
          <span class="row-label">B</span>
          <div class="tiles tiles-b"></div>
        </div>
        <div class="warning-overlay" hidden>
          <span class="warning-message"></span>
          <button class="warning-dismiss" type="button" aria-label="Dismiss warning">&times;</button>
        </div>
      </div>
      <p class="stat">Comparisons: <span class="comparison-count">0</span></p>
      <p class="stat status-line" hidden>Result: <span class="status-text"></span></p>
    `;

    this._tilesA = root.querySelector(".tiles-a");
    this._tilesB = root.querySelector(".tiles-b");
    this._ruleLineEl = root.querySelector(".rule-line");
    this._comparisonCountEl = root.querySelector(".comparison-count");
    this._statusLineEl = root.querySelector(".status-line");
    this._statusTextEl = root.querySelector(".status-text");
    this._warningEl = root.querySelector(".warning-overlay");
    this._warningTextEl = root.querySelector(".warning-message");
    root.querySelector(".warning-dismiss").addEventListener("click", () => this.clearWarning());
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

  /** Renders both strings, one tile per character, and clears rules/badges/windows. */
  setStrings(a, b) {
    this._a = a;
    this._b = b;
    this._buildRow(this._tilesA, a);
    this._buildRow(this._tilesB, b);
    this._ruleLineEl.textContent = "";
  }

  _buildRow(container, str) {
    container.innerHTML = "";
    for (const ch of str) {
      const wrap = document.createElement("div");
      wrap.className = "tile-wrap";
      const badge = document.createElement("span");
      badge.className = "badge";
      const tile = document.createElement("div");
      tile.className = "tile";
      tile.textContent = ch;
      wrap.appendChild(badge);
      wrap.appendChild(tile);
      container.appendChild(wrap);
    }
  }

  /** Describes what the current step is doing, e.g. "Checking 'M' against B[2]". */
  setRule(text) {
    this._ruleLineEl.textContent = text;
  }

  _rowEl(row) {
    return row === "A" ? this._tilesA : this._tilesB;
  }

  _tileAt(row, index) {
    return this._rowEl(row).children[index]?.querySelector(".tile") ?? null;
  }

  _badgeAt(row, index) {
    return this._rowEl(row).children[index]?.querySelector(".badge") ?? null;
  }

  /** Highlights one or more tiles in a row (by index) while a comparison is examined. */
  async highlight(row, indices, {color = "orange", duration} = {}) {
    const tiles = indices.map(i => this._tileAt(row, i)).filter(Boolean);
    tiles.forEach(t => t.style.background = color);
    await this._wait(duration ?? this._delay);
    tiles.forEach(t => t.style.background = "steelblue");
  }

  /** Persists a color on the given tiles in a row, e.g. green for a match, gray for no match. */
  mark(row, indices, color = "steelblue") {
    indices.forEach(i => {
      const t = this._tileAt(row, i);
      if (t) {
        t.style.background = color;
      }
    });
  }

  /** Sets the small order badge above a tile, e.g. the shared number for a matched pair. */
  setBadge(row, index, text) {
    const badge = this._badgeAt(row, index);
    if (badge) {
      badge.textContent = text;
    }
  }

  /** Shows the active search window in a row as a ring around tiles [start, end]. */
  setWindow(row, start, end) {
    [...this._rowEl(row).children].forEach((wrap, i) => {
      wrap.querySelector(".tile").classList.toggle("in-window", i >= start && i <= end);
    });
  }

  /** Clears the window ring from a row. */
  clearWindow(row) {
    this._rowEl(row).querySelectorAll(".tile").forEach(t => t.classList.remove("in-window"));
  }

  /** Rings the first `count` tiles of both rows to show the scored common prefix. */
  markPrefix(count) {
    for (let i = 0; i < count; i++) {
      this._tileAt("A", i)?.classList.add("prefix");
      this._tileAt("B", i)?.classList.add("prefix");
    }
  }

  reset() {
    this.comparisonCount = 0;
    this._statusTextEl.textContent = "";
    this._statusLineEl.hidden = true;
    this._ruleLineEl.textContent = "";
    [...this._tilesA.children, ...this._tilesB.children].forEach(wrap => {
      wrap.querySelector(".tile").style.background = "steelblue";
      wrap.querySelector(".tile").classList.remove("in-window", "prefix");
      wrap.querySelector(".badge").textContent = "";
    });
    this.clearWarning();
  }

  warn(message) {
    this._warningTextEl.textContent = message;
    this._warningEl.hidden = false;
  }

  clearWarning() {
    this._warningEl.hidden = true;
  }

  /** Briefly flashes every tile a color, e.g. to signal an invalid/empty input. */
  async flash(color = "crimson", duration) {
    const tiles = [...this._tilesA.children, ...this._tilesB.children].map(w => w.querySelector(".tile"));
    tiles.forEach(t => t.style.background = color);
    await this._wait(Math.min(duration ?? this._delay, 400));
    tiles.forEach(t => t.style.background = "steelblue");
  }

  _wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

const VECTOR_CHART_STYLE = `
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
    height: auto;
  }
  .legend {
    display: flex;
    gap: 20px;
    margin-top: 10px;
    font-size: .8rem;
    color: var(--color-text-muted);
  }
  .legend-item {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .legend-swatch {
    width: 12px;
    height: 12px;
    border-radius: 3px;
    flex-shrink: 0;
  }
  .rule-line {
    min-height: 1.2em;
    font-size: .85rem;
    font-style: italic;
    color: var(--color-text-muted);
    text-align: center;
    margin: 10px 0 0;
  }
  .stat {
    margin: 12px 0 0;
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

const VECTOR_CHART_COLOR_A = "steelblue";
const VECTOR_CHART_COLOR_B = "#f97316";

/**
 * <algorithm-vector-chart>
 *
 * Visualizes an algorithm that compares two strings as frequency vectors
 * (cosine similarity over character n-grams, in this project) as a grouped
 * bar chart: one group per distinct n-gram ("term"), with an A-count bar
 * and a B-count bar side by side. `highlightTerm` briefly rings both bars
 * in a group while it's being examined; `markShared` persists a green ring
 * once a term is known to contribute to the dot product (nonzero in both
 * strings), and `markUnique` dims a term that only one string produced.
 *
 * The public API mirrors the other charts (reset/warn/status/
 * comparisonCount/setRule); `updateTotals` additionally reports the running
 * dot product and sum-of-squares as the vocabulary is walked, since — unlike
 * a single edit count — cosine similarity's final score depends on three
 * numbers accumulated together.
 */
class AlgorithmVectorChart extends HTMLElement {
  constructor() {
    super();
    this._delay = 750;
    this._terms = [];

    const root = this.attachShadow({mode: "open"});
    root.innerHTML = `
      <style>${VECTOR_CHART_STYLE}</style>
      <div class="viz-container">
        <svg class="main-viz"></svg>
        <div class="warning-overlay" hidden>
          <span class="warning-message"></span>
          <button class="warning-dismiss" type="button" aria-label="Dismiss warning">&times;</button>
        </div>
      </div>
      <div class="legend">
        <span class="legend-item"><span class="legend-swatch" style="background:${VECTOR_CHART_COLOR_A}"></span>Word A</span>
        <span class="legend-item"><span class="legend-swatch" style="background:${VECTOR_CHART_COLOR_B}"></span>Word B</span>
      </div>
      <p class="rule-line"></p>
      <p class="stat">Terms compared: <span class="comparison-count">0</span></p>
      <p class="stat">Running totals: <span class="totals-text">—</span></p>
      <p class="stat status-line" hidden>Result: <span class="status-text"></span></p>
    `;

    this._svg = d3.select(root.querySelector(".main-viz"));
    this._g = this._svg.append("g");
    this._barsG = this._g.append("g").attr("class", "bars");
    this._xAxisG = this._g.append("g").attr("class", "x-axis");
    this._yAxisG = this._g.append("g").attr("class", "y-axis");

    this._ruleLineEl = root.querySelector(".rule-line");
    this._comparisonCountEl = root.querySelector(".comparison-count");
    this._totalsTextEl = root.querySelector(".totals-text");
    this._statusLineEl = root.querySelector(".status-line");
    this._statusTextEl = root.querySelector(".status-text");
    this._warningEl = root.querySelector(".warning-overlay");
    this._warningTextEl = root.querySelector(".warning-message");
    root.querySelector(".warning-dismiss").addEventListener("click", () => this.clearWarning());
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

  /** Describes what the current step is doing, e.g. "'ht' appears in both — contributes to the dot product". */
  setRule(text) {
    this._ruleLineEl.textContent = text;
  }

  /** Reports the running dot product and sum-of-squares as the vocabulary is walked. */
  updateTotals({dot, sumSqA, sumSqB}) {
    this._totalsTextEl.textContent = `dot = ${dot}, Σa² = ${sumSqA}, Σb² = ${sumSqB}`;
  }

  /** Renders a grouped bar chart: one group per vocabulary term, with an A-count bar and a B-count bar. */
  setVocabulary(terms, countsA, countsB) {
    this._terms = terms;
    this._ruleLineEl.textContent = "";
    this._totalsTextEl.textContent = "—";
    this.clearWarning();

    const margin = {top: 16, right: 20, bottom: 56, left: 40};
    const groupWidth = 52;
    const width = Math.max(280, terms.length * groupWidth);
    const height = 240;

    this._svg
      .attr("width", width + margin.left + margin.right)
      .attr("height", height + margin.top + margin.bottom)
      .attr("viewBox", `0 0 ${width + margin.left + margin.right} ${height + margin.top + margin.bottom}`);
    this._g.attr("transform", `translate(${margin.left},${margin.top})`);

    const x0 = d3.scaleBand().domain(terms).range([0, width]).padding(0.3);
    const x1 = d3.scaleBand().domain(["A", "B"]).range([0, x0.bandwidth()]).padding(0.15);
    const maxCount = Math.max(1, d3.max(countsA) || 0, d3.max(countsB) || 0);
    const y = d3.scaleLinear().domain([0, maxCount]).nice().range([height, 0]);

    const groups = this._barsG.selectAll("g.term-group").data(terms, d => d);
    groups.exit().remove();
    const groupsEnter = groups.enter().append("g").attr("class", "term-group");
    groupsEnter.append("rect").attr("class", "bar-a");
    groupsEnter.append("rect").attr("class", "bar-b");

    const merged = groupsEnter.merge(groups).attr("transform", d => `translate(${x0(d)},0)`);

    merged.select("rect.bar-a")
      .attr("x", x1("A"))
      .attr("width", x1.bandwidth())
      .attr("y", (d, i) => y(countsA[i]))
      .attr("height", (d, i) => height - y(countsA[i]))
      .attr("fill", VECTOR_CHART_COLOR_A)
      .attr("opacity", 1)
      .attr("stroke", "none")
      .classed("shared", false)
      .classed("unique", false);

    merged.select("rect.bar-b")
      .attr("x", x1("B"))
      .attr("width", x1.bandwidth())
      .attr("y", (d, i) => y(countsB[i]))
      .attr("height", (d, i) => height - y(countsB[i]))
      .attr("fill", VECTOR_CHART_COLOR_B)
      .attr("opacity", 1)
      .attr("stroke", "none")
      .classed("shared", false)
      .classed("unique", false);

    this._xAxisG.attr("transform", `translate(0,${height})`).call(d3.axisBottom(x0));
    this._xAxisG.selectAll("text")
      .attr("transform", "rotate(-40)")
      .style("text-anchor", "end")
      .attr("dx", "-0.5em")
      .attr("dy", "0.4em");
    this._yAxisG.call(d3.axisLeft(y).ticks(Math.min(maxCount, 6)).tickFormat(d3.format("d")));
  }

  _groupFor(term) {
    return this._barsG.selectAll("g.term-group").filter(d => d === term);
  }

  /** Briefly rings both bars in a term's group while it's being examined, then settles to whatever persisted marking (if any) applies. */
  async highlightTerm(term, {duration} = {}) {
    const rects = this._groupFor(term).selectAll("rect");
    rects.attr("stroke", "#f59e0b").attr("stroke-width", 3);
    await this._wait(duration ?? this._delay);
    rects.each(function () {
      const rect = d3.select(this);
      rect.attr("stroke", rect.classed("shared") ? "#16a34a" : "none");
    });
  }

  /** Persists a green ring on a term's bars, e.g. once it's known to contribute to the dot product. */
  markShared(term) {
    this._groupFor(term).selectAll("rect")
      .classed("shared", true)
      .attr("stroke", "#16a34a")
      .attr("stroke-width", 3);
  }

  /** Dims a term's bars, e.g. once it's known to appear in only one of the two strings. */
  markUnique(term) {
    this._groupFor(term).selectAll("rect")
      .classed("unique", true)
      .attr("opacity", 0.45);
  }

  reset() {
    this.comparisonCount = 0;
    this._statusTextEl.textContent = "";
    this._statusLineEl.hidden = true;
    this._ruleLineEl.textContent = "";
    this._totalsTextEl.textContent = "—";
    this._barsG.selectAll("rect")
      .attr("stroke", "none")
      .attr("opacity", 1)
      .classed("shared", false)
      .classed("unique", false);
    this.clearWarning();
  }

  warn(message) {
    this._warningTextEl.textContent = message;
    this._warningEl.hidden = false;
  }

  clearWarning() {
    this._warningEl.hidden = true;
  }

  /** Briefly flashes every bar a color, e.g. to signal an invalid/empty input. */
  async flash(color = "crimson", duration) {
    const rects = this._barsG.selectAll("rect");
    rects.attr("fill", color);
    await this._wait(Math.min(duration ?? this._delay, 400));
    this._barsG.selectAll("rect.bar-a").attr("fill", VECTOR_CHART_COLOR_A);
    this._barsG.selectAll("rect.bar-b").attr("fill", VECTOR_CHART_COLOR_B);
  }

  _wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

customElements.define("algorithm-bar-chart", AlgorithmBarChart);
customElements.define("algorithm-results-chart", AlgorithmResultsChart);
customElements.define("algorithm-tree-chart", AlgorithmTreeChart);
customElements.define("algorithm-string-chart", AlgorithmStringChart);
customElements.define("algorithm-matrix-chart", AlgorithmMatrixChart);
customElements.define("algorithm-dual-string-chart", AlgorithmDualStringChart);
customElements.define("algorithm-vector-chart", AlgorithmVectorChart);
