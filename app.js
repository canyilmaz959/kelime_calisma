const DATA_URL = "./data/goethe_a2_kelime_listesi.json";

let categorizedData = {};
let allWords = [];
let activePoolSource = [];
let pool = [];
let currentIndex = 0;
let round = 1;
let correctCount = 0;
let wrongCount = 0;

const categorySelect = document.getElementById("categorySelect");
const roundBadge = document.getElementById("roundBadge");
const progressBadge = document.getElementById("progressBadge");
const typeBadge = document.getElementById("typeBadge");
const wordText = document.getElementById("wordText");
const wordMeta = document.getElementById("wordMeta");
const exampleText = document.getElementById("exampleText");
const optionsContainer = document.getElementById("optionsContainer");
const nextBtn = document.getElementById("nextBtn");
const correctEl = document.getElementById("correctCount");
const wrongEl = document.getElementById("wrongCount");
const totalEl = document.getElementById("totalCount");

// Fisher-Yates karıştırma algoritması
function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function populateCategories() {
  Object.entries(categorizedData).forEach(([catName, items]) => {
    const opt = document.createElement("option");
    opt.value = catName;
    opt.textContent = `${catName} (${items.length})`;
    categorySelect.appendChild(opt);
  });
}

function startNewRound() {
  pool = shuffle(activePoolSource);
  currentIndex = 0;
  roundBadge.textContent = `Tur ${round}`;
}

function setActiveCategory(selectedKey) {
  if (selectedKey === "__ALL__") {
    activePoolSource = allWords;
  } else {
    activePoolSource = categorizedData[selectedKey] || allWords;
  }

  round = 1;
  totalEl.textContent = activePoolSource.length;
  startNewRound();
  loadQuestion();
}

function getWrongOptions(currentItem) {
  // Önce aynı anlamda olmayanları filtrele
  let candidates = allWords.filter((w) => w.turkce !== currentItem.turkce);

  // Eğer seçili kategoride yeterli farklı anlam yoksa tüm havuzdan tamamla
  if (candidates.length < 3) {
    candidates = allWords.filter((w) => w.almanca !== currentItem.almanca);
  }

  const picked = [];
  const usedTranslations = new Set([currentItem.turkce]);

  for (const cand of shuffle(candidates)) {
    if (!usedTranslations.has(cand.turkce)) {
      picked.push(cand);
      usedTranslations.add(cand.turkce);
    }
    if (picked.length === 3) break;
  }

  return picked;
}

function loadQuestion() {
  if (!activePoolSource.length) return;

  if (currentIndex >= pool.length) {
    round++;
    startNewRound();
  }

  const item = pool[currentIndex];
  progressBadge.textContent = `${currentIndex + 1} / ${pool.length}`;
  typeBadge.textContent = item.kelime_turu || "kelime";

  wordText.textContent = item.almanca;
  const metaParts = [item.alt_grup, item.bolum].filter(Boolean);
  wordMeta.textContent = metaParts.join(" • ");

  // Örnek cümleyi cevap verildikten sonra göstermek üzere hazırla
  if (item.ornek_cumle && item.ornek_cumle.trim() !== "") {
    exampleText.textContent = `„${item.ornek_cumle.trim()}“`;
  } else {
    exampleText.textContent = "";
  }
  exampleText.style.display = "none";

  const wrongOptions = getWrongOptions(item);
  const allOptions = shuffle([item, ...wrongOptions]);

  optionsContainer.innerHTML = "";
  nextBtn.style.display = "none";

  allOptions.forEach((opt) => {
    const btn = document.createElement("button");
    btn.className = "opt";
    btn.textContent = opt.turkce;
    btn.onclick = () => checkAnswer(btn, opt.turkce === item.turkce, item.turkce);
    optionsContainer.appendChild(btn);
  });
}

function checkAnswer(selectedBtn, isCorrect, correctTr) {
  const buttons = optionsContainer.querySelectorAll("button.opt");
  buttons.forEach((btn) => {
    btn.disabled = true;
    if (btn.textContent === correctTr) {
      btn.classList.add("correct");
    }
  });

  if (isCorrect) {
    correctCount++;
    correctEl.textContent = correctCount;
  } else {
    selectedBtn.classList.add("wrong");
    wrongCount++;
    wrongEl.textContent = wrongCount;
  }

  if (exampleText.textContent) {
    exampleText.style.display = "block";
  }

  nextBtn.style.display = "block";
}

nextBtn.onclick = () => {
  currentIndex++;
  loadQuestion();
};

categorySelect.onchange = (e) => {
  setActiveCategory(e.target.value);
};

async function init() {
  try {
    const res = await fetch(DATA_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const data = await res.json();
    categorizedData = data.kategoriler || {};
    allWords = Object.values(categorizedData).flat();

    if (!allWords.length) {
      throw new Error("Kelime listesi boş.");
    }

    populateCategories();
    setActiveCategory("__ALL__");
  } catch (err) {
    wordText.textContent = "Veri dosyası yüklenemedi";
    wordMeta.textContent = "data/goethe_a2_kelime_listesi.json yolunu ve sunucuyu kontrol et.";
    console.error(err);
  }
}

init();