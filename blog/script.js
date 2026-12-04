const topics = [
  {
    id: "travel", title: "Travel", subtitle: "A little journey",
    description: "A place for the moments and places I want to remember.",
    orbit: [0.413, 0.205], phase: 3.18, period: 26, size: 21,
    posts: []
  },
  {
    id: "thoughts", title: "Thoughts", subtitle: "An occasional reflection",
    description: "A few thoughts, still finding their orbit.",
    orbit: [0.32, 0.25], phase: 4.16, period: 33, size: 17,
    posts: []
  },
  {
    id: "research", title: "Research", subtitle: "Notes and discoveries",
    description: "Things I learn, questions I keep asking, and discoveries along the way.",
    orbit: [0.405, 0.22], phase: 0.17, period: 31, size: 24,
    posts: []
  },
  {
    id: "beyond", title: "Beyond Academics", subtitle: "Little things",
    description: "The small things that make life feel full.",
    orbit: [0.347, 0.26], phase: 1.16, period: 37, size: 19,
    posts: []
  }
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

function openTopic(topic, button) {
  opener = button;
  document.querySelector("#entry-kicker").textContent = topic.subtitle;
  document.querySelector("#entry-title").textContent = topic.title;
  document.querySelector("#entry-body").textContent = topic.description;

  const posts = document.querySelector("#entry-posts");
  posts.replaceChildren();
  if (topic.posts.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "No posts yet.";
    posts.append(empty);
  }

  for (const post of topic.posts) {
    const heading = document.createElement("h3");
    const article = document.createElement("p");
    heading.textContent = post.title;
    article.textContent = post.body;
    posts.append(heading, article);
  }

  dialog.showModal();
}

const moons = topics.map((topic) => {
  const indexButton = document.querySelector(`.topics [data-topic="${topic.id}"]`);
  indexButton.addEventListener("click", () => openTopic(topic, indexButton));

  const button = document.createElement("button");
  button.type = "button";
  button.className = "moon";
  button.dataset.topic = topic.id;
  button.setAttribute("aria-label", topic.title);
  button.tabIndex = -1;
  button.innerHTML = '<span class="orb" aria-hidden="true"></span><span class="moon-label" aria-hidden="true"></span>';
  button.lastElementChild.textContent = topic.title;
  button.addEventListener("click", () => openTopic(topic, button));
  return { topic, button, indexButton };
});

const tilt = -0.32;
const cosTilt = Math.cos(tilt);
const sinTilt = Math.sin(tilt);
const imageRatio = 1672 / 941;

function render() {
  const compact = scene.clientWidth < 560;
  for (const { topic, button } of moons) {
    const angle = topic.phase + elapsed / (topic.period * 1000) * Math.PI * 2;
    const depth = Math.sin(angle);
    const x = Math.cos(angle) * topic.orbit[0];
    const y = depth * topic.orbit[1] / imageRatio;
    const px = 0.5023 + x * cosTilt - y * sinTilt;
    const py = 0.5265 + (x * sinTilt + y * cosTilt) * imageRatio;
    const isBehind = depth < 0;
    const layer = isBehind ? behind : inFront;
    if (button.parentElement !== layer) layer.append(button);
    button.style.left = `${px * 100}%`;
    button.style.top = `${py * 100}%`;
    button.style.setProperty("--size", `${topic.size * (compact ? .8 : 1) * (.93 + depth * .14)}px`);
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
  motion.lastElementChild.textContent = paused ? "Play orbits" : "Pause orbits";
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
  const moon = moons.find(({ button }) => button === opener);
  (moon?.indexButton ?? opener)?.focus();
});

render();
setPaused(paused);
