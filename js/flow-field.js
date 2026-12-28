/* Ambient particle flow field: a canvas backdrop of drifting particles
 * with mouse repulsion and fading trails. Vanilla port of the React
 * NeuralBackground component, recoloured to the Editorial Cinema tokens.
 * Mount with mountFlowField(); it returns a destroy function. */

import { onMediaChange } from './dom.js';

const PARTICLE_SIZE = 1.5;
const FLOW_SCALE = 0.005;
const FLOW_FORCE = 0.2;
const MOUSE_RADIUS = 150;
const MOUSE_FORCE = 0.05;
const FRICTION = 0.95;
const MIN_LIFE = 100;
const LIFE_RANGE = 200;

/* Backing store caps at 1.5x CSS pixels: full DPR repaint of a page tall
   canvas costs fill rate on every frame for an ambient effect. */
const MAX_DPR = 1.5;
/* Particle count scales with canvas area so phones do not pay desktop
   cost, with a floor so the field never looks empty. */
const BASE_AREA = 1280 * 800;
const MIN_PARTICLES = 60;

const DEFAULTS = {
  trailOpacity: 0.15,
  particleCount: 240,
  speed: 0.6,
};

/* options.x ?? fallback without the nullish coalescing syntax, which
   older mobile browsers cannot parse. */
function withDefault(value, fallback) {
  return value === undefined ? fallback : value;
}

/**
 * Resolves a CSS custom property to a computed color, with a fallback.
 * @param {string} name - Custom property name, e.g. '--color-primary'.
 * @param {string} fallback - Color used when the token is missing.
 * @returns {string} A CSS color string the canvas accepts.
 */
function tokenColor(name, fallback) {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  return value || fallback;
}

/**
 * Creates one flow field particle.
 * @param {number} width - Container width in CSS pixels.
 * @param {number} height - Container height in CSS pixels.
 * @returns {object} Particle state plus update/draw/reset methods.
 */
function createParticle(width, height) {
  const particle = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    age: 0,
    life: MIN_LIFE,
    reset() {
      this.x = Math.random() * width;
      this.y = Math.random() * height;
      this.vx = 0;
      this.vy = 0;
      this.age = 0;
      this.life = Math.random() * LIFE_RANGE + MIN_LIFE;
    },
    update(state) {
      const angle =
        (Math.cos(this.x * FLOW_SCALE) + Math.sin(this.y * FLOW_SCALE)) *
        Math.PI;

      this.vx += Math.cos(angle) * FLOW_FORCE * state.speed;
      this.vy += Math.sin(angle) * FLOW_FORCE * state.speed;

      const dx = state.mouse.x - this.x;
      const dy = state.mouse.y - this.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance < MOUSE_RADIUS && distance > 0) {
        const force = ((MOUSE_RADIUS - distance) / MOUSE_RADIUS) * MOUSE_FORCE;
        this.vx -= dx * force;
        this.vy -= dy * force;
      }

      this.x += this.vx;
      this.y += this.vy;
      this.vx *= FRICTION;
      this.vy *= FRICTION;

      this.age += 1;
      if (this.age > this.life) {
        this.reset();
      }

      if (this.x < 0) this.x = width;
      if (this.x > width) this.x = 0;
      if (this.y < 0) this.y = height;
      if (this.y > height) this.y = 0;
    },
    draw(context, state) {
      const alpha = 1 - Math.abs(this.age / this.life - 0.5) * 2;
      context.globalAlpha = Math.max(alpha, 0);
      context.fillStyle = state.color;
      context.fillRect(this.x, this.y, PARTICLE_SIZE, PARTICLE_SIZE);
    },
  };
  particle.reset();
  return particle;
}

/**
 * Mounts an ambient particle flow field inside a container element.
 * The container is positioned by CSS; the canvas fills it absolutely.
 * Honors prefers-reduced-motion by painting a single static frame.
 * @param {HTMLElement} container - Element the canvas mounts into.
 * @param {object} [options] - Tuning options.
 * @param {string} [options.color] - Particle color. Defaults to --color-primary.
 * @param {string} [options.fadeColor] - Trail fade color. Defaults to --color-background.
 * @param {number} [options.trailOpacity] - Fade alpha per frame, 0-1. Default 0.15.
 * @param {number} [options.particleCount] - Particle count. Default 240.
 * @param {number} [options.speed] - Speed multiplier. Default 0.6.
 * @returns {() => void} Destroy function that stops the animation and removes the canvas.
 */
export function mountFlowField(container, options = {}) {
  const trailOpacity = withDefault(options.trailOpacity, DEFAULTS.trailOpacity);
  const particleCount = withDefault(
    options.particleCount,
    DEFAULTS.particleCount,
  );
  const speed = withDefault(options.speed, DEFAULTS.speed);
  const color = withDefault(
    options.color,
    tokenColor('--color-primary', '#e5c483'),
  );
  const fadeColor = withDefault(
    options.fadeColor,
    tokenColor('--color-background', '#121316'),
  );

  const wrapper = document.createElement('div');
  wrapper.className = 'flow-field';
  wrapper.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas');
  wrapper.append(canvas);
  container.append(wrapper);

  const context = canvas.getContext('2d');
  if (!context) {
    wrapper.remove();
    return () => {};
  }

  const state = {
    width: 0,
    height: 0,
    color,
    speed,
    mouse: { x: -1000, y: -1000 },
  };
  let particles = [];

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    state.width = container.clientWidth;
    /* The container (main) grows with the catalogue; bound the field to
       one viewport height so offscreen rows add no backing store or
       per-frame fill cost. */
    state.height = Math.min(container.clientHeight, window.innerHeight);
    canvas.width = Math.round(state.width * dpr);
    canvas.height = Math.round(state.height * dpr);
    canvas.style.height = `${state.height}px`;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    const areaScale = Math.min(1, (state.width * state.height) / BASE_AREA);
    const count = Math.max(
      MIN_PARTICLES,
      Math.round(particleCount * areaScale),
    );
    particles = Array.from({ length: count }, () =>
      createParticle(state.width, state.height),
    );
  };

  const paint = () => {
    context.globalAlpha = trailOpacity;
    context.fillStyle = fadeColor;
    context.fillRect(0, 0, state.width, state.height);
    for (const particle of particles) {
      particle.update(state);
      particle.draw(context, state);
    }
  };

  let animationFrameId = 0;
  let inView = true;

  const animate = () => {
    animationFrameId = 0;
    if (!inView) {
      return;
    }
    paint();
    animationFrameId = requestAnimationFrame(animate);
  };

  /* rAF already pauses in hidden tabs; the observer stops the loop when
     the canvas scrolls out of view so an offscreen field costs nothing. */
  const syncAnimation = () => {
    if (reducedMotion) {
      return;
    }
    if (inView && animationFrameId === 0) {
      animationFrameId = requestAnimationFrame(animate);
    } else if (!inView && animationFrameId !== 0) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = 0;
    }
  };

  /* Older mobile browsers lack IntersectionObserver and ResizeObserver;
     without them the field still animates, it just cannot pause offscreen
     or track resizes live. */
  let viewObserver;
  if (typeof IntersectionObserver === 'function') {
    viewObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        inView = !entry || entry.isIntersecting !== false;
        syncAnimation();
      },
      { threshold: 0 },
    );
  }

  const handleMouseMove = (event) => {
    const rect = canvas.getBoundingClientRect();
    state.mouse.x = event.clientX - rect.left;
    state.mouse.y = event.clientY - rect.top;
  };
  const handleMouseLeave = () => {
    state.mouse.x = -1000;
    state.mouse.y = -1000;
  };

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = motionQuery.matches;

  /* The OS setting can flip while the page is open: stop the loop and
     freeze on a static frame when motion is reduced, resume when it is
     not. */
  const handleMotionChange = (event) => {
    reducedMotion = event.matches;
    if (reducedMotion) {
      if (animationFrameId !== 0) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = 0;
      }
      paint();
    } else {
      syncAnimation();
    }
  };
  const unwatchMotion = onMediaChange(motionQuery, handleMotionChange);

  const handleWindowResize = () => {
    resize();
    if (reducedMotion) {
      paint();
    }
  };
  window.addEventListener('resize', handleWindowResize);

  resize();
  if (reducedMotion) {
    paint();
  }
  if (viewObserver) {
    viewObserver.observe(wrapper);
  }
  syncAnimation();

  let resizeObserver;
  if (typeof ResizeObserver === 'function') {
    resizeObserver = new ResizeObserver(() => {
      resize();
      if (reducedMotion) {
        paint();
      }
    });
    resizeObserver.observe(container);
  }
  container.addEventListener('mousemove', handleMouseMove);
  container.addEventListener('mouseleave', handleMouseLeave);

  return () => {
    if (viewObserver) {
      viewObserver.disconnect();
    }
    if (resizeObserver) {
      resizeObserver.disconnect();
    }
    unwatchMotion();
    window.removeEventListener('resize', handleWindowResize);
    container.removeEventListener('mousemove', handleMouseMove);
    container.removeEventListener('mouseleave', handleMouseLeave);
    cancelAnimationFrame(animationFrameId);
    wrapper.remove();
  };
}
