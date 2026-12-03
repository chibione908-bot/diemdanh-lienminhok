/**
 * Futuristic Blue 3D Wireframe Terrain / Globe Mesh Background
 * - Deep royal-cobalt blue gradient sky
 * - Top & bottom glowing cyan-blue 3D perspective wireframe grids
 * - Subtle floating light particles
 */

(function () {
  const canvas = document.getElementById('cyber-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  // Subtle floating white/blue micro particles
  const PARTICLE_COUNT = 38;
  const particles = [];
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.6 + 0.6,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      alpha: Math.random() * 0.45 + 0.15
    });
  }

  let phase = 0;

  function drawWireframeBand(isTop) {
    const cols = 18;
    const rows = 6;
    const bandHeight = Math.max(115, height * 0.23);
    const points = [];

    for (let r = 0; r <= rows; r++) {
      const rowPoints = [];
      const t = r / rows; // 0 at outer edge, 1 toward center
      for (let c = 0; c <= cols; c++) {
        const u = c / cols;
        // Perspective horizontal spread (wider at outer edge, slightly pinched inside)
        const spread = 1 + (1 - t) * 0.35;
        const x = width * 0.5 + (u - 0.5) * width * spread;

        // Curved arch + subtle wave ripple
        const arch = Math.sin(u * Math.PI) * (bandHeight * 0.38) * t;
        const wave =
          Math.sin(u * 6 + phase + r * 0.5) * (8 * (1 - t * 0.3)) +
          Math.cos(u * 10 - phase * 0.8) * 4;

        let y;
        if (isTop) {
          y = t * bandHeight - arch * 0.55 + wave;
        } else {
          y = height - t * bandHeight + arch * 0.55 - wave;
        }

        rowPoints.push({ x, y, t });
      }
      points.push(rowPoints);
    }

    ctx.save();
    ctx.lineWidth = 1;

    // Horizontal curve lines
    for (let r = 0; r <= rows; r++) {
      const alpha = (1 - r / (rows + 1)) * 0.32 + 0.08;
      ctx.strokeStyle = `rgba(130, 200, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      for (let c = 0; c <= cols; c++) {
        const p = points[r][c];
        if (c === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }

    // Vertical & diagonal mesh lines
    for (let c = 0; c <= cols; c++) {
      ctx.strokeStyle = 'rgba(130, 200, 255, 0.2)';
      ctx.beginPath();
      for (let r = 0; r <= rows; r++) {
        const p = points[r][c];
        if (r === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();

      // Subtle diagonal triangulation for the 3D tech globe look
      if (c < cols) {
        ctx.strokeStyle = 'rgba(130, 200, 255, 0.1)';
        ctx.beginPath();
        for (let r = 0; r < rows; r++) {
          const p1 = points[r][c];
          const p2 = points[r + 1][c + 1];
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
        }
        ctx.stroke();
      }
    }

    // Glowing intersection nodes
    for (let r = 1; r <= rows - 1; r++) {
      for (let c = 0; c <= cols; c += 2) {
        const p = points[r][c];
        const nodeAlpha = (1 - r / rows) * 0.45 + 0.12;
        ctx.fillStyle = `rgba(180, 230, 255, ${nodeAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function animate() {
    phase += 0.006;

    // Deep royal-cobalt blue gradient matching reference
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#07247a');
    grad.addColorStop(0.28, '#133fc0');
    grad.addColorStop(0.55, '#194ad9');
    grad.addColorStop(0.8, '#1138b3');
    grad.addColorStop(1, '#072172');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle center radial glow
    const radGrad = ctx.createRadialGradient(
      width * 0.55,
      height * 0.5,
      20,
      width * 0.55,
      height * 0.5,
      Math.max(width, height) * 0.55
    );
    radGrad.addColorStop(0, 'rgba(65, 130, 255, 0.22)');
    radGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = radGrad;
    ctx.fillRect(0, 0, width, height);

    // Draw top & bottom 3D wireframe bands
    drawWireframeBand(true);
    drawWireframeBand(false);

    // Floating micro-dots
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0) p.x = width;
      if (p.x > width) p.x = 0;
      if (p.y < 0) p.y = height;
      if (p.y > height) p.y = 0;

      ctx.fillStyle = `rgba(220, 240, 255, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    requestAnimationFrame(animate);
  }

  animate();
})();
