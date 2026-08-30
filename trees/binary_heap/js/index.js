const arrayViz = document.getElementById("arrayViz");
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

const isMaxHeap = () => document.querySelector('input[name="heapType"]:checked').value === "max";

const updateDelayValue = (value) => {
  const delayValueElement = document.getElementById('delayValue');
  if (value >= 1000) {
    delayValueElement.textContent = (value / 1000).toFixed(1) + ' s';
  } else {
    delayValueElement.textContent = value + ' ms';
  }
  arrayViz.delay = value;
  viz.delay = value;
}
