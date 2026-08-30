const viz = document.getElementById("viz");
const results = document.getElementById("results");

const getTreeParameters = () => {
  const numberOfItems = parseInt(document.getElementById("numItems").value);
  const min = parseInt(document.getElementById("minNumber").value);
  const max = parseInt(document.getElementById("maxNumber").value);
  return {numberOfItems, min, max};
}

/** Draws numberOfItems distinct values from [min, max], in random order. */
const randomUniqueValues = (numberOfItems, min, max) => {
  const possible = Math.max(max - min + 1, 0);
  const n = Math.min(numberOfItems, possible);
  const seen = new Set();
  while (seen.size < n) {
    seen.add(Math.floor(Math.random() * (max - min + 1)) + min);
  }
  return Array.from(seen);
}

const setTargetValue = (value) => {
  document.getElementById("targetValue").value = value;
}

const updateDelayValue = (value) => {
  const delayValueElement = document.getElementById('delayValue');
  if (value >= 1000) {
    delayValueElement.textContent = (value / 1000).toFixed(1) + ' s';
  } else {
    delayValueElement.textContent = value + ' ms';
  }
  viz.delay = value;
}
