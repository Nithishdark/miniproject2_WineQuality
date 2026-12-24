// [API name, label, unit, example, description]
const GROUPS = {
  "Acidity": [
    ["fixed acidity", "Fixed Acidity", "g/dm³", 7.4, "Non-evaporating acids, mainly tartaric."],
    ["volatile acidity", "Volatile Acidity", "g/dm³", 0.45, "Acetic acid; too much tastes of vinegar."],
    ["citric acid", "Citric Acid", "g/dm³", 0.36, "Adds freshness."],
    ["pH", "pH", "0–14", 3.3, "Lower means more acidic."]],
  "Sugar and salt": [
    ["residual sugar", "Residual Sugar", "g/dm³", 2.1, "Sugar left after fermentation."],
    ["chlorides", "Chlorides", "g/dm³", 0.07, "The amount of salt."]],
  "Sulfur compounds": [
    ["free sulfur dioxide", "Free Sulfur Dioxide", "mg/dm³", 20, "Unbound SO₂ that protects against microbes."],
    ["total sulfur dioxide", "Total Sulfur Dioxide", "mg/dm³", 45, "Free plus bound SO₂."],
    ["sulphates", "Sulphates", "g/dm³", 0.68, "An additive that supports preservation."]],
  "Body": [
    ["density", "Density", "g/cm³", 0.996, "Depends largely on sugar and alcohol."],
    ["alcohol", "Alcohol", "% vol", 10.5, "Alcohol content by volume."]]
};
const NOTES = {
  3: ["Poor", "#7a5c58", "The chemistry resembles the lowest-rated wines, which are very rare in the data."],
  4: ["Below average", "#96614a", "The profile resembles wines with noticeable shortcomings."],
  5: ["Average", "#b0506a", "A typical, everyday profile."],
  6: ["Good", "#9c2f55", "A sound, fairly well-balanced profile."],
  7: ["Very good", "#7d1538", "The profile resembles well-rated wines."],
  8: ["Excellent", "#8a651f", "The chemistry resembles the top-rated wines, which are rare in the data."]
};
const $ = id => document.getElementById(id);
const form = $("form"), button = $("submit"), result = $("result");
let request = 0;

$("groups").innerHTML = Object.entries(GROUPS).map(([group, fields]) =>
  `<fieldset><legend>${group}</legend><div class="fields">${fields.map(([name, label, unit, example, help]) =>
    `<label>${label} (${unit})<input type="number" step="any" min="0" name="${name}" placeholder="e.g. ${example}"><small>${help}</small></label>`
  ).join("")}</div></fieldset>`).join("");

const inputs = [...form.querySelectorAll("input")];

function clearResult() {
  request++; // ignore any reply still on its way
  result.hidden = true;
  $("error").textContent = "";
  button.disabled = false;
  button.classList.remove("loading");
}

form.addEventListener("input", e => { e.target.removeAttribute("aria-invalid"); clearResult(); });
form.addEventListener("reset", () => { inputs.forEach(i => i.removeAttribute("aria-invalid")); clearResult(); });

function markInvalid(names) {
  inputs.forEach(i => i.setAttribute("aria-invalid", names.includes(i.name)));
  inputs.find(i => names.includes(i.name))?.focus();
}

form.addEventListener("submit", async e => {
  e.preventDefault();
  clearResult();
  const bad = inputs.filter(i => i.value === "" || !(Number(i.value) >= 0) ||
    (i.name === "pH" && i.value > 14) || (i.name === "alcohol" && i.value > 100)).map(i => i.name);
  markInvalid(bad);
  if (bad.length) {
    $("error").textContent = "Enter a valid, non-negative number in each highlighted field.";
    return;
  }
  const id = request;
  button.disabled = true;
  button.classList.add("loading");
  try {
    const response = await fetch("/api/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(inputs.map(i => [i.name, Number(i.value)])))
    });
    const data = await response.json();
    if (id !== request) return;
    if (!data.success) {
      markInvalid(Object.keys(data.fields || {}));
      throw new Error(data.error);
    }
    show(data.predicted_quality);
  } catch (err) {
    if (id !== request) return;
    $("error").textContent = err instanceof TypeError || err instanceof SyntaxError
      ? "Could not reach the server. Check that Flask is running, then try again." : err.message;
  }
  button.disabled = false;
  button.classList.remove("loading");
});

function show(score) {
  const [title, tone, text] = NOTES[score];
  result.style.setProperty("--tone", tone);
  result.innerHTML = `${$("glass").outerHTML.replace('id="glass"', "")}<div>
    <p class="score">${score}</p><h3>${title} quality</h3>
    <div class="scale" aria-label="Score ${score} on a scale of 3 to 8">${[3,4,5,6,7,8].map(n =>
      `<span class="${n === score ? "on" : ""}">${n}</span>`).join("")}</div>
    <p>${text}</p><small>Machine Learning estimate, not a laboratory measurement.</small></div>`;
  result.hidden = false;
  requestAnimationFrame(() => result.querySelector(".wine").style.clipPath = `inset(${100 - (score - 2) / 6 * 90}% 0 0 0)`);
  result.scrollIntoView({ block: "nearest" });
}
// [min, max, decimal places]
const RANGES = {
  "fixed acidity": [6, 11, 1], "volatile acidity": [0.25, 0.85, 2],
  "citric acid": [0, 0.6, 2], "residual sugar": [1.5, 4, 1],
  "chlorides": [0.05, 0.12, 3], "free sulfur dioxide": [5, 30, 0],
  "total sulfur dioxide": [30, 100, 0], "density": [0.994, 0.999, 4],
  "pH": [3.05, 3.55, 2], "sulphates": [0.45, 0.95, 2], "alcohol": [9, 13, 1]
};

$("random").addEventListener("click", () => {
  inputs.forEach(input => {
    const [min, max, decimals] = RANGES[input.name];
    input.value = (min + Math.random() * (max - min)).toFixed(decimals);
    input.removeAttribute("aria-invalid");
  });
  clearResult(); // hide the previous prediction
});