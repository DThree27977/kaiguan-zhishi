/* ============================================================
   开关芝士 · SWITCH CHEESE — main.js
   原生 ES6+ · 零依赖 · 离线可运行
   ============================================================ */
(function () {
  'use strict';

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ----------------------------------------------------------
     1. 自定义光标
     ---------------------------------------------------------- */
  function initCursor() {
    const dot = document.querySelector('.cursor-dot');
    const ring = document.querySelector('.cursor-ring');
    const trailLayer = document.getElementById('cursorTrail');
    if (!dot || !ring) return;
    if (window.matchMedia('(hover: none), (pointer: coarse)').matches) return;
    if (/[?&]static=1/.test(location.search)) {
      dot.style.display = 'none';
      ring.style.display = 'none';
      return;
    }

    // 首次真实鼠标移动前保持隐藏，避免无头/触控环境残留光标
    dot.style.opacity = '0';
    ring.style.opacity = '0';

    let mx = window.innerWidth / 2, my = window.innerHeight / 2;
    let rx = mx, ry = my;
    let shown = false;
    let lastTX = mx, lastTY = my;          // 拖尾生成阈值
    let rot = 0;                            // 取景框速度微旋
    let hovering = false;

    function spawnTrail(x, y) {
      if (!trailLayer) return;
      const s = document.createElement('span');
      s.style.left = x + 'px';
      s.style.top = y + 'px';
      trailLayer.appendChild(s);
      s.addEventListener('animationend', () => s.remove());
      // 控制同时存在的拖尾数量，防止堆积
      while (trailLayer.childElementCount > 18) trailLayer.removeChild(trailLayer.firstChild);
    }

    window.addEventListener('mousemove', (e) => {
      if (!shown) {
        shown = true;
        dot.style.opacity = '1';
        ring.style.opacity = '1';
        rx = e.clientX; ry = e.clientY;
        lastTX = e.clientX; lastTY = e.clientY;
      }
      mx = e.clientX; my = e.clientY;
      dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%,-50%)`;

      // 按移动距离节流生成拖尾点
      const dx = mx - lastTX, dy = my - lastTY;
      if (dx * dx + dy * dy > 22 * 22) {
        spawnTrail(mx, my);
        lastTX = mx; lastTY = my;
      }
    }, { passive: true });

    (function loop() {
      const prevRX = rx, prevRY = ry;
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;

      // 取景框 = 速度微旋 + 悬停 45° 形变
      const vx = rx - prevRX, vy = ry - prevRY;
      const speed = Math.min(Math.hypot(vx, vy), 24);
      const targetRot = speed * 1.1 + (hovering ? 45 : 0);
      rot += (targetRot - rot) * 0.12;

      ring.style.transform =
        `translate(${rx}px, ${ry}px) translate(-50%,-50%) rotate(${rot.toFixed(2)}deg)`;
      requestAnimationFrame(loop);
    })();

    const hoverables = 'a, button, .tab, .spec-more, .learn-head, .copy-build, [data-portal], .to-top';
    document.addEventListener('mouseover', (e) => {
      if (e.target.closest(hoverables)) {
        hovering = true;
        ring.classList.add('is-hover');
      }
    });
    document.addEventListener('mouseout', (e) => {
      if (e.target.closest(hoverables)) {
        hovering = false;
        ring.classList.remove('is-hover');
      }
    });
    window.addEventListener('mousedown', () => ring.classList.add('is-down'));
    window.addEventListener('mouseup', () => ring.classList.remove('is-down'));
  }

  /* ----------------------------------------------------------
     2. 导航：滚动态 + 进度条 + 移动菜单
     ---------------------------------------------------------- */
  function initNav() {
    const nav = document.getElementById('nav');
    const progress = document.getElementById('navProgress');
    const burger = document.getElementById('navBurger');
    const mobile = document.getElementById('navMobile');

    function onScroll() {
      const y = window.scrollY;
      nav.classList.toggle('is-scrolled', y > 40);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (progress) progress.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if (burger && mobile) {
      burger.addEventListener('click', () => {
        const open = mobile.classList.toggle('is-open');
        burger.classList.toggle('is-open', open);
        burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      mobile.querySelectorAll('a').forEach((a) => {
        a.addEventListener('click', () => {
          mobile.classList.remove('is-open');
          burger.classList.remove('is-open');
          burger.setAttribute('aria-expanded', 'false');
        });
      });
    }
  }

  /* ----------------------------------------------------------
     3. Hero 粒子画布
     ---------------------------------------------------------- */
  function initHeroCanvas() {
    const canvas = document.getElementById('heroCanvas');
    if (!canvas || prefersReduced) return;
    const ctx = canvas.getContext('2d');
    let w, h, dpr, particles = [], raf;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(90, Math.floor((w * h) / 18000));
      particles = Array.from({ length: count }, () => spawn());
    }

    function spawn() {
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        r: Math.random() * 1.6 + 0.4,
        a: Math.random() * 0.5 + 0.15,
      };
    }

    let mouse = { x: -9999, y: -9999 };
    window.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    }, { passive: true });

    function draw() {
      ctx.clearRect(0, 0, w, h);

      // 点连线
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx; p.y += p.vy;
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10;
        if (p.y > h + 10) p.y = -10;

        // 鼠标轻微吸引
        const dx = mouse.x - p.x, dy = mouse.y - p.y;
        const dist2 = dx * dx + dy * dy;
        if (dist2 < 180 * 180) {
          const f = 0.00035;
          p.vx += dx * f; p.vy += dy * f;
          p.vx *= 0.97; p.vy *= 0.97;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${p.a})`;
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const ddx = p.x - q.x, ddy = p.y - q.y;
          const d2 = ddx * ddx + ddy * ddy;
          if (d2 < 120 * 120) {
            const alpha = (1 - Math.sqrt(d2) / 120) * 0.14;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
            ctx.lineWidth = 0.7;
            ctx.stroke();
          }
        }
      }
      raf = requestAnimationFrame(draw);
    }

    resize();
    draw();
    window.addEventListener('resize', () => {
      cancelAnimationFrame(raf);
      resize();
      draw();
    });
  }

  /* ----------------------------------------------------------
     4. 滚动进入 reveal
     ---------------------------------------------------------- */
  function initReveal() {
    const els = document.querySelectorAll('.reveal');
    if (!els.length) return;
    const isStatic = /[?&]static=1/.test(location.search);
    if (prefersReduced || isStatic || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'));
      return;
    }
    // Hero 区立即显示（首屏无需等待）
    document.querySelectorAll('.hero .reveal').forEach((el) => el.classList.add('is-in'));

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    els.forEach((el) => io.observe(el));

    // 兜底：3 秒后强制全部可见，防止任何环境漏显
    setTimeout(() => {
      els.forEach((el) => el.classList.add('is-in'));
    }, 3000);
  }

  /* ----------------------------------------------------------
     5. CountUp 数字
     ---------------------------------------------------------- */
  function initCountUp() {
    const nums = document.querySelectorAll('[data-count]');
    if (!nums.length) return;

    function fillFinal(el) {
      const decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
      const t = parseFloat(el.getAttribute('data-count'));
      el.textContent = decimals ? t.toFixed(decimals) : t.toLocaleString('en-US');
    }

    function animate(el) {
      const target = parseFloat(el.getAttribute('data-count'));
      const decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
      const duration = 1400;
      const start = performance.now();
      function tick(now) {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const val = target * eased;
        el.textContent = decimals ? val.toFixed(decimals) : Math.round(val).toLocaleString('en-US');
        if (t < 1) requestAnimationFrame(tick);
        else el.textContent = decimals ? target.toFixed(decimals) : target.toLocaleString('en-US');
      }
      requestAnimationFrame(tick);
    }

    const isStatic = /[?&]static=1/.test(location.search);
    if (prefersReduced || isStatic || !('IntersectionObserver' in window)) {
      nums.forEach(fillFinal);
      return;
    }

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animate(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4 });
    nums.forEach((el) => io.observe(el));

    // 兜底：6 秒后未播放的数字直接填最终值
    setTimeout(() => {
      nums.forEach((el) => {
        if (el.textContent === '0') fillFinal(el);
      });
    }, 6000);
  }

  /* ----------------------------------------------------------
     6. Hero LOGO：视差 + 点击反相
     ---------------------------------------------------------- */
  function initHeroLogo() {
    const wrap = document.getElementById('heroLogoWrap');
    const logo = document.getElementById('heroLogo');
    if (!wrap || !logo) return;

    if (!prefersReduced) {
      wrap.addEventListener('mousemove', (e) => {
        const rect = wrap.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        logo.style.transform = `rotateX(${(-py * 14).toFixed(2)}deg) rotateY(${(px * 14).toFixed(2)}deg)`;
      });
      wrap.addEventListener('mouseleave', () => {
        logo.style.transform = '';
      });
    }

    let flipped = false;
    logo.addEventListener('click', () => {
      flipped = !flipped;
      logo.classList.remove('is-flip');
      // reflow to restart animation
      void logo.offsetWidth;
      logo.classList.add('is-flip');

      // 黑白反相：交换阴阳填充
      const yin = logo.querySelector('.logo-yin');
      const circle = logo.querySelector('circle');
      const charYin = logo.querySelector('.logo-char-yin');
      const charYang = logo.querySelector('.logo-char-yang');
      if (yin && circle && charYin && charYang) {
        if (flipped) {
          yin.setAttribute('fill', '#FAFAFA');
          circle.setAttribute('fill', '#0A0A0A');
          charYin.setAttribute('fill', '#0A0A0A');
          charYang.setAttribute('fill', '#FAFAFA');
        } else {
          yin.setAttribute('fill', '#0A0A0A');
          circle.setAttribute('fill', '#FAFAFA');
          charYin.setAttribute('fill', '#FAFAFA');
          charYang.setAttribute('fill', '#0A0A0A');
        }
      }
    });
  }

  /* ----------------------------------------------------------
     7. 配置参数 Tab 过滤 + 按用途切换参数值
     ---------------------------------------------------------- */
  // 各用途下的参数矩阵：k=标签, v=数值, u=单位说明, n=动画数字(null=文本), d=小数位
  const SPEC_MODES = {
    cpu: {
      all: [
        { k: '核心 / 线程', v: '16', u: '核 / 线程翻倍', n: 16 },
        { k: '加速频率', v: '5.7', u: 'GHz', n: 5.7, d: 1 },
        { k: 'TDP 功耗', v: '125', u: 'W 建议散热', n: 125 },
        { k: '三级缓存', v: '32', u: 'MB 越大越顺', n: 32 },
      ],
      game: [
        { k: '核心 / 线程', v: '8', u: '核 / 主频更高', n: 8 },
        { k: '加速频率', v: '5.2', u: 'GHz', n: 5.2, d: 1 },
        { k: 'TDP 功耗', v: '125', u: 'W 建议散热', n: 125 },
        { k: '三级缓存', v: '32', u: 'MB 越大越顺', n: 32 },
      ],
      work: [
        { k: '核心 / 线程', v: '16', u: '核 / 线程翻倍', n: 16 },
        { k: '加速频率', v: '5.7', u: 'GHz', n: 5.7, d: 1 },
        { k: 'TDP 功耗', v: '160', u: 'W 建议散热', n: 160 },
        { k: '三级缓存', v: '32', u: 'MB 越大越顺', n: 32 },
      ],
      value: [
        { k: '核心 / 线程', v: '8', u: '核 / 够用就好', n: 8 },
        { k: '加速频率', v: '5.5', u: 'GHz', n: 5.5, d: 1 },
        { k: 'TDP 功耗', v: '125', u: 'W 建议散热', n: 125 },
        { k: '三级缓存', v: '32', u: 'MB 越大越顺', n: 32 },
      ],
    },
    gpu: {
      all: [
        { k: '显存容量', v: '12', u: 'GB 2K 够用', n: 12 },
        { k: '显存位宽', v: '192', u: 'bit 越大越稳', n: 192 },
        { k: '整卡功耗', v: '220', u: 'W 注意电源', n: 220 },
        { k: '建议电源', v: '650', u: 'W 起步', n: 650 },
      ],
      game: [
        { k: '显存容量', v: '12', u: 'GB 2K 够用', n: 12 },
        { k: '显存位宽', v: '192', u: 'bit 越大越稳', n: 192 },
        { k: '整卡功耗', v: '220', u: 'W 注意电源', n: 220 },
        { k: '建议电源', v: '650', u: 'W 起步', n: 650 },
      ],
      work: [
        { k: '显存容量', v: '16', u: 'GB 创作更从容', n: 16 },
        { k: '显存位宽', v: '256', u: 'bit 越大越稳', n: 256 },
        { k: '整卡功耗', v: '250', u: 'W 注意电源', n: 250 },
        { k: '建议电源', v: '750', u: 'W 起步', n: 750 },
      ],
      value: [
        { k: '显存容量', v: '12', u: 'GB 2K 够用', n: 12 },
        { k: '显存位宽', v: '192', u: 'bit 越大越稳', n: 192 },
        { k: '整卡功耗', v: '220', u: 'W 注意电源', n: 220 },
        { k: '建议电源', v: '650', u: 'W 起步', n: 650 },
      ],
    },
    ram: {
      all: [
        { k: '建议容量', v: '32', u: 'GB 双通道', n: 32 },
        { k: '频率', v: '6000', u: 'MT/s DDR5', n: 6000 },
        { k: '时序 CL', v: '30', u: '越低越好', n: 30 },
        { k: '通道', v: '2', u: '× 8GB/16GB', n: 2 },
      ],
      game: [
        { k: '建议容量', v: '32', u: 'GB 双通道', n: 32 },
        { k: '频率', v: '6000', u: 'MT/s DDR5', n: 6000 },
        { k: '时序 CL', v: '30', u: '越低越好', n: 30 },
        { k: '通道', v: '2', u: '× 8GB/16GB', n: 2 },
      ],
      work: [
        { k: '建议容量', v: '32', u: 'GB 大容量单条', n: 32 },
        { k: '频率', v: '6000', u: 'MT/s DDR5', n: 6000 },
        { k: '时序 CL', v: '36', u: '越低越好', n: 36 },
        { k: '通道', v: '1', u: '× 16GB/32GB', n: 1 },
      ],
      value: [
        { k: '建议容量', v: '32', u: 'GB 双通道', n: 32 },
        { k: '频率', v: '6000', u: 'MT/s DDR5', n: 6000 },
        { k: '时序 CL', v: '28', u: 'C28 越低越好', n: 28 },
        { k: '通道', v: '2', u: '× 8GB/16GB', n: 2 },
      ],
    },
    mb: {
      all: [
        { k: '供电相数', v: '16', u: '+2 相起步', n: 16 },
        { k: 'M.2 插槽', v: '3', u: '个扩展位', n: 3 },
        { k: 'PCIe 插槽', v: '2', u: '×16 通道', n: 2 },
        { k: '内存槽', v: '4', u: 'DIMM 可扩展', n: 4 },
      ],
      game: [
        { k: '供电相数', v: '8', u: '+2 相起步', n: 8 },
        { k: 'M.2 插槽', v: '3', u: '个扩展位', n: 3 },
        { k: 'PCIe 插槽', v: '2', u: '×16 通道', n: 2 },
        { k: '内存槽', v: '4', u: 'DIMM 可扩展', n: 4 },
      ],
      work: [
        { k: '供电相数', v: '16', u: '+2 相起步', n: 16 },
        { k: 'M.2 插槽', v: '3', u: '个扩展位', n: 3 },
        { k: 'PCIe 插槽', v: '2', u: '×16 通道', n: 2 },
        { k: '内存槽', v: '4', u: 'DIMM 可扩展', n: 4 },
      ],
      value: [
        { k: '供电相数', v: '12', u: '+2 相起步', n: 12 },
        { k: 'M.2 插槽', v: '2', u: '个扩展位', n: 2 },
        { k: 'PCIe 插槽', v: '2', u: '×16 通道', n: 2 },
        { k: '内存槽', v: '4', u: 'DIMM 可扩展', n: 4 },
      ],
    },
    ssd: {
      all: [
        { k: '顺序读取', v: '7000', u: 'MB/s Gen4', n: 7000 },
        { k: '顺序写入', v: '6500', u: 'MB/s 高速', n: 6500 },
        { k: '容量', v: '2', u: 'TB 主流甜点', n: 2 },
        { k: '颗粒', v: 'TLC', u: '优先原厂', n: null },
      ],
      game: [
        { k: '顺序读取', v: '7000', u: 'MB/s Gen4', n: 7000 },
        { k: '顺序写入', v: '6500', u: 'MB/s 高速', n: 6500 },
        { k: '容量', v: '2', u: 'TB 主流甜点', n: 2 },
        { k: '颗粒', v: 'TLC', u: '优先原厂', n: null },
      ],
      work: [
        { k: '顺序读取', v: '7000', u: 'MB/s Gen4', n: 7000 },
        { k: '顺序写入', v: '6500', u: 'MB/s 高速', n: 6500 },
        { k: '容量', v: '2', u: 'TB 素材盘', n: 2 },
        { k: '颗粒', v: 'TLC', u: '优先原厂', n: null },
      ],
      value: [
        { k: '顺序读取', v: '7000', u: 'MB/s Gen4', n: 7000 },
        { k: '顺序写入', v: '6500', u: 'MB/s 高速', n: 6500 },
        { k: '容量', v: '1', u: 'TB 甜点容量', n: 1 },
        { k: '颗粒', v: 'TLC', u: '优先原厂', n: null },
      ],
    },
    psu: {
      all: [
        { k: '额定功率', v: '750', u: 'W 80+ 金牌', n: 750 },
        { k: '转换效率', v: '90', u: '% 金牌典型负载', n: 90 },
        { k: '模组', v: '全模', u: '线材随插', n: null },
        { k: '质保', v: '10', u: '年安心用', n: 10 },
      ],
      game: [
        { k: '额定功率', v: '650', u: 'W 80+ 金牌', n: 650 },
        { k: '转换效率', v: '90', u: '% 金牌典型负载', n: 90 },
        { k: '模组', v: '全模', u: '线材随插', n: null },
        { k: '质保', v: '10', u: '年安心用', n: 10 },
      ],
      work: [
        { k: '额定功率', v: '750', u: 'W 80+ 金牌', n: 750 },
        { k: '转换效率', v: '90', u: '% 金牌典型负载', n: 90 },
        { k: '模组', v: '全模', u: '线材随插', n: null },
        { k: '质保', v: '10', u: '年安心用', n: 10 },
      ],
      value: [
        { k: '额定功率', v: '650', u: 'W 80+ 铜牌', n: 650 },
        { k: '转换效率', v: '85', u: '% 铜牌典型负载', n: 85 },
        { k: '模组', v: '全模', u: '线材随插', n: null },
        { k: '质保', v: '10', u: '年安心用', n: 10 },
      ],
    },
  };

  // 数字从 from 滚动到 to（用于切换用途时的参数变换动画）
  function animateValue(el, from, to, decimals, duration) {
    const finalText = decimals ? to.toFixed(decimals) : to.toLocaleString('en-US');
    if (from === to) { el.textContent = finalText; return; }
    const start = performance.now();
    let done = false;
    function finish() {
      if (done) return;
      done = true;
      el.textContent = finalText;
    }
    (function tick(now) {
      if (done) return;
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = from + (to - from) * eased;
      el.textContent = decimals ? val.toFixed(decimals) : Math.round(val).toLocaleString('en-US');
      if (t < 1) requestAnimationFrame(tick);
      else finish();
    })(start);
    // 兜底：动画异常中断时也要落到终值
    setTimeout(finish, duration + 250);
  }

  function renderSpecRows(card, mode) {
    const key = card.getAttribute('data-spec');
    const rows = (SPEC_MODES[key] && SPEC_MODES[key][mode]) || (SPEC_MODES[key] && SPEC_MODES[key].all);
    const list = card.querySelector('.spec-list');
    if (!rows || !list) return;

    const rowHTML = rows.map((r) => {
      const vInner = (r.n == null)
        ? `<span class="v mono">${r.v}</span>`
        : `<span class="v mono" data-count="${r.n}"${r.d ? ` data-decimals="${r.d}"` : ''}>${r.v}</span>`;
      return `<li><span class="k">${r.k}</span>${vInner}<span class="u">${r.u}</span></li>`;
    }).join('');

    // 静态/截图模式：直接落定，不做过渡
    if (/[?&]static=1/.test(location.search)) {
      list.innerHTML = rowHTML;
      return;
    }

    // 记录旧数值，供切换时滚动过渡
    const oldNums = [];
    list.querySelectorAll('.v[data-count]').forEach((el) => {
      oldNums.push(parseFloat(el.getAttribute('data-count')));
    });

    // 旧值级联淡出 → 替换 → 新值级联滚入
    list.classList.remove('is-swap-in');
    list.classList.add('is-swap-out');

    window.setTimeout(() => {
      list.innerHTML = rowHTML;

      list.classList.remove('is-swap-out');
      list.classList.add('is-swap-in');

      // 数字从旧值滚到新值
      let i = 0;
      list.querySelectorAll('.v[data-count]').forEach((el) => {
        const to = parseFloat(el.getAttribute('data-count'));
        const dec = parseInt(el.getAttribute('data-decimals') || '0', 10);
        const from = (i < oldNums.length && !isNaN(oldNums[i])) ? oldNums[i] : to;
        animateValue(el, from, to, dec, 520);
        i++;
      });

      window.setTimeout(() => list.classList.remove('is-swap-in'), 600);
    }, 170);
  }

  function initSpecFilter() {
    const tabs = document.querySelectorAll('.filter-tabs .tab');
    const cards = document.querySelectorAll('.spec-card');
    if (!tabs.length || !cards.length) return;

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        tabs.forEach((t) => {
          t.classList.remove('is-active');
          t.setAttribute('aria-selected', 'false');
        });
        tab.classList.add('is-active');
        tab.setAttribute('aria-selected', 'true');

        const filter = tab.getAttribute('data-filter');
        cards.forEach((card, i) => {
          const tags = (card.getAttribute('data-tags') || '').split(/\s+/);
          const show = filter === 'all' || tags.includes(filter);
          card.style.transitionDelay = (i * 40) + 'ms';
          card.classList.toggle('is-dim', !show);
          // 切换该用途下的参数值
          renderSpecRows(card, filter === 'all' ? 'all' : filter);
        });
      });
    });
  }

  /* ----------------------------------------------------------
     8. 参数详解手风琴
     ---------------------------------------------------------- */
  function initSpecMore() {
    document.querySelectorAll('.spec-more').forEach((btn) => {
      btn.addEventListener('click', () => {
        const extra = btn.nextElementSibling;
        if (!extra) return;
        const open = extra.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
  }

  /* ----------------------------------------------------------
     9. 科普卡片展开
     ---------------------------------------------------------- */
  function initLearn() {
    document.querySelectorAll('.learn-head').forEach((btn) => {
      btn.addEventListener('click', () => {
        const body = btn.nextElementSibling;
        if (!body) return;
        const open = body.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
  }

  /* ----------------------------------------------------------
     10. 复制到剪贴板
     ---------------------------------------------------------- */
  function initCopy() {
    function flash(btn, text) {
      const old = btn.textContent;
      btn.textContent = text;
      btn.disabled = true;
      setTimeout(() => {
        btn.textContent = old;
        btn.disabled = false;
      }, 1600);
    }

    async function copyText(text) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
      }
    }

    document.querySelectorAll('.copy-build').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const ok = await copyText(btn.getAttribute('data-copy') || '');
        flash(btn, ok ? '已复制 ✓' : '复制失败');
      });
    });

    const copyQQ = document.getElementById('copyQQ');
    const qqNumber = document.getElementById('qqNumber');
    if (copyQQ && qqNumber) {
      copyQQ.addEventListener('click', async () => {
        const ok = await copyText(qqNumber.textContent.trim());
        flash(copyQQ, ok ? '已复制群号 ✓' : '复制失败');
      });
    }
  }

  /* ----------------------------------------------------------
     11. 装机卡 3D 倾斜
     ---------------------------------------------------------- */
  function initTilt() {
    if (prefersReduced) return;
    if (window.matchMedia('(hover: none)').matches) return;

    document.querySelectorAll('.build-card').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform =
          `perspective(900px) rotateX(${(-py * 6).toFixed(2)}deg) rotateY(${(px * 6).toFixed(2)}deg) translateY(-4px)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }

  /* ----------------------------------------------------------
     12. 传送门磁性按钮
     ---------------------------------------------------------- */
  function initMagnetic() {
    if (prefersReduced) return;
    if (window.matchMedia('(hover: none)').matches) return;

    document.querySelectorAll('[data-portal]').forEach((el) => {
      el.addEventListener('mousemove', (e) => {
        const rect = el.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        el.style.transform = `translate(${x * 0.12}px, ${y * 0.12}px) translateY(-8px) scale(1.02)`;
      });
      el.addEventListener('mouseleave', () => {
        el.style.transform = '';
      });
    });
  }

  /* ----------------------------------------------------------
     13. 返回顶部
     ---------------------------------------------------------- */
  function initToTop() {
    const btn = document.getElementById('toTop');
    if (!btn) return;
    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
    });
  }

  /* ----------------------------------------------------------
     14. Hero 标题逐词入场（加载后）
     ---------------------------------------------------------- */
  function initHeroEntrance() {
    if (prefersReduced) return;
    if (/[?&]static=1/.test(location.search)) return;
    const words = document.querySelectorAll('.hero-title .word');
    words.forEach((w, i) => {
      w.style.opacity = '0';
      w.style.transform = 'translateY(40px) rotate(3deg)';
      w.style.transition = `opacity .9s cubic-bezier(.22,1,.36,1) ${0.15 + i * 0.12}s, transform .9s cubic-bezier(.22,1,.36,1) ${0.15 + i * 0.12}s`;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        w.style.opacity = '1';
        w.style.transform = 'none';
      }));
    });
    // 兜底：1.5 秒后强制可见
    setTimeout(() => {
      words.forEach((w) => { w.style.opacity = '1'; w.style.transform = 'none'; });
    }, 1500);
  }

  /* ----------------------------------------------------------
     Boot
     ---------------------------------------------------------- */
  function boot() {
    initCursor();
    initNav();
    initHeroCanvas();
    initReveal();
    initCountUp();
    initHeroLogo();
    initSpecFilter();
    initSpecMore();
    initLearn();
    initCopy();
    initTilt();
    initMagnetic();
    initToTop();
    initHeroEntrance();

    // 截图辅助：?go=specs 等参数 → 立即定位到对应区块
    const params = new URLSearchParams(location.search);
    const go = params.get('go');
    if (go) {
      const map = { hero: '#hero', specs: '#specs', learn: '#learn', builds: '#builds', aftersales: '#aftersales', portals: '#portals', qq: '#qq' };
      const sel = map[go] || ('#' + go);
      const el = document.querySelector(sel);
      if (el) {
        const top = el.getBoundingClientRect().top + window.scrollY - 80;
        window.scrollTo(0, Math.max(0, top));
      }
    }

    // 截图/深链辅助：?tab=game 等参数 → 预选配置参数用途
    const tabKey = params.get('tab');
    if (tabKey) {
      const btn = document.querySelector(`.filter-tabs .tab[data-filter="${tabKey}"]`);
      if (btn) btn.click();
    }

    // 截图辅助：?only=specs → 只显示目标区块（免滚动截图）
    const only = params.get('only');
    if (only) {
      document.querySelectorAll('body > header, body > footer, main > .marquee-wrap, main > section').forEach((node) => {
        const isTarget = node.id === only || node.classList.contains(only);
        if (!isTarget) node.style.display = 'none';
      });
      // 移动端菜单也隐藏
      const navM = document.getElementById('navMobile');
      if (navM) navM.style.display = 'none';
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
