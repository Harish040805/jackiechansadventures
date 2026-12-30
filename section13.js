/* Section 13 Authorized Zones + Shadow Khan health.
   Load after jackiechansadventuresjs.js and before multiplayer.js */
const SZ_EVERY = 15500;   // 10 m (1 m = 1550 px)
const SZ_LEN = 1550;      // 1 m
const SZ_WARN = 400;      // "Ends Here" shows this many px before the exit

const zoneAt = x => {
    const k = Math.floor(x / SZ_EVERY);
    return k >= 1 && x - k * SZ_EVERY < SZ_LEN ? k : 0;
};
// left edge of the first zone that is on screen or ahead
const nextZoneX = () => Math.max(1, Math.ceil((camX - SZ_LEN) / SZ_EVERY)) * SZ_EVERY;

/* ---- no new enemies ---- */
const baseSpawnTick = spawnTick;
spawnTick = function () {
    if (aliveChars().some(c => zoneAt(c.x))) {
        nextSpawnAt = Math.max(nextSpawnAt, Date.now() + 1000);
        return;
    }
    baseSpawnTick();
};
const baseSpawnE = spawnE;
spawnE = function (owner) {
    const count = ems.length, sparks = particles.length;
    baseSpawnE(owner);
    if (ems.length > count && zoneAt(ems[ems.length - 1].x)) {
        ems.pop();                 // would have appeared inside a zone
        particles.length = sparks;
    }
};

/* ---- Shadow Khan damage (bats still die as before) ---- */
function damageKhan(j, amount, color, sparks = 14) {
    const e = ems[j];
    if (!e.fly) {
        e.hp = (e.hp ?? 100) - amount;
        if (e.hp > 0) {
            if (amount > 5) addSparks(e.x, enemyCY(e), color, 5);
            return false;
        }
    }
    registerKill(e, enemyCY(e), color, sparks);
    ems.splice(j, 1);
    return true;
}
const baseDrawWind = drawWind;
drawWind = function () {
    ctx.save();
    for (const e of ems) {
        if (e.fly || (e.rise ?? 1) < 1) continue;
        const v = Math.max(0, Math.min(100, e.hp ?? 100));
        const x = e.x - camX - 16, y = canvas.height - e.y - 74;
        ctx.fillStyle = '#222';
        ctx.fillRect(x - 1, y - 1, 34, 6);
        ctx.fillStyle = '#eee';
        ctx.fillRect(x, y, 32, 4);
        ctx.fillStyle = v > 50 ? '#2ed573' : v > 20 ? '#e1b12c' : '#e84118';
        ctx.fillRect(x, y, 32 * v / 100, 4);
    }
    ctx.restore();
    baseDrawWind();
};

/* ---- lime ground at 50% opacity ---- */
const LIME = 'rgba(0, 255, 0, 0.5)';
const szGround = document.createElement('div');
szGround.style.cssText = `position:absolute;left:0;width:${SZ_LEN}px;z-index:2;pointer-events:none;background:${LIME};`;
grdEl.after(szGround);

const baseDrawTerrain = drawTerrain;
drawTerrain = function () {        // tints hills inside the zone
    baseDrawTerrain();
    const a = nextZoneX(), b = a + SZ_LEN, H = canvas.height;
    if (a > camX + canvas.width) return;
    ctx.save();
    ctx.fillStyle = LIME;
    ctx.beginPath();
    ctx.moveTo(a, H);
    for (let x = a; x < b; x += 4) ctx.lineTo(x, H - groundH(x));
    ctx.lineTo(b, H - groundH(b));
    ctx.lineTo(b, H);
    ctx.fill();
    ctx.restore();
};

/* ---- messages ---- */
const szBanner = document.createElement('div');
szBanner.style.cssText = 'position:absolute;top:135px;left:50%;transform:translateX(-50%);z-index:60;pointer-events:none;white-space:nowrap;font-size:22px;font-weight:bold;color:#32ff32;background:rgba(0,0,0,.8);border:2px solid #32ff32;border-radius:8px;padding:6px 22px;display:none;';
g.appendChild(szBanner);
let szLast = '', szTimer = null;

(function szLoop() {
    const coop = document.body.classList.contains('coop');
    const left = nextZoneX() - camX;
    szGround.style.display = left < window.innerWidth ? 'block' : 'none';
    szGround.style.bottom = coop ? '0px' : '60px';
    szGround.style.height = coop ? '100px' : '40px';
    szGround.style.transform = `translate3d(${left}px,0,0)`;

    const me = isGuest ? character2 : character;
    const k = zoneAt(me.x);
    if (k && gameStarted && !introOpen && !isGameOver) {
        const ending = me.x - k * SZ_EVERY >= SZ_LEN - SZ_WARN;
        const key = k + (ending ? 'end' : 'start');
        if (key !== szLast) {
            szLast = key;
            szBanner.textContent = `Section 13 Authorized Zone ${ending ? 'Ends' : 'Starts'} Here`;
            szBanner.style.display = 'block';
            clearTimeout(szTimer);
            szTimer = setTimeout(() => { szBanner.style.display = 'none'; }, 2000);
        }
    }
    requestAnimationFrame(szLoop);
})();
