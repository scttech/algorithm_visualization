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

const EXAMPLE_WORDS = ["Knight", "Photo", "Special", "Judge", "Thompson", "Xylophone"];

const setWordInput = (value) => {
  document.getElementById("wordInput").value = value;
}

function useRandomExample() {
  const word = EXAMPLE_WORDS[Math.floor(Math.random() * EXAMPLE_WORDS.length)];
  setWordInput(word);
  runMetaphone();
}
