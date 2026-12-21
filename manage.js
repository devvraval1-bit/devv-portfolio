const form = document.querySelector("#project-form");
const projectList = document.querySelector("#project-list");
const projectCount = document.querySelector("#project-count");
const emptyHint = document.querySelector("#empty-hint");
const statusMessage = document.querySelector("#status-message");
const importFile = document.querySelector("#import-file");
const projects = [];
let statusTimeout;

function announce(message) {
  statusMessage.textContent = message;
  window.clearTimeout(statusTimeout);
  statusTimeout = window.setTimeout(() => {
    statusMessage.textContent = "";
  }, 4500);
}

function cleanProject(project) {
  if (!project || !["image", "video"].includes(project.type) || typeof project.src !== "string" || !project.src.trim()) {
    return null;
  }

  return {
    type: project.type,
    src: project.src.trim(),
    title: typeof project.title === "string" ? project.title.trim() : "",
    description: typeof project.description === "string" ? project.description.trim() : "",
  };
}

function createButton(label, text, action, disabled = false) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = text;
  button.setAttribute("aria-label", label);
  button.disabled = disabled;
  button.addEventListener("click", action);
  return button;
}

function renderProjects() {
  projectList.replaceChildren();
  projectCount.textContent = `${projects.length} ${projects.length === 1 ? "project" : "projects"}`;
  emptyHint.hidden = projects.length > 0;

  projects.forEach((project, index) => {
    const card = document.createElement("li");
    card.className = "project-card";

    const info = document.createElement("div");
    info.className = "project-card__info";

    const type = document.createElement("span");
    type.className = "project-card__type";
    type.textContent = index === 0 && project.type === "image" ? "Opening image" : "Video";

    const title = document.createElement("span");
    title.className = "project-card__title";
    title.textContent = project.title || project.src;

    const source = document.createElement("span");
    source.className = "project-card__src";
    source.textContent = project.src;

    info.append(type, title, source);

    const actions = document.createElement("div");
    actions.className = "project-card__actions";
    actions.append(
      createButton(`Move ${project.title || `project ${index + 1}`} up`, "↑", () => moveProject(index, -1), index === 0 || (index === 1 && projects[0]?.type === "image")),
      createButton(`Move ${project.title || `project ${index + 1}`} down`, "↓", () => moveProject(index, 1), index === projects.length - 1),
      createButton(`Remove ${project.title || `project ${index + 1}`}`, "Remove", () => {
        projects.splice(index, 1);
        renderProjects();
      }),
    );

    card.append(info, actions);
    projectList.append(card);
  });
}

function moveProject(index, offset) {
  const nextIndex = index + offset;
  if (projects[index]?.type === "image" || nextIndex < 0 || nextIndex >= projects.length) return;
  if (nextIndex === 0 && projects[0]?.type === "image") return;

  [projects[index], projects[nextIndex]] = [projects[nextIndex], projects[index]];
  renderProjects();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(form);
  const project = cleanProject({
    type: formData.get("type"),
    src: formData.get("src"),
    title: formData.get("title"),
    description: formData.get("description"),
  });

  if (!project) {
    announce("Add a valid image or video file path or URL.");
    return;
  }

  if (project.type === "image" && projects.some((item) => item.type === "image")) {
    announce("The portfolio uses one opening image. Remove the existing image before adding another.");
    return;
  }

  if (project.type === "image") projects.unshift(project);
  else projects.push(project);
  form.reset();
  renderProjects();
  announce(project.type === "image" ? "Opening image added to the top of the list." : "Video added.");
});

document.querySelector("#download-button").addEventListener("click", () => {
  if (projects.length && projects[0].type !== "image") {
    announce("Add an opening image first so the portfolio starts with your image.");
    return;
  }

  const blob = new Blob([`${JSON.stringify(projects, null, 2)}\n`], { type: "application/json" });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = "portfolio.json";
  link.click();
  URL.revokeObjectURL(objectUrl);
  announce("Portfolio file downloaded. Upload it to the repository to publish your changes.");
});

importFile.addEventListener("change", async () => {
  const file = importFile.files?.[0];
  if (!file) return;

  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data)) throw new TypeError("The portfolio file must contain a project list.");
    const imported = data.map(cleanProject).filter(Boolean);
    const imageIndex = imported.findIndex((project) => project.type === "image");
    projects.splice(0, projects.length);
    if (imageIndex >= 0) {
      projects.push(imported[imageIndex], ...imported.slice(imageIndex + 1).filter((project) => project.type === "video"));
    } else {
      projects.push(...imported.filter((project) => project.type === "video"));
    }
    renderProjects();
    announce("Portfolio file imported. Review the order, then download your updated file.");
  } catch (error) {
    console.error(error);
    announce("Could not read that file. Please choose a valid portfolio.json.");
  } finally {
    importFile.value = "";
  }
});

async function loadPublishedManifest() {
  try {
    const response = await fetch("portfolio.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(`Portfolio manifest request failed: ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data)) throw new TypeError("The portfolio manifest must be an array.");
    const imported = data.map(cleanProject).filter(Boolean);
    const imageIndex = imported.findIndex((project) => project.type === "image");
    if (imageIndex >= 0) {
      projects.push(imported[imageIndex], ...imported.slice(imageIndex + 1).filter((project) => project.type === "video"));
    } else {
      projects.push(...imported.filter((project) => project.type === "video"));
    }
    renderProjects();
  } catch (error) {
    console.error(error);
    announce("Could not load portfolio.json. You can import the file manually.");
  }
}

renderProjects();
loadPublishedManifest();
