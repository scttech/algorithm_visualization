const viz = document.getElementById("viz");
const results = document.getElementById("results");

const getDataParameters = () => {
  const numberOfItems = parseInt(document.getElementById("numItems").value);
  const min = parseInt(document.getElementById("minNumber").value);
  const max = parseInt(document.getElementById("maxNumber").value);
  return {numberOfItems, min, max};
}

const randomArray = (numberOfItems, min, max) => {
  const arr = [];
  for (let i = 0; i < numberOfItems; i++) {
    arr.push(Math.floor(Math.random() * (max - min + 1)) + min);
  }
  return arr;
}

const setTargetValue = (value) => {
  document.getElementById("targetValue").value = value;
}

const isSortedChecked = () => document.getElementById("sortedCheckbox").checked;

function generateRandomData() {
  const {numberOfItems, min, max} = getDataParameters();
  const data = randomArray(numberOfItems, min, max);
  if (isSortedChecked()) {
    data.sort((a, b) => a - b);
  }

  // Average case: search for a value that happens to exist somewhere in the list
  const targetIndex = Math.floor(Math.random() * data.length);
  setTargetValue(data[targetIndex]);

  results.reset();
  viz.data = data;
}

function generateBestCase() {
  const {numberOfItems, min, max} = getDataParameters();

  // Best case: an evenly-spaced (arithmetic) sequence. Interpolation
  // search's straight-line estimate lands exactly on the target for any
  // value actually in an evenly-spaced list.
  const data = [];
  for (let i = 0; i < numberOfItems; i++) {
    const value = numberOfItems === 1 ? min : Math.round(min + (max - min) * i / (numberOfItems - 1));
    data.push(value);
  }

  setTargetValue(data[Math.floor(data.length / 2)]);

  results.reset();
  viz.data = data;
}

function generateWorstCase() {
  const {numberOfItems, min, max} = getDataParameters();

  // Worst case: a tight cluster of consecutive values plus one large
  // outlier. The outlier inflates arr[high], skewing every interpolation
  // estimate toward the low end and forcing the search to creep through
  // the cluster one index at a time, similar to sequential search.
  const data = [];
  for (let i = 0; i < numberOfItems - 1; i++) {
    data.push(min + i);
  }
  const gap = Math.max(1000, (max - min) * Math.max(numberOfItems, 1));
  data.push(min + Math.max(numberOfItems - 2, 0) + gap);

  setTargetValue(data[Math.max(numberOfItems - 2, 0)]);

  results.reset();
  viz.data = data;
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

// Default data — evenly spaced and sorted, since that's what interpolation search expects
viz.data = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
setTargetValue(viz.data[viz.data.length - 1]);
