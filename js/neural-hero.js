/* =========================================================
   Neural Network Hero — Canvas 2D, cursor-reactive
   ========================================================= */
(function () {
  const canvas = document.getElementById("neural-canvas");
  if (!canvas) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ctx = canvas.getContext("2d", { alpha: true });
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const config = {
    nodeCount: window.innerWidth < 768 ? 32 : 70,
    connectionDist: window.innerWidth < 768 ? 140 : 180,
    cursorRadius: 220,
    accent: "#ff7a18",
    accentSoft: "rgba(255, 122, 24, 0.6)",
    nodeColor: "rgba(255, 255, 255, 0.55)",
    edgeColor: "rgba(255, 255, 255, 0.06)",
  };

  let width = 0;
  let height = 0;
  let nodes = [];
  let pulses = [];
  const cursor = { x: -9999, y: -9999, active: false };
  let frame = 0;

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
  }

  function rand(min, max) {
    return Math.random() * (max - min) + min;
  }

  function seed() {
    nodes = [];
    for (let i = 0; i < config.nodeCount; i++) {
      nodes.push({
        x: rand(0, width),
        y: rand(0, height),
        vx: rand(-0.18, 0.18),
        vy: rand(-0.18, 0.18),
        r: rand(1.2, 2.6),
        baseR: 0,
        phase: rand(0, Math.PI * 2),
        energy: 0,
      });
      nodes[i].baseR = nodes[i].r;
    }
  }

  function spawnPulse(from, to) {
    pulses.push({
      from,
      to,
      t: 0,
      speed: rand(0.012, 0.024),
    });
  }

  function step() {
    frame++;
    ctx.clearRect(0, 0, width, height);

    // Update positions
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      n.x += n.vx;
      n.y += n.vy;
      n.phase += 0.02;

      if (n.x < 0 || n.x > width) n.vx *= -1;
      if (n.y < 0 || n.y > height) n.vy *= -1;

      // Cursor attraction
      if (cursor.active) {
        const dx = cursor.x - n.x;
        const dy = cursor.y - n.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < config.cursorRadius) {
          const force = (1 - dist / config.cursorRadius) * 0.4;
          n.x += (dx / dist) * force;
          n.y += (dy / dist) * force;
          n.energy = Math.min(1, n.energy + 0.05);
        }
      }
      n.energy *= 0.96;
    }

    // Draw edges
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < config.connectionDist) {
          const alpha = (1 - d / config.connectionDist) * 0.5;
          const energy = Math.max(a.energy, b.energy);
          const finalAlpha = alpha + energy * 0.4;

          ctx.strokeStyle = energy > 0.1
            ? `rgba(255, 122, 24, ${finalAlpha})`
            : `rgba(255, 255, 255, ${alpha * 0.3})`;
          ctx.lineWidth = 0.6 + energy * 1.4;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();

          // Occasionally fire a pulse along the edge
          if (energy > 0.3 && Math.random() < 0.0015) {
            spawnPulse(a, b);
          }
        }
      }
    }

    // Draw pulses
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i];
      p.t += p.speed;
      if (p.t >= 1) { pulses.splice(i, 1); continue; }
      const x = p.from.x + (p.to.x - p.from.x) * p.t;
      const y = p.from.y + (p.to.y - p.from.y) * p.t;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, 8);
      grad.addColorStop(0, "rgba(255, 184, 107, 1)");
      grad.addColorStop(0.4, "rgba(255, 122, 24, 0.8)");
      grad.addColorStop(1, "rgba(255, 122, 24, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw nodes
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const wobble = Math.sin(n.phase) * 0.4;
      const r = n.baseR + wobble + n.energy * 2.5;

      if (n.energy > 0.1) {
        const grad = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, r * 6);
        grad.addColorStop(0, `rgba(255, 122, 24, ${n.energy * 0.4})`);
        grad.addColorStop(1, "rgba(255, 122, 24, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(n.x, n.y, r * 6, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = n.energy > 0.1
        ? `rgba(255, 184, 107, ${0.7 + n.energy * 0.3})`
        : config.nodeColor;
      ctx.beginPath();
      ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw cursor influence ring
    if (cursor.active) {
      ctx.strokeStyle = "rgba(255, 122, 24, 0.18)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cursor.x, cursor.y, config.cursorRadius * 0.4, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (!reduce) requestAnimationFrame(step);
  }

  function onPointerMove(e) {
    const rect = canvas.getBoundingClientRect();
    cursor.x = e.clientX - rect.left;
    cursor.y = e.clientY - rect.top;
    cursor.active = true;
  }

  function onPointerLeave() {
    cursor.active = false;
    cursor.x = -9999;
    cursor.y = -9999;
  }

  // Init
  resize();
  if (!reduce) {
    requestAnimationFrame(step);
  } else {
    // Single static frame
    step();
  }

  window.addEventListener("resize", () => {
    config.nodeCount = window.innerWidth < 768 ? 32 : 70;
    config.connectionDist = window.innerWidth < 768 ? 140 : 180;
    resize();
  });
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerleave", onPointerLeave);
})();
