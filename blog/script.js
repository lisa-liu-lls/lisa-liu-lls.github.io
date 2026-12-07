const orbits = [
  { color: "blog1", orbit: [0.413, 0.205], phase: 3.18, period: 26, size: 21 },
  { color: "blog2", orbit: [0.32, 0.25], phase: 4.16, period: 33, size: 17 },
  { color: "blog3", orbit: [0.405, 0.22], phase: 0.17, period: 31, size: 24 },
  { color: "blog4", orbit: [0.347, 0.26], phase: 1.16, period: 37, size: 19 }
];

const scene = document.querySelector("#scene");
const behind = document.querySelector("#back-moons");
const inFront = document.querySelector("#front-moons");
const dialog = document.querySelector("#entry-dialog");
const motion = document.querySelector("#motion");
const preference = matchMedia("(prefers-reduced-motion: reduce)");
let paused = preference.matches;
let elapsed = 0;
let previousTime;
let frameId;
let opener;

const journal = document.querySelector(".topics");
const entryPost = document.querySelector("#entry-post");

async function openPost(template, indexButton) {
  opener = indexButton;
  const post = template.content.cloneNode(true);
  post.querySelector("h2").id = "entry-title";
  const body = post.querySelector(".post-body[data-src]");
  entryPost.replaceChildren(post);
  dialog.showModal();

  if (!body) return;

  body.textContent = "Loading…";
  try {
    const response = await fetch(body.dataset.src);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    body.textContent = await response.text();
  } catch {
    body.textContent = "Could not load this post.";
  }
}

const moons = Array.from(document.querySelectorAll("template.blog-post"), (template, index) => {
  const title = template.content.querySelector("h2").textContent.trim();
  const orbit = orbits[index % orbits.length];
  const lap = Math.floor(index / orbits.length);

  const item = document.createElement("li");
  const indexButton = document.createElement("button");
  indexButton.type = "button";
  indexButton.dataset.topic = orbit.color;
  indexButton.innerHTML = '<span class="orb" aria-hidden="true"></span><strong></strong><span class="arrow" aria-hidden="true">→</span>';
  indexButton.querySelector("strong").textContent = title;
  indexButton.addEventListener("click", () => openPost(template, indexButton));
  item.append(indexButton);
  journal.append(item);

  const button = document.createElement("button");
  button.type = "button";
  button.className = "moon";
  button.dataset.topic = orbit.color;
  button.setAttribute("aria-label", title);
  button.tabIndex = -1;
  button.innerHTML = '<span class="orb" aria-hidden="true"></span><span class="moon-label" aria-hidden="true"></span>';
  button.lastElementChild.textContent = title;
  button.addEventListener("click", () => openPost(template, indexButton));
  return { orbit, phase: orbit.phase + lap * 2.4, button };
});

const tilt = -0.32;
const cosTilt = Math.cos(tilt);
const sinTilt = Math.sin(tilt);
const imageRatio = 1672 / 941;

function render() {
  const compact = scene.clientWidth < 560;
  for (const { orbit, phase, button } of moons) {
    const angle = phase + elapsed / (orbit.period * 1000) * Math.PI * 2;
    const depth = Math.sin(angle);
    const x = Math.cos(angle) * orbit.orbit[0];
    const y = depth * orbit.orbit[1] / imageRatio;
    const px = 0.5023 + x * cosTilt - y * sinTilt;
    const py = 0.5265 + (x * sinTilt + y * cosTilt) * imageRatio;
    const isBehind = depth < 0;
    const layer = isBehind ? behind : inFront;
    if (button.parentElement !== layer) layer.append(button);
    button.style.left = `${px * 100}%`;
    button.style.top = `${py * 100}%`;
    button.style.setProperty("--size", `${orbit.size * (compact ? .8 : 1) * (.93 + depth * .14)}px`);
    const diskDistance = Math.hypot((px - .5023) / .183, (py - .5265) / .2915);
    button.style.pointerEvents = isBehind && diskDistance < .97 ? "none" : "";
  }
}

function tick(now) {
  if (previousTime !== undefined && !dialog.open && !scene.querySelector(".moon:hover")) {
    elapsed += Math.min(now - previousTime, 64);
  }
  previousTime = now;
  render();
  frameId = requestAnimationFrame(tick);
}

function setPaused(value) {
  paused = value;
  motion.firstChild.textContent = paused ? "▷ " : "❚❚ ";
  motion.lastElementChild.textContent = paused ? "play orbits" : "pause orbits";
  motion.setAttribute("aria-label", motion.lastElementChild.textContent);
  cancelAnimationFrame(frameId);
  previousTime = undefined;
  if (!paused) frameId = requestAnimationFrame(tick);
}

motion.addEventListener("click", () => setPaused(!paused));
preference.addEventListener("change", ({ matches }) => setPaused(matches));
new ResizeObserver(render).observe(scene);
dialog.addEventListener("click", (event) => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
});
dialog.addEventListener("close", () => {
  opener?.focus();
});

render();
setPaused(paused);