const viz = document.getElementById("viz");
const results = document.getElementById("results");

const getDataParameters = () => {
  const numberOfItems = parseInt(document.getElementById("numItems").value);
  const min = parseInt(document.getElementById("minNumber").value);
  const max = parseInt(document.getElementById("maxNumber").value);
  return {numberOfItems, min, max};
}

function generateRandomData() {
  const {numberOfItems, min, max} = getDataParameters();

  const data = [];
  for (let i = 0; i < numberOfItems; i++) {
    const num = Math.floor(Math.random() * (max - min + 1)) + min;
    data.push(num);
  }

  results.reset();
  viz.data = data;
}

function generateBestCase() {
  const {numberOfItems, min, max} = getDataParameters();

  const data = [];
  let generatedNumber = min;
  for (let i = 0; i < numberOfItems; i++) {
    data.push(generatedNumber);
    if (generatedNumber < max) {
      generatedNumber++;
    }
  }

  results.reset();
  viz.data = data;
}

function generateWorstCase() {
  const {numberOfItems, min, max} = getDataParameters();

  const data = [];
  let generatedNumber = max;
  for (let i = 0; i < numberOfItems; i++) {
    data.push(generatedNumber);
    if (generatedNumber > min) {
      generatedNumber--;
    }
  }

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

// Data: Replace this array with your numerical values
viz.data = [30, 80, 45, 60, 20, 90, 100, 55, 35, 50];
