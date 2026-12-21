const portfolio = document.querySelector("#portfolio");
const observerOptions = { threshold: 0.35 };
const youtubeIdPattern = /^[\w-]{11}$/;
let visibilityObserver;

function isYouTubeSource(source) {
  try {
    const url = new URL(source, window.location.href);
    const hostname = url.hostname.toLowerCase().replace(/^www\./, "");

    if (hostname === "youtu.be") {
      return url.pathname.slice(1).split("/")[0];
    }

    if (hostname === "youtube.com" || hostname === "m.youtube.com" || hostname === "youtube-nocookie.com") {
      if (url.pathname === "/watch") return url.searchParams.get("v");
      const match = url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/);
      return match?.[1] ?? null;
    }
  } catch {
    return null;
  }

  return null;
}

function getYouTubeEmbedUrl(videoId) {
  const params = new URLSearchParams({
    autoplay: "1",
    controls: "0",
    disablekb: "1",
    enablejsapi: "1",
    loop: "1",
    modestbranding: "1",
    playsinline: "1",
    playlist: videoId,
    rel: "0",
    mute: "1",
  });
  if (location.origin !== "null") params.set("origin", location.origin);
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?${params}`;
}

function sendYouTubeCommand(frame, command) {
  frame.contentWindow?.postMessage(JSON.stringify({
    event: "command",
    func: command,
    args: [],
  }), "https://www.youtube-nocookie.com");
}

function createSection(project, index) {
  const section = document.createElement("section");
  section.className = "portfolio-section";
  section.dataset.index = String(index);

  const label = [project.title, project.description].filter(Boolean).join(". ");
  section.setAttribute("aria-label", label || (project.type === "image" ? "Opening portfolio image" : `Portfolio film ${index}`));

  if (project.type === "image") {
    const image = document.createElement("img");
    image.className = "portfolio-media";
    image.src = project.src;
    image.alt = label || "DEVV RAVAL portfolio opening image";
    image.loading = "eager";
    image.decoding = "async";
    section.append(image);
    return section;
  }

  const videoId = isYouTubeSource(project.src);
  if (videoId && youtubeIdPattern.test(videoId)) {
    const frame = document.createElement("iframe");
    frame.title = label || `Portfolio film ${index}`;
    frame.src = getYouTubeEmbedUrl(videoId);
    frame.loading = "lazy";
    frame.allow = "autoplay; encrypted-media; picture-in-picture";
    frame.allowFullscreen = true;
    frame.dataset.youtube = "true";
    frame.addEventListener("load", () => {
      frame.dataset.ready = "true";
      if (section.dataset.visible !== "true") sendYouTubeCommand(frame, "pauseVideo");
    });
    section.classList.add("youtube-section");
    section.append(frame);
    return section;
  }

  if (/\.mp4(?:$|[?#])/i.test(project.src)) {
    const video = document.createElement("video");
    video.className = "portfolio-media";
    video.src = project.src;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = index === 1 ? "auto" : "metadata";
    video.setAttribute("aria-label", label || `Portfolio film ${index}`);
    section.append(video);
    return section;
  }

  return null;
}

function playMedia(section) {
  section.dataset.visible = "true";
  const video = section.querySelector("video");
  if (video) {
    const playback = video.play();
    playback?.catch(() => {
      video.setAttribute("data-playback-blocked", "true");
    });
    return;
  }

  const frame = section.querySelector("iframe[data-youtube]");
  if (frame?.dataset.ready === "true") sendYouTubeCommand(frame, "playVideo");
}

function pauseMedia(section) {
  section.dataset.visible = "false";
  const video = section.querySelector("video");
  if (video) video.pause();

  const frame = section.querySelector("iframe[data-youtube]");
  if (frame?.dataset.ready === "true") sendYouTubeCommand(frame, "pauseVideo");
}

function showEmptyState() {
  const state = document.createElement("section");
  state.className = "empty-state";
  state.innerHTML = `
    <div class="empty-state__brand">
      <p class="empty-state__eyebrow">Filmmaker · Cinematographer · Video Editor</p>
      <h1 class="empty-state__name">DEVV</h1>
      <p class="empty-state__tagline">Turn ordinary footage into extraordinary cinematic stories.</p>
    </div>
    <p class="empty-state__footer"><span>DEVV RAVAL</span><span>Portfolio coming soon</span></p>
  `;
  portfolio.replaceChildren(state);
}

function showError() {
  const state = document.createElement("section");
  state.className = "error-state";
  state.innerHTML = `
    <p class="error-state__eyebrow">DEVV RAVAL</p>
    <p class="error-state__message">The portfolio could not be loaded. Please check that portfolio.json is available and valid.</p>
  `;
  portfolio.replaceChildren(state);
}

function getProjects(data) {
  if (!Array.isArray(data)) throw new TypeError("Portfolio manifest must be an array.");
  const projects = data.filter((item) =>
    item &&
    typeof item === "object" &&
    typeof item.src === "string" &&
    item.src.trim() &&
    ["image", "video"].includes(item.type)
  ).map((item) => ({
    type: item.type,
    src: item.src.trim(),
    title: typeof item.title === "string" ? item.title.trim() : "",
    description: typeof item.description === "string" ? item.description.trim() : "",
  }));
  const openingImageIndex = projects.findIndex((project) => project.type === "image");
  if (openingImageIndex < 0) return [];

  return [
    projects[openingImageIndex],
    ...projects.slice(openingImageIndex + 1).filter((project) => project.type === "video"),
  ];
}

async function loadPortfolio() {
  try {
    const response = await fetch("portfolio.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(`Portfolio manifest request failed: ${response.status}`);
    const projects = getProjects(await response.json());

    if (!projects.length) {
      showEmptyState();
      return;
    }

    const sections = projects.map((project, index) => createSection(project, index)).filter(Boolean);
    if (!sections.length || sections[0].querySelector("video, iframe")) {
      showEmptyState();
      return;
    }

    portfolio.replaceChildren(...sections);
    visibilityObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) playMedia(entry.target);
        else pauseMedia(entry.target);
      }
    }, observerOptions);

    for (const section of sections) {
      if (section.querySelector("video, iframe")) visibilityObserver.observe(section);
    }
  } catch (error) {
    console.error(error);
    showError();
  }
}

loadPortfolio();
