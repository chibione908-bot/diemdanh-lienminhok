/**
 * Christmas Golden Theme Particles & Snow Animation
 * - Transparent canvas over the main background image (images/bg.jpg)
 * - Gentle falling snowflakes & golden glittering star particles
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

  // --- FLOATING GOLDEN SPARKLES & SNOWFLAKES ---
  const PARTICLE_COUNT = Math.min(60, Math.floor((width * height) / 18000));
  const particles = [];

  class SnowParticle {
    constructor() {
      this.reset(true);
    }
    reset(initial = false) {
      this.x = Math.random() * width;
      this.y = initial ? Math.random() * height : -10;
      this.radius = Math.random() * 2.2 + 0.8;
      this.speedY = Math.random() * 0.8 + 0.4;
      this.speedX = (Math.random() - 0.5) * 0.5;
      this.alpha = Math.random() * 0.6 + 0.3;
      this.isGold = Math.random() > 0.45;
      this.color = this.isGold ? '#FFE680' : '#FFFFFF';
      this.pulse = Math.random() * 0.02 + 0.008;
      this.pulseDir = 1;
    }
    update() {
      this.x += this.speedX + Math.sin(this.y * 0.015) * 0.3;
      this.y += this.speedY;

      this.alpha += this.pulse * this.pulseDir;
      if (this.alpha > 0.85) {
        this.alpha = 0.85;
        this.pulseDir = -1;
      } else if (this.alpha < 0.2) {
        this.alpha = 0.2;
        this.pulseDir = 1;
      }

      if (this.y > height + 10 || this.x < -20 || this.x > width + 20) {
        this.reset();
      }
    }
    draw() {
      ctx.save();
      ctx.globalAlpha = this.alpha;
      ctx.shadowBlur = this.isGold ? 8 : 5;
      ctx.shadowColor = this.color;
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particles.push(new SnowParticle());
  }

  function animate() {
    ctx.clearRect(0, 0, width, height);

    particles.forEach(p => {
      p.update();
      p.draw();
    });

    requestAnimationFrame(animate);
  }

  animate();
})();
