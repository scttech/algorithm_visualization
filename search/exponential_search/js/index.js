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
  const data = randomArray(numberOfItems, min, max).sort((a, b) => a - b);

  // Best case: the target is the very first element, found in one comparison
  setTargetValue(data[0]);

  results.reset();
  viz.data = data;
}

function generateWorstCase() {
  const {numberOfItems, min, max} = getDataParameters();
  const data = randomArray(numberOfItems, min, max).sort((a, b) => a - b);

  // Worst case: a target outside the [min, max] range can't be in the list,
  // forcing the bound to double all the way to the end before the binary
  // search phase even begins
  setTargetValue(max + 1);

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

// Default data — sorted, since that's what exponential search expects
viz.data = [10, 20, 30, 35, 45, 50, 55, 60, 80, 100];
setTargetValue(viz.data[viz.data.length - 1]);
