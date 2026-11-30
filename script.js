document.addEventListener("DOMContentLoaded", () => {
    const revealElements = document.querySelectorAll(".reveal");

    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(
            (entries, obs) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("is-visible");
                        obs.unobserve(entry.target);
                    }
                });
            },
            {
                threshold: 0.12,
                rootMargin: "0px 0px -40px 0px"
            }
        );

        revealElements.forEach((el) => observer.observe(el));
    } else {
        revealElements.forEach((el) => el.classList.add("is-visible"));
    }

    const canvas = document.getElementById("santa-game");
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const scoreEl = document.getElementById("game-score");
    const bestEl = document.getElementById("game-best");
    const livesEl = document.getElementById("game-lives");
    const overlay = document.getElementById("game-overlay");
    const overlayTitle = document.getElementById("overlay-title");
    const overlayDesc = document.getElementById("overlay-desc");
    const startBtn = document.getElementById("game-start-btn");
    const btnLeft = document.getElementById("btn-left");
    const btnRight = document.getElementById("btn-right");

    const STORAGE_KEY = "mechwart_xmas_best";
    let bestScore = Number(localStorage.getItem(STORAGE_KEY) || 0);
    bestEl.textContent = bestScore;

    const state = {
        running: false,
        score: 0,
        lives: 3,
        speedMultiplier: 1,
        spawnTimer: 0,
        lastTime: 0,
        keys: { left: false, right: false },
        paddle: {
            w: 104,
            h: 16,
            x: canvas.width / 2 - 52,
            y: canvas.height - 34,
            speed: 440
        },
        items: [],
        particles: []
    };

    const updateHud = () => {
        scoreEl.textContent = state.score;
        bestEl.textContent = bestScore;
        livesEl.textContent = "■".repeat(Math.max(0, state.lives)) + "□".repeat(Math.max(0, 3 - state.lives));
    };

    const spawnItem = () => {
        const roll = Math.random();
        let type = "gift";
        if (roll > 0.78) {
            type = "bug";
        } else if (roll > 0.58) {
            type = "chip";
        }

        const size = type === "chip" ? 24 : 26;
        state.items.push({
            type,
            size,
            x: 24 + Math.random() * (canvas.width - 48 - size),
            y: -size,
            vy: (155 + Math.random() * 85) * state.speedMultiplier
        });
    };

    const createBurst = (x, y, color) => {
        for (let i = 0; i < 12; i++) {
            const angle = (Math.PI * 2 * i) / 12;
            const speed = 60 + Math.random() * 110;
            state.particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 0.45,
                color
            });
        }
    };

    const startGame = () => {
        state.running = true;
        state.score = 0;
        state.lives = 3;
        state.speedMultiplier = 1;
        state.spawnTimer = 0;
        state.items = [];
        state.particles = [];
        state.paddle.x = canvas.width / 2 - state.paddle.w / 2;
        state.lastTime = performance.now();
        updateHud();
        overlay.classList.add("hidden");
        requestAnimationFrame(loop);
    };

    const endGame = () => {
        state.running = false;
        if (state.score > bestScore) {
            bestScore = state.score;
            localStorage.setItem(STORAGE_KEY, String(bestScore));
        }
        updateHud();
        overlayTitle.textContent = "Rendszerleállás • Játék vége";
        overlayDesc.textContent = `Elért pontszámod: ${state.score} pont. Próbáld meg megdönteni a ${bestScore} pontos rekordot!`;
        startBtn.textContent = "Újraindítás";
        overlay.classList.remove("hidden");
    };

    const drawPaddle = () => {
        const p = state.paddle;
        ctx.save();
        ctx.fillStyle = "#0b3024";
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 2;
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.strokeRect(p.x, p.y, p.w, p.h);

        ctx.fillStyle = "#e6243b";
        ctx.fillRect(p.x + 8, p.y + 4, p.w - 16, 4);

        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(p.x + p.w / 2 - 6, p.y - 4, 12, 4);
        ctx.restore();
    };

    const drawItem = (item) => {
        ctx.save();
        if (item.type === "gift") {
            ctx.fillStyle = "#e6243b";
            ctx.fillRect(item.x, item.y, item.size, item.size);
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 1.5;
            ctx.strokeRect(item.x, item.y, item.size, item.size);
            ctx.fillStyle = "#fbbf24";
            ctx.fillRect(item.x + item.size / 2 - 2, item.y, 4, item.size);
            ctx.fillRect(item.x, item.y + item.size / 2 - 2, item.size, 4);
        } else if (item.type === "chip") {
            ctx.fillStyle = "#0b3024";
            ctx.strokeStyle = "#fbbf24";
            ctx.lineWidth = 2;
            ctx.fillRect(item.x, item.y, item.size, item.size);
            ctx.strokeRect(item.x, item.y, item.size, item.size);
            ctx.fillStyle = "#fbbf24";
            ctx.font = "bold 10px 'JetBrains Mono', monospace";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("<>", item.x + item.size / 2, item.y + item.size / 2 + 1);
        } else {
            const cx = item.x + item.size / 2;
            const cy = item.y + item.size / 2;
            ctx.beginPath();
            ctx.moveTo(cx, item.y);
            ctx.lineTo(item.x + item.size, cy);
            ctx.lineTo(cx, item.y + item.size);
            ctx.lineTo(item.x, cy);
            ctx.closePath();
            ctx.fillStyle = "rgba(230, 36, 59, 0.25)";
            ctx.fill();
            ctx.strokeStyle = "#ff4d63";
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = "#ffffff";
            ctx.font = "bold 11px 'JetBrains Mono', monospace";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("!", cx, cy + 1);
        }
        ctx.restore();
    };

    const drawParticles = (dt) => {
        for (let i = state.particles.length - 1; i >= 0; i--) {
            const pt = state.particles[i];
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            pt.life -= dt;
            if (pt.life <= 0) {
                state.particles.splice(i, 1);
                continue;
            }
            ctx.save();
            ctx.globalAlpha = pt.life / 0.45;
            ctx.fillStyle = pt.color;
            ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
            ctx.restore();
        }
    };

    const loop = (now) => {
        if (!state.running) return;
        const dt = Math.min(0.05, (now - state.lastTime) / 1000);
        state.lastTime = now;

        if (state.keys.left) {
            state.paddle.x -= state.paddle.speed * dt;
        }
        if (state.keys.right) {
            state.paddle.x += state.paddle.speed * dt;
        }
        state.paddle.x = Math.max(8, Math.min(canvas.width - state.paddle.w - 8, state.paddle.x));

        state.speedMultiplier = 1 + Math.min(1.4, state.score / 300);
        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
            spawnItem();
            state.spawnTimer = Math.max(0.32, 0.85 / state.speedMultiplier);
        }

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        for (let i = state.items.length - 1; i >= 0; i--) {
            const item = state.items[i];
            item.y += item.vy * dt;

            const p = state.paddle;
            const hit =
                item.x < p.x + p.w &&
                item.x + item.size > p.x &&
                item.y + item.size >= p.y &&
                item.y <= p.y + p.h;

            if (hit) {
                if (item.type === "gift") {
                    state.score += 10;
                    createBurst(item.x + item.size / 2, p.y, "#fbbf24");
                } else if (item.type === "chip") {
                    state.score += 25;
                    createBurst(item.x + item.size / 2, p.y, "#22c55e");
                } else {
                    state.lives -= 1;
                    createBurst(item.x + item.size / 2, p.y, "#ff4d63");
                }
                if (state.score > bestScore) {
                    bestScore = state.score;
                    localStorage.setItem(STORAGE_KEY, String(bestScore));
                }
                updateHud();
                state.items.splice(i, 1);

                if (state.lives <= 0) {
                    endGame();
                    return;
                }
                continue;
            }

            if (item.y > canvas.height) {
                state.items.splice(i, 1);
                continue;
            }

            drawItem(item);
        }

        drawPaddle();
        drawParticles(dt);
        requestAnimationFrame(loop);
    };

    const setPointerX = (clientX) => {
        if (!state.running) return;
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const posX = (clientX - rect.left) * scaleX;
        state.paddle.x = Math.max(8, Math.min(canvas.width - state.paddle.w - 8, posX - state.paddle.w / 2));
    };

    canvas.addEventListener("mousemove", (e) => setPointerX(e.clientX));
    canvas.addEventListener("touchmove", (e) => {
        if (e.touches.length > 0) {
            setPointerX(e.touches[0].clientX);
        }
    }, { passive: true });

    window.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
            state.keys.left = true;
        }
        if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
            state.keys.right = true;
        }
    });

    window.addEventListener("keyup", (e) => {
        if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
            state.keys.left = false;
        }
        if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
            state.keys.right = false;
        }
    });

    const bindHold = (btn, dir) => {
        btn.addEventListener("mousedown", () => { state.keys[dir] = true; });
        btn.addEventListener("mouseup", () => { state.keys[dir] = false; });
        btn.addEventListener("mouseleave", () => { state.keys[dir] = false; });
        btn.addEventListener("touchstart", (e) => {
            e.preventDefault();
            state.keys[dir] = true;
        });
        btn.addEventListener("touchend", () => { state.keys[dir] = false; });
    };

    bindHold(btnLeft, "left");
    bindHold(btnRight, "right");
    startBtn.addEventListener("click", startGame);

    updateHud();
    drawPaddle();
});