const viz = document.getElementById("viz");
const results = document.getElementById("results");

const updateDelayValue = (value) => {
  const delayValueElement = document.getElementById('delayValue');
  if (value >= 1000) {
    delayValueElement.textContent = (value / 1000).toFixed(1) + ' s';
  } else {
    delayValueElement.textContent = value + ' ms';
  }
  viz.delay = value;
}

const EXAMPLE_PAIRS = [
  ["night", "nacht"],
  ["karolin", "kathrin"],
  ["fire truck", "truck fire"],
  ["television", "revolution"],
  ["algorithm", "logarithm"]
];

const setWordInputs = (a, b) => {
  document.getElementById("wordA").value = a;
  document.getElementById("wordB").value = b;
}

function useRandomExample() {
  const [a, b] = EXAMPLE_PAIRS[Math.floor(Math.random() * EXAMPLE_PAIRS.length)];
  setWordInputs(a, b);
  runCosineSimilarity();
}
