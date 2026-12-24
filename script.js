(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const storageKey = "enchanted-christmas-wishes";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const messages = {
    welcome: "Hello, I'm Evergreen! I may be a little tree, but I have a very big Christmas wish. Will you help me make it come true?",
    toy: "Welcome to my favourite little shop! Every present holds a tiny bit of Christmas magic.",
    bakery: "Welcome to my favourite place! The smell of gingerbread and Christmas cookies makes my heart happy!",
    music: "Can you hear that beautiful melody? Music makes Christmas even more magical. Come, let's create some music!",
    garden: "Brrr! It's cold outside, but a little Christmas fun can warm any heart!",
    tree: "You found me! Hang a little wish on my branches and help me shine through Christmas night."
  };
  const places = {
    toy: {
      eyebrow: "A LITTLE WONDER, WRAPPED IN PAPER",
      title: "The Toy Shop",
      description: "A tiny workshop where wooden trains find their tracks, music boxes hum, and every ribbon hides a surprise.",
      treeVoice: messages.toy,
      icon: "✧",
      className: "scene-toy",
      content: `<div class="toy-shelf" aria-label="Wrapped Christmas gifts">
        <button class="toy-gift" type="button" aria-label="Open the red present" data-gift="a little wooden train"></button>
        <button class="toy-gift" type="button" aria-label="Open the golden present" data-gift="a music box that plays a winter lullaby"></button>
        <button class="toy-gift" type="button" aria-label="Open the green present" data-gift="a tiny handmade star"></button>
      </div><p class="interaction-note" id="interaction-note" aria-live="polite">Choose a little present to unwrap.</p>`
    },
    bakery: {
      eyebrow: "FRESH FROM THE LITTLE OVEN",
      title: "Christmas Bakery",
      description: "Cinnamon curls through the lamplight. Iced gingerbread stars cool on the windowsill, just waiting to be shared.",
      treeVoice: messages.bakery,
      icon: "✿",
      className: "scene-bakery",
      content: `<div class="cookie-tray" aria-label="Freshly baked Christmas treats">
        <button class="cookie" type="button" data-cookie="gingerbread star" aria-label="Choose a gingerbread star">✦</button>
        <button class="cookie" type="button" data-cookie="little cinnamon cookie" aria-label="Choose a cinnamon cookie">✧</button>
        <button class="cookie" type="button" data-cookie="sugar-dusted snowflake" aria-label="Choose a snowflake cookie">❄</button>
      </div><p class="interaction-note" id="interaction-note" aria-live="polite">Pick a treat fresh from the oven.</p>`
    },
    music: {
      eyebrow: "WHERE THE EVENING LEARNS TO SING",
      title: "The Music House",
      description: "A piano waits beneath a canopy of tiny lights. Tap a key and listen to the room answer back.",
      treeVoice: messages.music,
      icon: "♫",
      className: "scene-music",
      content: `<div class="piano-wrap"><p class="piano-brand">THE LITTLE WINTER PIANO</p><div class="piano" role="group" aria-label="Play notes on the Christmas piano"></div></div>
        <p class="interaction-note" id="interaction-note" aria-live="polite">Tap the keys to make a little melody.</p>
        <button class="scene-action music-action" type="button" id="music-scene-toggle"><span>♫</span> <span>START THE QUIET CAROL</span></button>`
    },
    garden: {
      eyebrow: "A SMALL ADVENTURE IN THE SNOW",
      title: "Snowman's Garden",
      description: "Three snowmen keep watch over a garden of blue lanterns, frosted holly, and the softest winter snow.",
      treeVoice: messages.garden,
      icon: "❄",
      className: "scene-garden",
      content: `<div class="cookie-tray garden-playthings" aria-label="Playful winter things">
        <button class="cookie" type="button" data-game="snowball" aria-label="Toss a snowball">✧</button>
        <button class="cookie" type="button" data-game="snowman" aria-label="Build a tiny snowman">❄</button>
        <button class="cookie" type="button" data-game="lantern" aria-label="Light a garden lantern">✦</button>
      </div><p class="interaction-note" id="interaction-note" aria-live="polite">Choose a little winter adventure.</p>
        <button class="scene-action garden-action" type="button" data-game="snowfall"><span>❄</span> LET IT SNOW A LITTLE MORE</button>`
    }
  };
  const keys = [
    { note: "C4", frequency: 261.63 }, { note: "D4", frequency: 293.66 },
    { note: "E4", frequency: 329.63 }, { note: "F4", frequency: 349.23 },
    { note: "G4", frequency: 392 }, { note: "A4", frequency: 440 },
    { note: "B4", frequency: 493.88 }, { note: "C5", frequency: 523.25 }
  ];
  let toastTimer;
  let activeMessage = messages.welcome;
  let lastFocusedElement = null;
  let savedWishes = [];
  let snowEnabled = true;
  let audioContext = null;
  let masterGain = null;
  let ambienceGain = null;
  let musicEnabled = false;
  let musicTimer = null;
  let musicStep = 0;
  let audioVolume = Number($("#sound-volume").value);
  let snowFrame = 0;
  let snowflakes = [];
  let canvasWidth = 0;
  let canvasHeight = 0;
  let parallaxFrame = 0;

  function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 3200);
  }

  function setTreeMessage(message) {
    activeMessage = message;
    $("#tree-bubble").textContent = message;
    $("#tree-companion").setAttribute("aria-label", `Evergreen says: ${message} Click Evergreen to hear his story.`);
  }

  function openTreeNote() {
    lastFocusedElement = document.activeElement;
    $("#letter-message").textContent = activeMessage;
    $("#letter-overlay").hidden = false;
    $(".letter-close").focus();
  }

  function closeTreeNote() {
    $("#letter-overlay").hidden = true;
    restoreFocus();
  }

  function openSantaNote() {
    lastFocusedElement = document.activeElement;
    $("#santa-note-overlay").hidden = false;
    $(".santa-note .letter-close").focus();
  }

  function closeSantaNote() {
    $("#santa-note-overlay").hidden = true;
    restoreFocus();
  }

  function restoreFocus() {
    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") lastFocusedElement.focus();
  }

  function openWorld() {
    $("#opening").classList.add("opening-leaving");
    window.setTimeout(() => {
      $("#opening").hidden = true;
      $("#world").hidden = false;
      setTreeMessage(messages.welcome);
      $(".place-pin").focus({ preventScroll: true });
    }, reducedMotion ? 20 : 720);
  }

  function bindParallax(stage, layers) {
    if (reducedMotion) return;
    stage.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      const bounds = stage.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      layers.forEach(([selector, depth]) => {
        const layer = $(selector, stage);
        layer.style.setProperty("--motion-x", `${-x * depth}px`);
        layer.style.setProperty("--motion-y", `${-y * depth}px`);
      });
    });
    stage.addEventListener("pointerleave", () => {
      layers.forEach(([selector]) => {
        const layer = $(selector, stage);
        layer.style.setProperty("--motion-x", "0px");
        layer.style.setProperty("--motion-y", "0px");
      });
    });
  }

  function updateScrollParallax() {
    parallaxFrame = 0;
    if ($("#world").hidden || reducedMotion) return;
    const art = $(".village-art");
    const bounds = art.getBoundingClientRect();
    const progress = (window.innerHeight - bounds.top) / (window.innerHeight + bounds.height);
    art.style.setProperty("--scroll-shift", `${(progress - 0.5) * 18}px`);
  }

  function queueScrollParallax() {
    if (!parallaxFrame && !reducedMotion) {
      parallaxFrame = window.requestAnimationFrame(updateScrollParallax);
    }
  }

  function buildPiano() {
    const piano = $(".piano");
    keys.forEach((key, index) => {
      const wrapper = document.createElement("span");
      wrapper.className = "piano-key-wrap";
      const button = document.createElement("button");
      button.type = "button";
      button.className = "piano-key";
      button.dataset.frequency = String(key.frequency);
      button.textContent = key.note;
      button.setAttribute("aria-label", `Play ${key.note}`);
      wrapper.append(button);
      if ([0, 1, 3, 4, 5].includes(index)) {
        const black = document.createElement("span");
        black.className = "piano-key black";
        black.setAttribute("aria-hidden", "true");
        wrapper.append(black);
      }
      piano.append(wrapper);
    });
  }

  function openStory(placeName) {
    const place = places[placeName];
    if (!place) return;
    lastFocusedElement = document.activeElement;
    setTreeMessage(place.treeVoice);
    $("#story-eyebrow").textContent = place.eyebrow;
    $("#story-title").textContent = place.title;
    $("#story-description").textContent = place.description;
    $("#story-tree-voice").textContent = place.treeVoice;
    $("#story-art").className = `story-art ${place.className}`;
    $("#story-art").innerHTML = `<div class="scene-illustration"><div class="scene-sparkles"><span>✦</span><span>✧</span><span>✦</span><span>·</span></div><div class="scene-icon">${place.icon}</div><span class="scene-window"></span></div>`;
    $("#story-interaction").innerHTML = place.content;
    $("#story-overlay").hidden = false;
    if (placeName === "music") {
      buildPiano();
    }
    $(".story-panel .close-button").focus();
  }

  function closeStory() {
    $("#story-overlay").hidden = true;
    restoreFocus();
  }

  function ensureAudio() {
    if (audioContext) return;
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) throw new Error("This browser does not support the Web Audio API.");
    audioContext = new AudioContextConstructor();
    masterGain = audioContext.createGain();
    masterGain.gain.value = audioVolume;
    masterGain.connect(audioContext.destination);
    ambienceGain = audioContext.createGain();
    ambienceGain.gain.value = 0;
    ambienceGain.connect(masterGain);
  }

  function playTone(frequency, duration = 1.3, background = false) {
    if (!audioContext || !masterGain) return;
    const oscillator = audioContext.createOscillator();
    const envelope = audioContext.createGain();
    const now = audioContext.currentTime;
    oscillator.type = background ? "sine" : "triangle";
    oscillator.frequency.setValueAtTime(frequency, now);
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(background ? 0.065 : 0.18, now + 0.035);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(envelope);
    envelope.connect(background ? ambienceGain : masterGain);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.04);
    oscillator.addEventListener("ended", () => {
      oscillator.disconnect();
      envelope.disconnect();
    }, { once: true });
  }

  function playCarillonNote(frequency, startAt, duration, volume) {
    const bell = audioContext.createOscillator();
    const shimmer = audioContext.createOscillator();
    const bellGain = audioContext.createGain();
    const shimmerGain = audioContext.createGain();
    bell.type = "sine";
    shimmer.type = "sine";
    bell.frequency.setValueAtTime(frequency, startAt);
    shimmer.frequency.setValueAtTime(frequency * 2.01, startAt);
    bellGain.gain.setValueAtTime(0.0001, startAt);
    bellGain.gain.exponentialRampToValueAtTime(volume, startAt + 0.025);
    bellGain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    shimmerGain.gain.setValueAtTime(0.0001, startAt);
    shimmerGain.gain.exponentialRampToValueAtTime(volume * 0.24, startAt + 0.02);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration * 0.58);
    bell.connect(bellGain);
    shimmer.connect(shimmerGain);
    bellGain.connect(ambienceGain);
    shimmerGain.connect(ambienceGain);
    bell.start(startAt);
    shimmer.start(startAt);
    bell.stop(startAt + duration + 0.04);
    shimmer.stop(startAt + duration + 0.04);
    bell.addEventListener("ended", () => {
      bell.disconnect();
      shimmer.disconnect();
      bellGain.disconnect();
      shimmerGain.disconnect();
    }, { once: true });
  }

  function updateMusicControls() {
    const label = musicEnabled ? "PAUSE MUSIC" : "PLAY MUSIC";
    const treeLabel = musicEnabled ? "PAUSE MY CHRISTMAS CAROL" : "PLAY MY CHRISTMAS CAROL";
    document.body.classList.toggle("music-playing", musicEnabled);
    $("#sound-toggle").setAttribute("aria-pressed", String(musicEnabled));
    $("#sound-toggle").setAttribute("aria-label", `${musicEnabled ? "Pause" : "Play"} Evergreen's Christmas carol`);
    $("#sound-label").textContent = label;
    const treeControl = $("#tree-music-toggle");
    treeControl.setAttribute("aria-pressed", String(musicEnabled));
    $("span:last-child", treeControl).textContent = treeLabel;
    const sceneControl = $("#music-scene-toggle");
    if (sceneControl) {
      $("span:last-child", sceneControl).textContent = musicEnabled ? "PAUSE THE QUIET CAROL" : "START THE QUIET CAROL";
    }
  }

  async function setMusic(enabled) {
    try {
      ensureAudio();
      await audioContext.resume();
      musicEnabled = enabled;
      updateMusicControls();
      if (enabled) {
        ambienceGain.gain.cancelScheduledValues(audioContext.currentTime);
        ambienceGain.gain.setTargetAtTime(0.28, audioContext.currentTime, 0.3);
        if (musicTimer === null) {
          musicStep = 0;
          const carol = [
            [523.25, 392], [587.33], [659.25, 440], [587.33],
            [523.25, 392], [440], [392, 329.63], [440]
          ];
          const playNextPhrase = () => {
            if (!musicEnabled) return;
            const notes = carol[musicStep % carol.length];
            const startAt = audioContext.currentTime + 0.035;
            notes.forEach((frequency, index) => {
              playCarillonNote(frequency, startAt, index === 0 ? 1.1 : 1.35, index === 0 ? 0.13 : 0.055);
            });
            musicStep++;
          };
          playNextPhrase();
          musicTimer = window.setInterval(() => {
            playNextPhrase();
          }, 760);
        }
      } else {
        ambienceGain.gain.cancelScheduledValues(audioContext.currentTime);
        ambienceGain.gain.setTargetAtTime(0, audioContext.currentTime, 0.18);
        window.clearInterval(musicTimer);
        musicTimer = null;
      }
    } catch (error) {
      musicEnabled = false;
      updateMusicControls();
      console.error("Could not start Christmas audio:", error);
      showToast("Audio could not start in this browser. You can still explore the village.");
    }
  }

  async function playPianoNote(button) {
    try {
      ensureAudio();
      await audioContext.resume();
      playTone(Number(button.dataset.frequency), 1.25, false);
      button.classList.add("playing");
      window.setTimeout(() => button.classList.remove("playing"), 180);
      $("#story-art").classList.add("notes-lit");
      setTreeMessage("Oh, what a lovely little melody! My lights always listen.");
      $(".interaction-note").textContent = `${button.textContent} — a little note for the winter night.`;
      window.setTimeout(() => $("#story-art").classList.remove("notes-lit"), 950);
    } catch (error) {
      console.error("Could not play the piano note:", error);
      showToast("This browser could not play the piano note.");
    }
  }

  function setAudioVolume(value) {
    audioVolume = Number(value);
    if (masterGain && audioContext) {
      masterGain.gain.setTargetAtTime(audioVolume, audioContext.currentTime, 0.06);
    }
  }

  function makeSnowflake() {
    return {
      x: Math.random() * canvasWidth,
      y: Math.random() * canvasHeight,
      radius: 0.7 + Math.random() * 2.2,
      speed: 0.25 + Math.random() * 1.15,
      drift: (Math.random() - 0.5) * 0.45,
      alpha: 0.22 + Math.random() * 0.63
    };
  }

  function resizeSnow() {
    const canvas = $("#snow-canvas");
    const context = canvas.getContext("2d");
    if (!context) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvasWidth = window.innerWidth;
    canvasHeight = window.innerHeight;
    canvas.width = Math.floor(canvasWidth * ratio);
    canvas.height = Math.floor(canvasHeight * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = canvasWidth < 600 ? 42 : 86;
    snowflakes = Array.from({ length: count }, makeSnowflake);
  }

  function animateSnow() {
    snowFrame = 0;
    const canvas = $("#snow-canvas");
    const context = canvas.getContext("2d");
    if (!context) return;
    context.clearRect(0, 0, canvasWidth, canvasHeight);
    if (!snowEnabled || document.hidden) return;
    snowflakes.forEach((flake) => {
      flake.y += flake.speed;
      flake.x += flake.drift + Math.sin(flake.y * 0.009) * 0.18;
      if (flake.y > canvasHeight + 4) {
        flake.y = -4;
        flake.x = Math.random() * canvasWidth;
      }
      if (flake.x < -5) flake.x = canvasWidth + 4;
      if (flake.x > canvasWidth + 5) flake.x = -4;
      context.beginPath();
      context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      context.fillStyle = `rgba(255, 250, 244, ${flake.alpha})`;
      context.fill();
    });
    snowFrame = window.requestAnimationFrame(animateSnow);
  }

  function startSnow() {
    if (!snowFrame && snowEnabled && !document.hidden) {
      snowFrame = window.requestAnimationFrame(animateSnow);
    }
  }

  function toggleSnow() {
    snowEnabled = !snowEnabled;
    const toggle = $("#tree-snow-toggle");
    toggle.setAttribute("aria-pressed", String(snowEnabled));
    $("b", toggle).textContent = snowEnabled ? "ON" : "OFF";
    if (snowEnabled) {
      startSnow();
    } else {
      window.cancelAnimationFrame(snowFrame);
      snowFrame = 0;
      const canvas = $("#snow-canvas");
      canvas.getContext("2d").clearRect(0, 0, canvasWidth, canvasHeight);
    }
    showToast(snowEnabled ? "A little more snow for the village." : "The snow has settled for a moment.");
  }

  function loadWishes() {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new TypeError("Saved wishes are not a list.");
      return parsed.filter((wish) => wish && typeof wish.id === "string" && typeof wish.text === "string" && typeof wish.color === "string" && wish.text.length <= 160);
    } catch (error) {
      console.error("Could not load saved Christmas wishes:", error);
      showToast("Saved wishes could not be read. You can still add a new one.");
      return [];
    }
  }

  function saveWishes() {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(savedWishes));
      return true;
    } catch (error) {
      console.error("Could not save Christmas wishes:", error);
      showToast("This browser could not save the wish. Check its storage settings and try again.");
      return false;
    }
  }

  function makeOrnament(text, color, index, wishId = "") {
    const ornament = document.createElement("button");
    ornament.type = "button";
    ornament.className = `ornament ${color}`;
    ornament.setAttribute("aria-label", `Read wish: ${text}`);
    ornament.dataset.wish = text;
    if (wishId) ornament.dataset.wishId = wishId;
    const positions = [
      [49, 8], [45, 22], [55, 23], [47, 34], [34, 42], [66, 43],
      [38, 53], [59, 57], [34, 65], [66, 68], [48, 77], [55, 20]
    ];
    const position = positions[index % positions.length];
    const cycle = Math.floor(index / positions.length);
    ornament.style.left = `${Math.max(12, Math.min(82, position[0] + (cycle % 3) * 3))}%`;
    ornament.style.top = `${Math.max(6, Math.min(83, position[1] + cycle * 4))}%`;
    ornament.textContent = "✦";
    ornament.addEventListener("click", () => {
      $("#wish-readout").textContent = `“${text}”`;
      $("#wish-input").value = text;
    });
    $("#tree-ornaments").append(ornament);
    return ornament;
  }

  function renderWishes() {
    $("#tree-ornaments").replaceChildren();
    $("#wish-list").replaceChildren();
    const keepsakes = [
      { text: "May kindness find its way home.", color: "gold" },
      { text: "More laughter around the table.", color: "ruby" },
      { text: "A little peace for every heart.", color: "ice" },
      { text: "Keep a little wonder close.", color: "violet" },
      { text: "Warm lights and familiar faces.", color: "gold" },
      { text: "Let the small joys shine.", color: "ruby" }
    ];
    keepsakes.forEach((item, index) => makeOrnament(item.text, item.color, index));
    savedWishes.forEach((wish, index) => {
      makeOrnament(wish.text, wish.color, index + keepsakes.length, wish.id);
      const token = document.createElement("button");
      token.type = "button";
      token.className = "wish-token";
      token.textContent = wish.text.length > 33 ? `${wish.text.slice(0, 31)}…` : wish.text;
      token.setAttribute("aria-label", `Read saved wish: ${wish.text}`);
      token.addEventListener("click", () => {
        $("#wish-readout").textContent = `“${wish.text}”`;
        $("#wish-input").value = wish.text;
      });
      $("#wish-list").append(token);
    });
    $("#wish-count").textContent = `${savedWishes.length} ${savedWishes.length === 1 ? "wish" : "wishes"}`;
    if (!savedWishes.length) {
      const note = document.createElement("p");
      note.className = "empty-wishes";
      note.textContent = "A few quiet wishes are keeping the tree company.";
      $("#wish-list").append(note);
    }
  }

  function addWish(event) {
    event.preventDefault();
    const input = $("#wish-input");
    const text = input.value.trim();
    if (!text) {
      input.focus();
      showToast("Write a little wish before hanging it on the tree.");
      return;
    }
    const wish = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      text,
      color: $("#ornament-color").value
    };
    savedWishes.push(wish);
    if (!saveWishes()) {
      savedWishes.pop();
      return;
    }
    renderWishes();
    $("#wish-readout").textContent = "Your wish is shining on the tree. ✦";
    input.value = "";
    showToast("Your little wish is glowing on the tree.");
  }

  function openTree() {
    lastFocusedElement = document.activeElement;
    setTreeMessage(messages.tree);
    renderWishes();
    $("#tree-overlay").hidden = false;
    $(".tree-panel .close-button").focus();
  }

  function closeTree() {
    $("#tree-overlay").hidden = true;
    restoreFocus();
  }

  function toggleEffect(button) {
    const effect = button.dataset.effect;
    $("#living-tree").dataset.effect = effect;
    $$(".effect-button").forEach((item) => {
      const active = item === button;
      item.classList.toggle("active", active);
      item.setAttribute("aria-pressed", String(active));
    });
  }

  function handleSceneClick(event) {
    const key = event.target.closest(".piano-key");
    if (key) {
      playPianoNote(key);
      return;
    }
    const gift = event.target.closest("[data-gift]");
    if (gift) {
      $(".interaction-note").textContent = `Inside: ${gift.dataset.gift}. A small surprise, just for you.`;
      gift.classList.add("opened");
      setTreeMessage("I tucked a little happiness inside that one. What a lovely surprise!");
      showToast("A little happiness, all wrapped up.");
      return;
    }
    const cookie = event.target.closest("[data-cookie]");
    if (cookie) {
      $(".interaction-note").textContent = `A ${cookie.dataset.cookie}, fresh from the oven. Save one for someone you love.`;
      cookie.classList.add("chosen");
      setTreeMessage("That one's still a little warm. I saved the sweetest bite just for you!");
      showToast("Something sweet for a winter evening.");
      return;
    }
    const game = event.target.closest("[data-game]");
    if (game) {
      const note = $(".interaction-note");
      const action = game.dataset.game;
      if (action === "snowball") {
        note.textContent = "A little snowball sailed past Evergreen's roots. He rustled his branches with laughter!";
        $("#story-art").classList.add("garden-playful");
        setTreeMessage("Ha! A snowball nearly got me! You're a very good winter mischief-maker!");
      } else if (action === "snowman") {
        note.textContent = "A tiny snowman is ready for the garden. He says, “Merry Christmas!”";
        $("#story-art").classList.add("garden-playful");
        setTreeMessage("What a splendid little snowman! I think he'd make a lovely garden guardian.");
      } else if (action === "lantern") {
        note.textContent = "The garden lantern is glowing like a little star.";
        $("#story-art").classList.add("garden-playful");
        setTreeMessage("That little lantern makes the whole garden feel like home.");
      } else {
        note.textContent = "The garden is twinkling under a fresh little snowfall.";
        $("#story-art").classList.add("garden-playful");
        setTreeMessage("Now that's a proper Christmas snowfall. Let's enjoy it while it lasts!");
      }
      showToast("Evergreen loves a little winter mischief.");
      return;
    }
    if (event.target.closest("#music-scene-toggle")) {
      setMusic(!musicEnabled);
    }
  }

  $("#enter-world").addEventListener("click", openWorld);
  $$(".place-pin").forEach((pin) => pin.addEventListener("click", () => openStory(pin.dataset.place)));
  $("#tree-pin").addEventListener("click", openTree);
  $("#wish-shortcut").addEventListener("click", openTree);
  $("#tree-companion").addEventListener("click", openTreeNote);
  $("#santa-companion").addEventListener("click", openSantaNote);
  $$("[data-close-story]").forEach((button) => button.addEventListener("click", closeStory));
  $$("[data-close-tree]").forEach((button) => button.addEventListener("click", closeTree));
  $$("[data-close-letter]").forEach((button) => button.addEventListener("click", closeTreeNote));
  $$("[data-close-santa-note]").forEach((button) => button.addEventListener("click", closeSantaNote));
  $("#story-interaction").addEventListener("click", handleSceneClick);
  $("#sound-toggle").addEventListener("click", () => setMusic(!musicEnabled));
  $("#tree-music-toggle").addEventListener("click", () => setMusic(!musicEnabled));
  $("#sound-volume").addEventListener("input", (event) => setAudioVolume(event.target.value));
  $("#wish-form").addEventListener("submit", addWish);
  $("#tree-snow-toggle").addEventListener("click", toggleSnow);
  $$(".effect-button").forEach((button) => button.addEventListener("click", () => toggleEffect(button)));
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!$("#santa-note-overlay").hidden) closeSantaNote();
    else if (!$("#letter-overlay").hidden) closeTreeNote();
    else if (!$("#tree-overlay").hidden) closeTree();
    else if (!$("#story-overlay").hidden) closeStory();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      window.cancelAnimationFrame(snowFrame);
      snowFrame = 0;
    } else {
      startSnow();
    }
  });
  window.addEventListener("resize", resizeSnow, { passive: true });
  window.addEventListener("scroll", queueScrollParallax, { passive: true });
  window.addEventListener("beforeunload", () => {
    window.clearInterval(musicTimer);
    if (audioContext && audioContext.state !== "closed") audioContext.close();
  });

  savedWishes = loadWishes();
  bindParallax($(".opening-sky"), [[".moon", 12], [".opening-village", 4]]);
  bindParallax($(".village-art"), [[".village-moon", 10], [".village-landscape", 5]]);
  resizeSnow();
  startSnow();
  setTreeMessage(messages.welcome);
})();
