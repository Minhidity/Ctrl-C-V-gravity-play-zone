const { Engine, Render, Runner, World, Bodies, Mouse, MouseConstraint, Events } = Matter;

const engine = Engine.create();
const world = engine.world;

const render = Render.create({
  element: document.body,
  engine: engine,
  options: {
    width: window.innerWidth,
    height: window.innerHeight,
    wireframes: false,
    background: "black"
  }
});

Render.run(render);
Runner.run(Runner.create(), engine);

// Walls
const walls = [
  Bodies.rectangle(window.innerWidth / 2, window.innerHeight + 25, window.innerWidth, 50, { isStatic: true }),
  Bodies.rectangle(window.innerWidth / 2, -25, window.innerWidth, 50, { isStatic: true }),
  Bodies.rectangle(-25, window.innerHeight / 2, 50, window.innerHeight, { isStatic: true }),
  Bodies.rectangle(window.innerWidth + 25, window.innerHeight / 2, 50, window.innerHeight, { isStatic: true }),
];
World.add(world, walls);

// Mouse drag
const mouse = Mouse.create(render.canvas);
const mouseConstraint = MouseConstraint.create(engine, {
  mouse,
  constraint: { stiffness: 0.2, render: { visible: false } }
});
World.add(world, mouseConstraint);

// Trash Can
const trashCan = document.getElementById("trashCan");
const trashText = document.getElementById("trashText");

// Get trash can bounds relative to canvas
function getTrashCanvasBounds() {
  const rect = trashCan.getBoundingClientRect();
  const canvasRect = render.canvas.getBoundingClientRect();
  return {
    left: rect.left - canvasRect.left,
    top: rect.top - canvasRect.top,
    right: rect.right - canvasRect.left,
    bottom: rect.bottom - canvasRect.top
  };
}

// Drag & drop images
window.addEventListener("dragover", e => e.preventDefault());
window.addEventListener("drop", e => {
  e.preventDefault();
  for (let file of e.dataTransfer.files) {
    if (file.type.startsWith("image/")) {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      img.onload = () => spawnImage(img, e.clientX, e.clientY, true);
    }
  }
});

// --- Gray paste box logic ---
const pasteBox = document.getElementById("pasteBox");
let pasteMode = false;

pasteBox.addEventListener("click", () => {
  pasteBox.textContent = "Now paste your image (Ctrl+V)...";
  pasteMode = true;
  pasteBox.focus();
});

window.addEventListener("paste", e => {
  if (!pasteMode) return;

  let foundImage = false;

  for (let item of e.clipboardData.items) {
    if (item.type.startsWith("image/")) {
      foundImage = true;
      const blob = item.getAsFile();
      const img = new Image();
      img.src = URL.createObjectURL(blob);

      pasteBox.textContent = "Image received! Spawning...";
      pasteMode = false;

      img.onload = () => {
        spawnImage(img, window.innerWidth / 2, 100, true);
        pasteBox.textContent = "Click + Paste Image";
      };
    }
  }

  if (!foundImage) {
    pasteBox.textContent = "Not an image! Try again.";
    pasteMode = false;
    setTimeout(() => (pasteBox.textContent = "Click + Paste Image"), 2000);
  }
});

// --- Spawn function ---
function spawnImage(img, x, y, glow = false) {
  let scale = 1;
  const maxSize = 150;
  if (img.width > maxSize || img.height > maxSize) {
    scale = Math.min(maxSize / img.width, maxSize / img.height);
  }

  const width = img.width * scale;
  const height = img.height * scale;

  const body = Bodies.rectangle(x, y, width, height, {
    render: {
      sprite: { texture: img.src, xScale: scale, yScale: scale },
      fillStyle: "transparent"
    },
    restitution: 0.3,
    friction: 0.5,
    density: 0.005
  });

  World.add(world, body);

  if (glow) addGlow(body);
}

// --- Glow effect ---
function addGlow(body) {
  body.render.strokeStyle = "rgba(255,255,255,0.9)";
  body.render.lineWidth = 8;
  body.render.fillStyle = "transparent";

  setTimeout(() => {
    body.render.strokeStyle = null;
    body.render.lineWidth = 0;
  }, 2500);
}

// --- Trash deletion using canvas-relative bounding boxes ---
Events.on(mouseConstraint, "enddrag", event => {
  const body = event.body;
  if (!body) return;

  const trashBounds = getTrashCanvasBounds();

  // Check if any vertex overlaps the trash can
  const overlaps = body.vertices.some(v =>
    v.x >= trashBounds.left && v.x <= trashBounds.right &&
    v.y >= trashBounds.top && v.y <= trashBounds.bottom
  );

  if (overlaps) {
    trashText.style.display = "block";
    setTimeout(() => { trashText.style.display = "none"; }, 1000);

    World.remove(world, body);
  }
});

// --- Trash highlight while dragging ---
Events.on(mouseConstraint, "mousemove", event => {
  const body = mouseConstraint.body;
  if (!body) {
    trashCan.classList.remove("hover");
    return;
  }

  const trashBounds = getTrashCanvasBounds();

  const overlaps = body.vertices.some(v =>
    v.x >= trashBounds.left && v.x <= trashBounds.right &&
    v.y >= trashBounds.top && v.y <= trashBounds.bottom
  );

  if (overlaps) {
    trashCan.classList.add("hover");
  } else {
    trashCan.classList.remove("hover");
  }
});
