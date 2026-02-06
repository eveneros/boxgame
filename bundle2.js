var _ = window,
    raf = (function () {
        return _.requestAnimationFrame ||
            _.webkitRequestAnimationFrame ||
            _.mozRequestAnimationFrame ||
            function (c) {
                to(c, 1000 / 60);
            };
    })(),
    M = Math,
    abs = M.abs,
    min = M.min,
    max = M.max,
    to = setTimeout;

function rd(a, b) {
    if (!b) {
        b = a;
        a = 0;
    }
    return M.random() * (b - a) + a;
};

function rp(a) {
    return a[~~rd(a.length)];
}

function xt(o, x) {
    var r = {};

    // Copying
    for (var i in o) {
        r[i] = o[i];
    }

    // Overriding
    for (var i in x) {
        r[i] = x[i];
    }

    return r;
}

// Shortcuts
var p = CanvasRenderingContext2D.prototype;
p.fr = p.fillRect;
p.sv = p.save;
p.rs = p.restore;
p.tr = p.translate;
p.lt = p.lineTo;
p.mt = p.moveTo;
p.sc = p.scale;
p.bp = p.beginPath;
p.clg = p.createLinearGradient;
p.rt = p.rotate;
p.ft = p.fillText;

p.alpha = function (x) {
    this.globalAlpha = x;
};

p.fs = function (p) {
    this.fillStyle = P.inverted ? invert(p) : p;
};

p.di = function (i, x, y) {
    if (P.inverted) arguments[0] = invert(arguments[0]);
    this.drawImage.apply(this, arguments);
};

// Adding all these functions to the global scope
for (var i in p) {
    _[i] = (function (f) {
        return function () {
            c[f].apply(c, arguments);
        }
    })(i);
}

var colorCache = {};

function invert(c) {
    if (c.inverted) {
        // It's a pattern or image
        return c.inverted;
    }

    if (c.length) {
        // It's a color
        if (!colorCache[c]) {
            if (c.charAt(0) === '#') {
                var v = c.substring(1);
                if (v.length == 3) v = v.charAt(0) + '0' + v.charAt(1) + '0' + v.charAt(2) + '0';
                v = parseInt(v, 16);

                colorCache[c] = '#' + ("000000" + (v ^ 0xffffff).toString(16)).slice(-6);
            }
        }
        return colorCache[c] || c;
    }

    // Can't invert that shit
    return c;
};

function cache(w, h, rr, t, i) {
    var c = document.createElement('canvas'),
        r = c.getContext('2d');
    c.width = c.w = w;
    c.height = c.h = h;

    rr(c, r, w, h);

    if (i) {
        P.inverted = true;
        c.inverted = cache(w, h, rr, 0, false);
        P.inverted = false;
    }

    if (t === 'pattern') {
        var p = r.createPattern(c, 'repeat');
        p.width = w;
        p.height = h;
        if (i) {
            p.inverted = r.createPattern(c.inverted, 'repeat');
            p.inverted.width = w;
            p.inverted.height = h;
        }
        return p;
    }

    return c;
};

function Home(g) {
    Menu.call(this);

    var h = this;
    this.buttons.push(new Button(playButton, (P.w - playButton.width) / 2, 0, function () {
        G.prepareWorld();
        h.out(G.play.bind(G));
    }));

    this.titleY = 200;
    Easing.tween(this, 'titleY', -100, this.titleY, .5, 0, easeOutBack);

    var d = .5,
        y = 500; // Posición inicial para el botón
    this.buttons.forEach(function (b) {
        b.y = y;
        Easing.tween(b, 'y', b.y + 600, b.y, 1, d, easeOutBack);
        d += .5;
        y += 150;
    });

    Easing.tween(this, 'bestY', P.h, 860, 1, d, easeOutBack);
}

Home.prototype = xt(Menu.prototype, {
    cycle: function (e) {
        Menu.prototype.cycle.call(this, e);

        alpha(this.alpha);
        // Dibujar título
        di(title, (P.w - title.width) / 2, this.titleY);

        // Dibujar mejor puntuación
        var hsString = G.highscore ? ('MEJOR: ' + G.highscore) : '';
        drawText(c, hsString, 'white', (P.w - textWidth(hsString, .5)) / 2, this.bestY, .5, false);

        alpha(1);
    }
});

// En la función End, actualizar los textos:
End.prototype = xt(Menu.prototype, {
    cycle: function (e) {
        Menu.prototype.cycle.call(this, e);

        alpha(this.alpha);
        di(gameover, (P.w - gameover.width) / 2, 200);

        var s = this.score + '';
        drawText(c, s, 'white', (P.w - textWidth(s)) / 2, 300, 1, false);

        s = 'MEJOR: ' + G.highscore;
        drawText(c, s, 'white', (P.w - textWidth(s, .5)) / 2, 400, .5, false);

        alpha(1);
    }
});

function noop() { };

function limit(x, a, b) {
    return max(a, min(b, x));
};

function shuffle(o) {
    for (var j, x, i = o.length; i; j = ~~(rd(1) * i), x = o[--i], o[i] = o[j], o[j] = x);
    return o;
};

// Vibration api
navigator.vibrate = (function () {
    return navigator.vibrate
        || navigator.mozVibrate
        || navigator.webkitVibrate
        || noop;
})();

var P = {
    w: 640,
    h: 920,
    g: 800,
    waterOffset: 100,
    currentTheme: 'day',
    difficultyLevel: 1,
    gameTime: 0
};

function Game() {
    G = this;

    G.highscore = parseInt(localStorage['hs']) || 0;

    G.resolution = 1;
    G.curPos = [];

    G.can = document.querySelector('canvas');
    with (G.can) {
        width = P.w;
        height = P.h;
    }

    G.ctx = window.c = G.can.getContext('2d');

    G.newWorld();
    //G.choice();//habilitar para mostrar botones de seleccion de color
    G.home();
    wld.scenario = new MenuScenario();

    // Resizing
    G.resize();
    addEventListener('resize', G.resize, false);

    with (document.body) {
        addEventListener('touc' + 'hstart', G.touchStart.bind(G), false);
        addEventListener('touc' + 'hmove', G.touchMove.bind(G), false);
        addEventListener('touc' + 'hend', G.touchEnd.bind(G), false);
        addEventListener('mous' + 'edown', G.mouseDown.bind(G), false);
        addEventListener('mous' + 'emove', G.mouseMove.bind(G), false);
        addEventListener('mous' + 'eup', G.mouseUp.bind(G), false);
    }
    addEventListener('keydown', G.keyDown.bind(G), false);
    addEventListener('keyup', G.keyUp.bind(G), false);

    // Loop
    G.frameCount = 0;
    G.lastFrame = G.frameCountStart = Date.now();
    raf(function () {
        G.cycle();
        raf(arguments.callee);
    });

    //G.elapsedList = [];

    var displayablePixels = _.innerWidth * _.innerHeight * _.devicePixelRatio,
        gamePixels = P.w * P.h,
        ratio = displayablePixels / gamePixels;

    if (ratio < .5) {
        G.setResolution(ratio * 2);
    }
    //sound effects
    prepare('die', [
        [3, , 0.0246, , 0.2645, 0.29, , -0.568, , , , , , , , , , , 1, , , 0.0072, , 0.5]
    ]);
    prepare('jump', [
        [0, , 0.1336, , 0.1006, 0.3814, , 0.2867, , , , , , 0.1429, , , , , 0.7082, , , , , 0.5]
    ]);
    prepare('boxland', [
        [3, , 0.0635, 0.13, 0.22, 0.14, 0.05, , 0.02, , , , , , , 0.28, , 0.04, 0.49, 0.04, , , , 0.25],
        [3, , 0.1733, 0.96, 0.06, 0.2304, , -0.3608, , , , , , , , , , , 1, , , , , 0.25],
        [3, , 0.09, 0.7003, 0.23, 0.0844, , 0.227, , , , , , , , 0.7108, , , 1, , , , , 0.25]
    ]);
    prepare('heroland', [
        [3, , 0.0118, 0.03, 0.1681, 0.565, , -0.2343, , , , 0.26, 0.6855, , , , , , 1, , , , , 0.2]
    ]);
    prepare('button', [
        [0, 0.1696, 0.5004, 0.2598, 0.3914, 0.7047, , 0.0141, -0.0005, , , 0.6608, -0.8497, -0.1484, -0.0163, 0.5521, 0.2529, -0.5832, 0.6323, -0.595, 0.9155, 0.2821, -0.0615, 0.26]
    ]);
    prepare('test', [
        [, 0.5, , 0.2098, , 0.1569, 0.3, 0.3677, , 0.2937, , , , , , , , , , , 0.2912, , , , , 0.4261, , , 0.1431, , , , 1]
    ])
    prepare('gameover', [
        [2, 0.18, 0.24, , 0.54, 0.34, , , , 1, 0.31, , , , 0.8522, , , , 0.23, , , , , 0.49]
    ]);
};

Game.prototype = {
    home: function () {
        G.menu = new Home(G);
    },
    prepareWorld: function () {
        if (G.world.hero.dead) {
            G.newWorld();
        }
    },
    play: function (t) {
        G.menu = null;
        if (G.world.hero.dead) {
            G.newWorld();
        }
        G.world.scenario = new TutorialScenario();
    },
    lost: function () {
        var s = G.world.score;

        G.highscore = M.max(s, G.highscore);
        localStorage['hs'] = G.highscore;

        G.lastScore = s;

        to(function () {
            wld.scenario = null;
            G.menu = new End(s);
        }, 1000);
    },
    cycle: function () {
        sv();
        sc(G.resolution, G.resolution);

        var n = Date.now(),
            e = (n - G.lastFrame) / 1000;

        e = M.min(e, 1 / 30);
        G.lastFrame = n;

        G.frameCount++;
        if (G.frameCount === 100) {
            var totalTime = Date.now() - G.frameCountStart,
                fps = G.frameCount / (totalTime / 1000);
            if (fps < 30 && !navigator.userAgent.match(/Android/i)) {
                G.setResolution(G.resolution * .6);
            }
        }

        G.world.cycle(e);
        if (G.menu) {
            G.menu.cycle(e);
        }

        Easing.cycle(e);

        rs();
    },
    newWorld: function () {
        G.world = new World();
    },
    resize: function () {
        to(function () {
            var maxWidth = innerWidth,
                maxHeight = innerHeight,

                availableRatio = maxWidth / maxHeight,
                baseRatio = P.w / P.h,
                ratioDifference = abs(availableRatio - baseRatio),
                width,
                height,
                s = document.getElementById('canvascontainer').style;

            if (availableRatio <= baseRatio) {
                width = maxWidth;
                height = width / baseRatio;
            } else {
                height = maxHeight;
                width = height * baseRatio;
            }

            s.width = width + 'px';
            s.height = height + 'px';
        }, 100);
    },
    pos: function (e) {
        var rect = G.can.getBoundingClientRect(),
            pos = [];

        e = e.touches || [e];

        for (var i = 0; i < e.length; i++) {
            pos.push({
                x: (e[i].clientX - rect.left) / (rect.width / P.w),
                y: (e[i].clientY - rect.top) / (rect.height / P.h)
            })
        }

        return pos;
    },
    touchStart: function (e, m) {
        e.preventDefault();
        G.touch = G.touch || !m;
        var p = G.pos(e);
        G.curPos = p;

        scrollTo(0, 1);

        if (G.menu) return;

        G.world.touchStart();
    },
    touchMove: function (e) {
        e.preventDefault();
        if (G.curPos) {
            G.curPos = G.pos(e);

            if (G.menu) return;
            G.world.touchMove();
        }
    },
    touchEnd: function (e) {
        e.preventDefault();

        var p = G.curPos[0];
        G.curPos = G.pos(e);

        if (G.menu) {
            G.menu.click(p.x, p.y);
        } else {
            G.world.touchEnd();
        }
    },
    keyDown: function (e) {
        if (e.keyCode == 32 || e.keyCode == 40 || e.keyCode == 38) e.preventDefault();
        if (G.menu) return;
        G.world.keyDown(e.keyCode);
    },
    keyUp: function (e) {
        if (G.menu) return;
        G.world.keyUp(e.keyCode);
    },
    mouseDown: function (e) {
        if (!G.touch) {
            G.touchStart(e, true);
        }
    },
    mouseMove: function (e) {
        if (!G.touch) {
            G.touchMove(e);
        }
    },
    mouseUp: function (e) {
        if (!G.touch) {
            G.touchEnd(e);
        }
    },
    setResolution: function (r) {
        G.can.width = P.w * r;
        G.can.height = P.h * r;

        G.resolution = r;
    }
};

// Function to update theme based on game time and difficulty
function updateTheme() {
    P.gameTime += 1;

    // Change theme based on game time
    if (P.gameTime < 30) {
        P.currentTheme = 'day';
    } else if (P.gameTime < 60) {
        P.currentTheme = 'dusk';
    } else if (P.gameTime < 90) {
        P.currentTheme = 'night';
    } else if (P.gameTime < 120) {
        P.currentTheme = 'fog';
    } else {
        P.currentTheme = 'snow';
    }

    // Update difficulty based on game time
    P.difficultyLevel = Math.floor(P.gameTime / 30) + 1;
}

function World() {
    wld = this;

    this.score = 0;

    this.waterY = P.h - P.waterOffset;
    this.waterSpeed = 0;
    this.flooding = false;
    this.camY = -400;
    this.nextThunder = 0;

    this.boxes = [];
    this.particles = [];

    this.down = {};

    this.angle = 0;

    this.nextSort = 0;

    // Main platform
    with (this.pf = this.addBox(new Box(this, P.w - 200, 200))) {
        x = P.w / 2;
        y = P.h - this.pf.h / 2;
        fall = false;
        pushable = false;
    }

    // Hero (T-Rex)
    with (this.hero = this.addBox(new Hero(this))) {
        x = P.w / 2;
        y = 100;
        land(this.pf);
    }

    this.drops = [];
    for (var i = 0; i < 10; i++) {
        this.drops.push({
            x: rd(P.w),
            y: rd(P.h)
        });
    }

    this.t = 0;
};

World.prototype = {
    getHeightMap: function (divs) {
        var map = [],
            me = this;
        for (var i = 0; i < divs; i++) {
            map.push(null);
        }
        this.boxes.forEach(function (b) {
            var ind,
                leftX, leftInd,
                rightX, rightInd;
            if (b !== me.hero) {
                leftInd = ~~(b.leftX() * map.length / P.w);
                rightInd = ~~(b.rightX() * map.length / P.w);

                for (ind = leftInd; ind <= rightInd; ind++) {
                    map[ind] = min(map[ind] || me.pf.topY(), b.topY());
                }
            }
        });
        return map;
    },
    highestBox: function (x, y) {
        var r = null;
        this.boxes.forEach(function (b) {
            if (b !== wld.hero && b.topY() > y && (!r || b.topY() < r.topY())) {
                if (abs(x - b.x) < b.w / 2) {
                    r = b;
                }
            }
        });
        return r;
    },
    idealSpawnX: function (w) {
        // Finding the lowest height
        var divs = ~~(P.w / w),
            map = this.getHeightMap(divs),
            ind = 0;
        for (var i = 1; i < divs; i++) {
            if (map[i] !== null && map[i] > map[ind]) {
                ind = i;
            }
        }

        // Creating an array of possible indexes (indexes at which the difference with the lowest height is small enough)
        var maxY = map[ind],
            diff,
            inds = [];
        for (var i = 0; i < divs; i++) {
            diff = abs(map[i] - maxY);
            if (diff < 150) {
                inds.push(i);
            }
        }

        ind = rp(inds);

        return limit(ind * P.w / divs + w / 2, this.pf.x - this.pf.w / 2, this.pf.x + this.pf.w / 2)
            + rd(-P.w / divs, P.w / divs) / 2;
    },
    resetDrop: function (d) {
        d.y = rd(-400, -100);
    },
    spawnBox: function (x, y, d) {
        d = d || rp([{
            w: 60,
            h: 60
        }, {
            w: 90,
            h: 60
        }, {
            w: 90,
            h: 90
        }, {
            w: 40,
            h: 90
        }]);

        var b = new Box(this, d.w, d.h);
        b.x = x || this.idealSpawnX(d.w);
        b.y = y || this.camY - 100;
        this.boxes.push(b);

        return b;
    },
    addBox: function (b) {
        this.boxes.push(b);
        return b;
    },
    removeBox: function (b) {
        var i = this.boxes.indexOf(b);
        if (i >= 0) this.boxes.splice(i, 1);
        b.exists = false;
    },
    balance: function () {
        var l = 0,
            r = 0;
        this.boxes.forEach(function (b) {
            if (b !== wld.hero && b !== wld.pf && b.liesOn) {
                if (b.x < P.w / 2) l++;
                else r++;
            }
        });
        return r - l;
    },
    cycle: function (e) {
        this.t += e;

        // Update theme
        updateTheme();

        if (!this.hero.dead)
            this.waterY -= e * this.waterSpeed * (this.flooding ? 5 : 1);

        if ((this.nextSort -= e) <= 0) {
            this.sortBoxes();
            this.nextSort = 2;
        }

        if ((this.nextThunder -= e) <= 0) {
            this.thunder();
            this.nextThunder = 15;
        }

        if (this.angle !== 0) {
            this.boxes.forEach(function (b) {
                if (b !== wld.hero && b !== wld.pf) {
                    b.setVX(wld.angle / (Math.PI / 32) * 20);
                }
            });
        }

        if (this.scenario) {
            this.scenario.cycle(e);
        }

        // Handling camera
        var rightY = this.hero.y - P.h * .6;
        var diff = rightY - this.camY;
        if (!this.hero.dead && !G.menu) {
            var s = max(10, abs(diff) * .5);

            diff = limit(diff, -s * e, s * e);

            this.camY += diff;
            this.camY = min(this.camY, this.waterY + P.waterOffset - P.h);
        }

        // Background with different themes
        this.renderBackground();

        // show Score on background
        if (!G.menu && this.score > 0) {
            var s = this.score.toString();
            var w = textWidth(s);
            alpha(.7);
            drawText(c, s, P.inverted ? '#8904b1' : 'white', (P.w - w) / 2, 200);
            alpha(1);
        }

        sv();
        tr(0, -~~this.camY);

        if (this.shake) {
            tr(~~rd(-8, 8), ~~rd(-8, 8));
        }

        sv();
        tr(0, ~~max(this.waterY + P.waterOffset, this.camY + P.h) - waterHalo.height);
        fs(lavaHalo);
        fr(0, 0, P.w, lavaHalo.height);
        rs();

        this.lava(this.t * 50, this.waterY - 20);

        // Let's apply some rotation to it
        sv();
        tr(P.w / 2, P.h / 2);
        rt(this.angle);
        tr(-P.w / 2, -P.h / 2);

        var bs = this.boxes.slice(0);
        for (var i in bs) {
            bs[i].cycle(e);
        }

        for (var i in this.particles) {
            this.particles[i].render();
        }
        rs();

        this.lava(-this.t * 50, this.waterY);
        this.lava(this.t * 50, this.waterY + 20);

        rs();

        // Rain/Snow based on theme
        this.renderWeather();

        // Controls
        if (G.touch && !G.menu && !this.hero.dead && this.hero.controllable) {
            alpha(this.hero.walkDir == -1 ? 1 : .5);
            di(larrow, 60, P.h - 100);

            alpha(this.hero.walkDir == 1 ? 1 : .5);
            di(rarrow, P.w - 60 - rarrow.width, P.h - 100);

            alpha(this.hero.vY < 0 ? 1 : .5);
            di(jump, (P.w - jump.width) / 2, P.h - 100);

            alpha(1);
        }
    },
    renderBackground: function () {
        // Render different backgrounds based on theme
        switch (P.currentTheme) {
            case 'day':
                fs('#87CEEB'); // Sky blue
                fr(0, 0, P.w, P.h);
                // Sun
                fs('#FFD700');
                bp();
                arc(100, 100, 50, 0, M.PI * 2);
                fill();
                break;

            case 'dusk':
                // Orange/purple gradient
                var gradient = clg(0, 0, 0, P.h);
                gradient.addColorStop(0, '#FF4500');
                gradient.addColorStop(1, '#4B0082');
                fs(gradient);
                fr(0, 0, P.w, P.h);
                break;

            case 'night':
                fs('#0A0A2A'); // Dark blue
                fr(0, 0, P.w, P.h);
                // Stars
                fs('white');
                for (var i = 0; i < 100; i++) {
                    alpha(rd(0.3, 1));
                    fr(rd(P.w), rd(P.h), 2, 2);
                }
                alpha(1);
                // Moon
                fs('#F0F0F0');
                bp();
                arc(P.w - 100, 100, 40, 0, M.PI * 2);
                fill();
                break;

            case 'fog':
                fs('#7F7F7F'); // Gray
                fr(0, 0, P.w, P.h);
                // Fog effect
                fs('rgba(255, 255, 255, 0.3)');
                for (var i = 0; i < 20; i++) {
                    bp();
                    arc(rd(P.w), rd(P.h), rd(50, 150), 0, M.PI * 2);
                    fill();
                }
                break;

            case 'snow':
                fs('#E0F7FF'); // Light blue
                fr(0, 0, P.w, P.h);
                // Snow clouds
                fs('rgba(255, 255, 255, 0.8)');
                for (var i = 0; i < 5; i++) {
                    bp();
                    arc(rd(P.w), rd(100, 200), rd(50, 100), 0, M.PI * 2);
                    fill();
                }
                break;
        }
    },
    renderWeather: function () {
        sv();
        tr(P.w / 2, P.h / 2);
        rt(-M.PI / 64);
        tr(-P.w / 2, -P.h / 2);

        switch (P.currentTheme) {
            case 'snow':
                fs('white');
                alpha(0.8);
                for (var i = 0; i < this.drops.length; i++) {
                    this.drops[i].y += e * 800;
                    if (this.drops[i].y > P.h) {
                        this.drops[i].x = rd(P.w);
                        this.drops[i].y = rd(-600, -100);
                    }
                    fr(this.drops[i].x, this.drops[i].y, 4, 4);
                }
                break;

            case 'fog':
                fs('rgba(255, 255, 255, 0.3)');
                alpha(0.5);
                for (var i = 0; i < this.drops.length; i++) {
                    this.drops[i].y += e * 200;
                    if (this.drops[i].y > P.h) {
                        this.drops[i].x = rd(P.w);
                        this.drops[i].y = rd(-600, -100);
                    }
                    fr(this.drops[i].x, this.drops[i].y, rd(10, 30), rd(5, 15));
                }
                break;

            default:
                fs('#FF4500'); // Lava color for rain
                alpha(this.flooding ? 1 : .5);
                for (var i = 0; i < this.drops.length; i++) {
                    this.drops[i].y += e * (this.flooding ? 2000 : 1000);
                    if (this.drops[i].y > P.h) {
                        this.drops[i].x = rd(P.w);
                        this.drops[i].y = rd(-600, -100);
                    }
                    fr(this.drops[i].x, this.drops[i].y, 2, 40);
                }
        }

        rs();
        alpha(1);
    },
    lava: function (x, y) {
        y = ~~y;

        sv();
        tr(x, y);
        alpha(.5);

        // Waves pattern
        fs(lava);
        fr(-x, 0, P.w, lava.height);

        // Calculating remaining space that needs to be filled
        var sy = ~~(lava.height + y - this.camY);

        // Filling the bottom with lava color
        fs('#FF4500');
        fr(-x, lava.height, P.w, P.h - sy);

        rs();
    },
    touchStart: function (x, y) {
        wld.evalTouchMovement();
    },
    touchMove: noop,
    touchEnd: function () {
        wld.evalTouchMovement();
    },
    keyUp: function (k) {
        wld.down[k] = 0;
        wld.evalKeyboardMovement();
    },
    keyDown: function (k) {
        wld.down[k] = true;

        if (k == 38 || k == 87) {
            wld.hero.jump();
        }
        wld.evalKeyboardMovement();
    },
    evalKeyboardMovement: function () {
        var wd = 0;
        if (wld.down[37] || wld.down[65]) {
            wd = -1;
        }
        if (wld.down[39] || wld.down[68]) {
            wd = 1;
        }
        wld.hero.setWalkDir(wd);
    },
    evalTouchMovement: function (x) {
        if (!G.touch) return;
        var wd = 0;
        G.curPos.forEach(function (t) {
            if (t.x < P.w / 3) {
                wd = -1;
            } else if (t.x > P.w * 2 / 3) {
                wd = 1;
            } else {
                wld.hero.jump();
            }
        });
        wld.hero.setWalkDir(wd);
    },
    quake: function () {
        var shake = function () {
            wld.boxes.forEach(function (b) {
                if (b !== wld.pf && b !== wld.hero) {
                    b.vX = rd(-100, 100);
                }
            });
        };

        wld.hero.say('Terremoto!!!');

        to(function () {
            wld.shake = true;
        }, 2000);
        for (var t = 2; t < 5; t += .2) {
            to(shake, t * 1000);
        }
        to(function () {
            wld.shake = false;
            wld.hero.say('Uff');
        }, t * 1000);
    },
    flood: function () {
        wld.hero.say('¡Erupción volcánica!');
        to(function () {
            wld.flooding = true;
        }, 2000);
        to(function () {
            wld.flooding = false;
            wld.hero.say('Por poquito');
        }, 8000);
    },
    boxStorm: function () {
        wld.hero.say('¡Lluvia de meteoritos!');

        var xs = [];
        for (var i = 0; i < 1; i++) {
            for (var x = 0; x < P.w; x += rd(100, 200)) {
                xs.push(x);
            }
        }

        shuffle(xs);

        for (var i = 0, t = 3; i < xs.length; i++, t += 1.2) {
            to((function (x) {
                return function () {
                    wld.spawnMeteorite(x);
                }
            })(xs[i]), t * 1000);
        }

        to(function () {
            wld.hero.say('Estuvo cerca');
        }, t * 1000 + 1000);
    },
    spawnMeteorite: function (x) {
        var meteorite = wld.spawnBox(x);
        meteorite.isMeteorite = true;
        meteorite.vY = -800; // Faster fall speed for meteorites
        return meteorite;
    },
    addParticle: function (p) {
        wld.particles.push(p);
    },
    removeParticle: function (p) {
        var ind = wld.particles.indexOf(p);
        if (ind >= 0) wld.particles.splice(ind, 1);
    },
    sortBoxes: function () {
        wld.cleanBoxes();
        wld.boxes.sort(function (a, b) {
            var da = abs(a.x - P.w / 2),
                db = abs(b.x - P.w / 2);
            if (a === wld.hero) return 1;
            if (b === wld.hero) return -1;
            return db - da;
        });
    },
    cleanBoxes: function () {
        var maxVisibleY = max(wld.camY + P.h, wld.waterY + P.waterOffset),
            i = wld.boxes.length;

        while (wld.boxes[--i]) {
            if (wld.boxes[i].topY() >= maxVisibleY) {

                // Let's block boxes lying on this one
                wld.boxes[i].over.forEach(function (b) {
                    if (b !== wld.hero) {
                        b.liesOn = null;
                        b.fall = false;
                    }
                });

                wld.boxes.splice(i, 1);
            }
        }
    },
    thunder: function () {
        // Volcano eruption effect instead of thunder
        if (P.currentTheme === 'night' || P.currentTheme === 'dusk') {
            var i = P.inverted,
                s = 200,
                show = function () {
                    fs('#FF0000');
                    fr(0, 0, P.w, P.h);
                },
                hide = function () {
                    P.inverted = i;
                    wld.renderBackground();
                };

            for (var t = 0; t < 400; t += s) {
                to(show, t);
                to(hide, t + s / 2);
            }
        }
    },
    tilt: function () {
        wld.hero.say('¡La tierra se mueve!');

        var b = wld.balance(),
            a = M.PI / 64;
        if (b < 0) a *= -1;

        Easing.tween(wld, 'angle', 0, a, 1, 1, linear, function () {
            Easing.tween(wld, 'angle', wld.angle, 0, 1, 2);
        });
    }
};

function Menu() {
    this.buttons = [];

    this.alpha = 0;
    Easing.tween(this, 'alpha', 0, 1, .5);
}

Menu.prototype = {
    cycle: function (e) {
        alpha(this.alpha);
        fs('rgba(0,0,0,.7)');
        fr(0, 0, P.w, P.h);

        for (var i in this.buttons) {
            this.buttons[i].render();
        }

        alpha(1);
    },
    click: function (x, y) {
        for (var i in this.buttons) {
            if (this.buttons[i].contains(x, y)) {
                this.buttons[i].click();
                return;
            }
        }
    },
    out: function (f) {
        Easing.tween(this, 'alpha', this.alpha, 0, .5, 0, linear, f);
    }
};

function Home(g) {
    Menu.call(this);

    var h = this, lb;
    this.buttons.push(lb = new Button(playButton, (P.w - playButton.width) / 2, 0, function () {
        G.prepareWorld();
        h.out(G.play.bind(G));
    }));

    this.titleY = 200;
    Easing.tween(this, 'titleY', -100, this.titleY, .5, 0, easeOutBack);

    var d = .5,
        y = this.buttons.length == 3 ? 400 : 500;
    this.buttons.forEach(function (b) {
        b.y = y;
        Easing.tween(b, 'y', b.y + 600, b.y, 1, d, easeOutBack);
        d += .5;
        y += 150;
    });

    Easing.tween(this, 'bestY', P.h, 860, 1, d, easeOutBack);
}

Home.prototype = xt(Menu.prototype, {
    cycle: function (e) {
        Menu.prototype.cycle.call(this, e);

        alpha(this.alpha);
        di(title, (P.w - title.width) / 2, this.titleY);

        var hsString = G.highscore ? ('mejor : ' + G.highscore) : '';
        drawText(c, hsString, 'white', (P.w - textWidth(hsString, .5)) / 2, this.bestY, .5, 1);

        alpha(1);
    }
});

function End(s) {
    Menu.call(this);

    this.score = s;

    var h = this;
    this.buttons.push(new Button(retryButton, (P.w - playButton.width) / 2, 500, function () {
        G.prepareWorld();
        h.out(G.play.bind(G));
    }));
    this.buttons.push(new Button(menuButton, (P.w - playButton.width) / 2, 660, function () {
        G.home();
    }));

    Easing.tween(this.buttons[0], 'y', this.buttons[0].y + 500, this.buttons[0].y, 1, 1, easeOutBack);
    Easing.tween(this.buttons[1], 'y', this.buttons[1].y + 500, this.buttons[1].y, 1, 1.5, easeOutBack);

    play('gameover');
}

End.prototype = xt(Menu.prototype, {
    cycle: function (e) {
        Menu.prototype.cycle.call(this, e);

        alpha(this.alpha);
        di(gameover, (P.w - gameover.width) / 2, 200);

        var s = this.score + '';
        drawText(c, s, 'white', (P.w - textWidth(s)) / 2, 300, 1, true);

        s = 'mejor: ' + G.highscore;
        drawText(c, s, 'white', (P.w - textWidth(s, .5)) / 2, 400, .5, true);

        alpha(1);
    }
});

function Box(world, w, h) {
    this.w = w;
    this.h = h;
    this.x = this.y = 0;
    this.vX = this.vY = 0;
    this.fall = true;
    this.bounces = true;
    this.pushable = true;
    this.over = [];
    this.exists = true;
    this.yOffset = 0;
    this.haloLength = 0;
    this.isMeteorite = false;

    this.sx = this.sy = 1;

    this.warningScale = 0;
    Easing.tween(this, 'warningScale', 0, 1, .3, 0, easeOutBack);
}

Box.prototype = {
    topY: function () {
        return this.y - this.h / 2;
    },
    bottomY: function () {
        return this.y + this.h / 2;
    },
    leftX: function () {
        return this.x - this.w / 2;
    },
    rightX: function () {
        return this.x + this.w / 2;
    },
    cycle: function (e) {
        var prevY = this.bottomY(),
            b,
            me = this;

        // Falling
        if (this.fall) {

            if (!this.liesOn) {
                this.y += e * this.vY;
                this.vY += e * P.g;

                if (this.vY > 0 && !this.decoration) {
                    if (this.y > P.h) {
                        wld.removeBox(this);
                    }

                    var below = this.findHighestBoxBelow(prevY);
                    if (below && this.inter(below) && this.landingCondition(below)) {
                        this.land(below);
                    }
                }
            } else {
                b = this.liesOn;
                if (abs(b.x - this.x) > (this.w + b.w) / 2
                    || abs(b.y - this.y) > (this.h + b.h) / 2 + 2
                    || !b.exists) {
                    this.free();
                }
            }
        }

        // Side movement
        if (this.vX != 0) {
            var x = this.x;

            this.x += this.vX * e;

            if (this.vX > 0) {
                this.vX = max(0, this.vX - e * 300);
            } else if (this.vX < 0) {
                this.vX = min(0, this.vX + e * 300);
            }

            // Resetting current box speed
            // This is to avoid pushing a box through another
            wld.boxes.forEach(function (b) {
                if (b !== me && b.inter(me)) {
                    // Tranferring energy
                    b.setVX(me.vX * .6);

                    // Resetting self
                    me.x = x;
                    me.vX = 0;
                }
            });
        }

        // Halo length
        var l = limit(this.vY / 1000, 0, 1) * boxHalo.height,
            diff = l - this.haloLength;
        this.haloLength += limit(diff, -500 * e, 500 * e);

        // Lava splashes
        if (prevY < wld.waterY && this.bottomY() > wld.waterY && !this.liesOn) {
            for (var i = 0; i < 20; i++) {
                var p = new Particle(rd(10, 20), '#FF4500');
                p.x = rd(this.leftX(), this.rightX());
                p.y = this.bottomY() + 50;
                wld.addParticle(p);

                var fromCenter = p.x - this.x;
                var dx = (p.x - this.x) * 2;

                Easing.tween(p, 'x', p.x, p.x + dx, .3);
                Easing.tween(p, 'y', p.y, p.y - rd(100, 200), .3);
                Easing.tween(p, 's', p.s, 0, .3, 0, linear, p.remove.bind(p));
            }
        }

        this.render();
    },
    landingCondition: function (b) {
        return true;
    },
    render: function () {
        sv();

        alpha(this.decoration ? .5 : 1);
        tr(this.x, this.y);
        sc(this.sx, this.sy);
        tr(-this.x, -this.y);

        // 3D
        var leftFromCenterX = (P.w / 2 - (this.leftX())) / (P.w / 2),
            rightFromCenterX = (P.w / 2 - (this.rightX())) / (P.w / 2),
            leftExtension = min(0, leftFromCenterX) * 20,
            rightExtension = max(0, rightFromCenterX) * 20;

        if (this.fall && this.haloLength > 20) {
            sv();
            tr(this.leftX(), this.y - this.haloLength);
            fs(boxHalo);
            fr(leftExtension, 0, this.w - leftExtension + rightExtension, abs(this.haloLength));
            rs();
        }

        // Render meteorites with different colors
        if (this.isMeteorite) {
            // Meteorite color (dark gray/black with orange glow)
            fs('#333333');
            fr(this.x - this.w / 2, this.y - this.h / 2 + this.yOffset, this.w, this.h);

            // Meteorite glow
            fs('#FF5500');
            alpha(0.7);
            fr(this.x - this.w / 4, this.y - this.h / 4 + this.yOffset, this.w / 2, this.h / 2);
            alpha(1);
        } else {
            // Regular box color
            fs('#8B4513'); // Brown for boxes
            fr(this.x - this.w / 2, this.y - this.h / 2 + this.yOffset, this.w, this.h);
        }

        // Announcement
        if (this.y < wld.camY - this.h / 2 && !this.decoration) {
            sv();
            tr(this.x, wld.camY + 100)
            sc(this.warningScale, this.warningScale);
            di(boxArrow, -boxArrow.width / 2, -boxArrow.height);
            rs();
        }

        // Rendering sides
        fs('#A0522D'); // Darker brown for box sides
        fr(this.leftX(), this.topY() + this.yOffset, leftExtension, this.h);
        fr(this.rightX(), this.topY() + this.yOffset, rightExtension, this.h);

        rs();
    },
    addOver: function (b) {
        var ind = this.over.indexOf(b);
        if (ind === -1) this.over.push(b);
    },
    removeOver: function (b) {
        var ind = this.over.indexOf(b);
        if (ind >= 0) this.over.splice(ind, 1);
    },
    free: function () {
        if (this.liesOn) {
            this.liesOn.removeOver(this);
            this.liesOn = null;
            this.vY = 0;
        }
    },
    land: function (b) {
        var v = this.vY,
            f = function (t, b, c, d) {
                var prct = (t / d);
                var f = 1 - M.pow(abs(prct * 2 - 1), 3);
                return f * c + b;
            };

        this.y = b.topY() - this.h / 2;

        if (this.vY > 100 && this.bounces) {
            Easing.tween(this, 'yOffset', 0, -this.vY / 45, .4, 0, f);
        }

        this.vY = 0;

        this.free();
        this.liesOn = b;
        b.addOver(this);

        b.squeeze(this, v);

        for (var x = this.leftX() + rd(5, 15); x < this.rightX(); x += rd(10, 25)) {
            var p = new Particle(rd(10, 20), this.isMeteorite ? '#FF5500' : '#FF4500');
            p.x = x;
            p.y = this.bottomY();
            wld.addParticle(p);

            Easing.tween(p, 'y', p.y, p.y - rd(30, 80), .3, 0, linear, p.remove.bind(p));
            Easing.tween(p, 's', p.s, 0, .3)
        }

        play(this === wld.hero ? 'heroland' : 'boxland');

        // Wiggle
        Easing.tween(this, 'sx', 1, 1.1, .2, 0, f);
        Easing.tween(this, 'sy', 1, .9, .2, 0, f);
    },
    squeeze: noop,
    isBelow: function (b) {
        // Returns true if the current box is below b
        return this.bottomY() > b.bottomY()
            && abs(b.x - this.x) < (this.w + b.w) / 2;
    },
    pushToSide: function (b, p) {
        var x = this.x,
            vX;

        // Putting b to the position closest to its theoretical one
        if (b.x > this.x) {
            b.x = this.rightX() + b.w / 2;
            if (p && this.pushable) vX = -150;
        } else {
            b.x = this.leftX() - b.w / 2;
            if (p && this.pushable) vX = 150;
        }

        vX && this.setVX(vX);
    },
    setVX: function (vX) {
        this.vX = vX;

        // Pushing boxes that are lying on the current one
        for (var i in this.over) {
            this.over[i].setVX(vX * .7);
        }
    },
    findHighestBoxBelow: function (bottomYBefore) {
        var r,
            me = this,
            by = this.bottomY();
        wld.boxes.forEach(function (h) {
            if (h.isBelow(me) && (!r || h.topY() < r.topY())) {

                r = h;
            }
        });
        return r;
    },
    inter: function (b) {
        return abs(b.x - this.x) < (this.w + b.w) / 2
            && abs(b.y - this.y) < (this.h + b.h) / 2;
    }
};

function Hero(world) {
    Box.call(this, world, 60, 100); // T-Rex is bigger
    this.dir = this.wd = 1;
    this.walkDir = this.walkT = this.vXFactor = this.pushingTimer = 0;
    this.walking = this.bounces = false;
    this.controllable = true;
};

Hero.prototype = xt(Box.prototype, {
    cycle: function (e) {
        this.prevBottomY = this.bottomY();
        this.prevTopY = this.topY();

        Box.prototype.cycle.call(this, e);

        if (!this.controllable) {
            this.walkDir = 0;
        }

        if (this.walkDir) {
            if (this.walkDir !== this.dir) {
                this.vXFactor = 0;
            } else {
                this.vXFactor = min(this.vXFactor + e * 4, 1);
            }
        } else {
            this.vXFactor = max(0, this.vXFactor - e * 4);
        }

        this.dir = this.walkDir || this.dir;
        this.x += this.dir * 400 * this.vXFactor * e; // T-Rex is faster
        this.walkT += abs(this.vXFactor) * e;
        if (!this.liesOn) this.walkT += e;
        this.walking = this.walkDir !== 0;

        this.pushingTimer -= e;
        this.sayT -= e;

        var me = this;
        wld.boxes.forEach(function (b) {
            if (me !== b && me.inter(b) && !b.decoration) {
                if (me.prevTopY > b.bottomY()) {
                    me.vY = 0;
                    me.y = b.bottomY() + me.h / 2;
                } else {
                    b.pushToSide(me, me.liesOn);
                    if (me.liesOn) me.pushingTimer = .3;
                }
            }
        });

        if (this.y > wld.waterY) {
            this.say('¡Me quemo!');
            if (this.y > wld.waterY + 50) {
                this.die();
            }
        }
    },
    landingCondition: function (b) {
        return b.topY() >= this.prevBottomY
            && b.topY() <= this.bottomY();
    },
    render: function () {
        // Speech text
        var h = heroHalo;
        di(h, this.x - h.width / 2, this.y - h.height / 2);

        sv();
        tr(this.leftX(), this.topY());

        if (this.sayT > 0) {
            fs('#fff');
            fr(this.w / 2, -5, 2, this.sayY + 59);

            c.textAlign = 'center';
            c.textBaseline = 'middle';
            c.font = '16pt Trebuchet MS';

            fs('#8B0000'); // Dark red for text 2
            ft(this.sayS, this.w / 2 + 1, this.sayY + 45);

            fs('#FFD700'); // Gold for text 1
            ft(this.sayS, this.w / 2, this.sayY + 44);
        }

        tr(this.w / 2, 0);
        sc(this.wd * this.sx, 1);
        tr(-this.w / 2, 0);

        // T-Rex Body
        fs('#228B22'); // Forest green for T-Rex body
        fr(0, 0, this.w, 80);

        // T-Rex Head
        fs('#006400'); // Dark green for head
        fr(this.w - 30, 10, 30, 40);

        // Eye
        fs('#FF0000'); // Red eye
        fr(this.w - 15, 25, 10, 10);

        // Teeth
        fs('#FFFFFF'); // White teeth
        for (var i = 0; i < 3; i++) {
            fr(this.w - 25, 40 + (i * 5), 15, 5);
        }

        // Legs
        fs('#228B22');
        var la = 8, // amplitude
            lp = .5, // period
            sl = M.sin(this.walkT * M.PI * 2 / lp) * la + la,
            lll = 30, // left leg length (T-Rex has short arms)
            rll = 30; // right leg length
        if (this.walking || !this.liesOn) {
            lll = 30 - sl;
            rll = 30 - la * 2 + sl;
        }

        // Back legs
        fr(10, 80, 15, lll);
        fr(35, 80, 15, rll);

        // Front arms (T-Rex has small arms)
        fr(5, 50, 8, 15);
        fr(47, 50, 8, 15);

        // Tail
        fs('#006400');
        bp();
        mt(0, 40);
        lt(-20, 60);
        lt(-30, 40);
        lt(-20, 20);
        fill();

        rs();
    },
    jump: function () {
        if (this.liesOn && this.controllable) {
            this.free();
            this.liesOn = false;
            this.vY = -500; // T-Rex jumps higher
            play('jump');
        }
    },
    squeeze: function () {
        this.die();
    },
    die: function () {
        wld.removeBox(this);
        this.dead = true;

        play('die');

        G.lost();

        for (var i = 0; i < 20; i++) {
            var p = new Particle(rd(2, 8), '#FF0000'); // Red blood for T-Rex
            p.x = rd(this.leftX() - 10, this.rightX() + 10);
            p.y = rd(this.topY(), this.bottomY());
            wld.addParticle(p);

            var b = wld.highestBox(p.x, p.y),
                y = b ? b.topY() : P.h + 200;

            Easing.tween(p, 'y', p.y, y, rd(.9, 1.2), 0, easeOutBounce);
            Easing.tween(p, 's', p.s, 0, 1, 3, linear, p.remove.bind(p));
        }
        for (var i = 0; i < 20; i++) {
            var p = new Particle(rd(10, 20), '#FF4500'); // Lava color particles
            p.x = rd(this.leftX() - 10, this.rightX() + 10);
            p.y = rd(this.topY(), this.bottomY());
            wld.addParticle(p);

            Easing.tween(p, 'y', p.y, p.y - rd(30, 80), .3, 0, linear, p.remove.bind(p));
            Easing.tween(p, 's', p.s, 0, .3);
        }

        wld.shake = true;
        to(function () {
            wld.shake = false;
        }, 700);
        navigator.vibrate(700);
    },
    say: function (s, d) {
        if (s != this.sayS)
            Easing.tween(this, 'sayY', 0, -80, .5, 0, easeOutBack);
        this.sayS = s;
        this.sayT = d || 3;
    },
    setWalkDir: function (d) {
        if (d !== this.walkDir && d) {
            Easing.tween(this, 'wd', this.wd, d, .1);
        }
        this.walkDir = d;
    }
});

// Font definitions remain the same...

var defs = {
    // ... (font definitions remain unchanged)
};

// ... todo el código anterior permanece igual ...

var defs = {
    a: [
        [1, 1, 1],
        [1, , 1],
        [1, 1, 1],
        [1, , 1],
        [1, , 1]
    ],
    b: [
        [1, 1, 1],
        [1, , 1],
        [1, 1,],
        [1, , 1],
        [1, 1, 1]
    ],
    c: [
        [1, 1, 1],
        [1, ,],
        [1, ,],
        [1, ,],
        [1, 1, 1]
    ],
    d: [
        [1, 1, 0],
        [1, , 1],
        [1, , 1],
        [1, , 1],
        [1, 1, 0]
    ],
    e: [
        [1, 1, 1],
        [1, ,],
        [1, 1,],
        [1, ,],
        [1, 1, 1]
    ],
    g: [
        [1, 1, 1],
        [1, ,],
        [1, ,],
        [1, , 1],
        [1, 1, 1]
    ],
    h: [
        [1, , 1],
        [1, , 1],
        [1, 1, 1],
        [1, , 1],
        [1, , 1]
    ],
    i: [
        [1, 1, 1],
        [, 1,],
        [, 1,],
        [, 1,],
        [1, 1, 1]
    ],
    j: [
        [, , 1],
        [, , 1],
        [, , 1],
        [1, , 1],
        [1, 1, 1]
    ],
    k: [
        [1, , 1],
        [1, , 1],
        [1, 1,],
        [1, , 1],
        [1, , 1]
    ],
    l: [
        [1, , 0],
        [1, ,],
        [1, ,],
        [1, ,],
        [1, 1, 1]
    ],
    m: [
        [1, , 1],
        [1, 1, 1],
        [1, , 1],
        [1, , 1],
        [1, , 1]
    ],
    n: [
        [1, 1, 1],
        [1, , 1],
        [1, , 1],
        [1, , 1],
        [1, , 1]
    ],
    o: [
        [1, 1, 1],
        [1, , 1],
        [1, , 1],
        [1, , 1],
        [1, 1, 1]
    ],
    p: [
        [1, 1, 1],
        [1, , 1],
        [1, 1, 1],
        [1, ,],
        [1, ,]
    ],
    r: [
        [1, 1, 1],
        [1, , 1],
        [1, 1,],
        [1, , 1],
        [1, , 1]
    ],
    s: [
        [1, 1, 1],
        [1, ,],
        [1, 1, 1],
        [, , 1],
        [1, 1, 1]
    ],
    t: [
        [1, 1, 1],
        [, 1,],
        [, 1,],
        [, 1,],
        [, 1,]
    ],
    u: [
        [1, , 1],
        [1, , 1],
        [1, , 1],
        [1, , 1],
        [1, 1, 1]
    ],
    v: [
        [1, , 1],
        [1, , 1],
        [1, , 1],
        [1, , 1],
        [, 1,]
    ],
    w: [
        [1, , 1, , 1],
        [1, , 1, , 1],
        [1, , 1, , 1],
        [1, , 1, , 1],
        [, 1, , 1,]
    ],
    x: [
        [1, , 1],
        [1, , 1],
        [, 1,],
        [1, , 1],
        [1, , 1]
    ],
    y: [
        [1, , 1],
        [1, , 1],
        [1, 1, 1],
        [, 1,],
        [, 1,]
    ],
    z: [
        [1, 1, 1],
        [, , 1],
        [, 1,],
        [1, ,],
        [1, 1, 1]
    ],
    '\'': [
        [1]
    ],
    '.': [
        [0],
        [0],
        [0],
        [0],
        [1]
    ],
    ' ': [
        [, 0],
        [,],
        [,],
        [,],
        [,]
    ],
    ':': [
        [0],
        [1],
        [],
        [1],
        []
    ],
    '?': [
        [1, 1, 1],
        [, , 1],
        [, 1, 1],
        [, ,],
        [, 1,]
    ],
    '!': [
        [, 1,],
        [, 1,],
        [, 1,],
        [, ,],
        [, 1,]
    ],
    '1': [
        [1, 1, 0],
        [, 1,],
        [, 1,],
        [, 1,],
        [1, 1, 1]
    ],
    '2': [
        [1, 1, 1],
        [, , 1],
        [1, 1, 1],
        [1, ,],
        [1, 1, 1]
    ],
    '3': [
        [1, 1, 1],
        [, , 1],
        [, 1, 1],
        [, , 1],
        [1, 1, 1]
    ],
    '4': [
        [1, , 0],
        [1, ,],
        [1, , 1],
        [1, 1, 1],
        [, , 1]
    ],
    '5': [
        [1, 1, 1],
        [1, ,],
        [1, 1,],
        [, , 1],
        [1, 1,]
    ],
    '6': [
        [1, 1, 1],
        [1, ,],
        [1, 1, 1],
        [1, , 1],
        [1, 1, 1]
    ],
    '7': [
        [1, 1, 1],
        [, , 1],
        [, 1,],
        [, 1,],
        [, 1,]
    ],
    '8': [
        [1, 1, 1],
        [1, , 1],
        [1, 1, 1],
        [1, , 1],
        [1, 1, 1]
    ],
    '9': [
        [1, 1, 1],
        [1, , 1],
        [1, 1, 1],
        [, , 1],
        [1, 1, 1]
    ],
    '0': [
        [1, 1, 1],
        [1, , 1],
        [1, , 1],
        [1, , 1],
        [1, 1, 1]
    ]
};

// ... código anterior ...

var Font = {};

var createFont = function (color) {
    Font[color] = {};

    for (var i in defs) {
        var d = defs[i];
        // Crear el canvas para el carácter
        Font[color][i] = cache(
            d[0].length * 10 + 10,
            d.length * 10,
            function (canvas, ctx, w, h) {
                // Establecer color de relleno
                ctx.fillStyle = color;

                // Dibujar el carácter basado en la matriz
                for (var row = 0; row < d.length; row++) {
                    for (var col = 0; col < d[row].length; col++) {
                        if (d[row][col]) {
                            ctx.fillRect(col * 10, row * 10, 10, 10);
                        }
                    }
                }
            }
        );
    }
};

createFont('white');
createFont('#8B0000'); // Changed to dark red

// Verificar que se crearon las fuentes
console.log('Fuente blanca creada:', Object.keys(Font['white'] || {}).length, 'caracteres');
console.log('Fuente roja creada:', Object.keys(Font['#8B0000'] || {}).length, 'caracteres');

var drawText = function (r, t, c, x, y, s, b) {
    s = s || 1;

    // Shadow
    if (b && Font['#8B0000']) {
        drawText(r, t, '#8B0000', x + 5, y + 5, s, false);
    }

    r.save();
    r.translate(x, y);
    r.scale(s, s);

    x = 0;
    for (var i = 0; i < t.length; i++) {
        var ch = t.charAt(i);
        // Verificar si el carácter existe en la fuente
        if (Font[c] && Font[c][ch]) {
            var img = Font[c][ch];
            r.drawImage(img, x, 0);
            x += img.width;
        } else {
            // Si no existe el carácter, usar un espacio o carácter por defecto
            console.warn('Carácter no encontrado en fuente:', ch, 'en texto:', t);
            // Saltar espacio aproximado
            x += 30; // Espacio aproximado para caracteres no definidos
        }
    }
    r.restore();
};

var textWidth = function (t, s) {
    var w = 0;
    for (var i = 0; i < t.length; i++) {
        var ch = t.charAt(i);
        var img = Font['white'] && Font['white'][ch];
        if (img) {
            w += img.width;
        } else {
            w += 30; // Ancho aproximado para caracteres no definidos
        }
    }
    return w * (s || 1);
};

// Crear botones con texto que solo use caracteres definidos
var button = function (t, st) {
    return cache(400, 120, function (c, r) {
        // Fondo del botón
        r.fillStyle = '#FF4500'; // Lava orange
        r.fillRect(0, 0, 400, 100);

        r.fillStyle = '#8B0000'; // Dark red
        r.fillRect(0, 100, c.width, 20);

        // Dibujar texto usando drawText
        var textX = (c.width - textWidth(t)) / 2;
        var textY = 25;
        drawText(r, t, '#FFD700', textX, textY); // Gold text

        return c;
    });
};

// Crear los botones con texto simple
var playButton = button('JUGAR');
var tutorialButton = button('TUTORIAL');
var retryButton = button('CONTINUAR');
var menuButton = button('SALIR');

// Crear título con texto simple
var title = cache(475, 115, function (c, r) {
    drawText(r, 'T-REX', 'white', 0, 0, 1, false);
    drawText(r, 'LAVA RUN', 'white', 0, 60, 1, false);
    return c;
});

// Crear gameover con texto simple
var gameover = cache(345, 55, function (c, r) {
    drawText(r, 'GAME OVER', 'white', 0, 0, 1, false);
    return c;
});

// ... resto del código ...

// Create lava instead of water
var lava = cache(100, 20, function (c, r) {
    var s = 100,
        ss = c.w / s,
        a = c.h / 2,
        p = c.w;

    // Lava pattern with orange/red colors
    r.fs('#FF4500');
    r.beginPath();
    r.mt(0, a);
    for (var i = 0, x = 0; i <= s; i++, x += ss) {
        r.lt(x, M.sin(x * M.PI * 2 / p) * a + a);
    }
    r.lt(x, c.h);
    r.lt(0, c.h);
    r.fill();

    // Add some yellow/orange highlights for lava effect
    r.fs('#FFA500');
    r.globalAlpha = 0.5;
    r.beginPath();
    r.mt(0, a);
    for (var i = 0, x = 0; i <= s; i++, x += ss) {
        r.lt(x, M.sin(x * M.PI * 3 / p) * a / 2 + a);
    }
    r.lt(x, c.h);
    r.lt(0, c.h);
    r.fill();
    r.globalAlpha = 1;
}, 'pattern', true),

    lavaHalo = cache(100, 400, function (c, r) {
        var g = r.clg(0, 0, 0, c.h),
            v = !P.inverted ? '255, 69, 0' : '139, 0, 0'; // Orange/Red colors for lava
        g.addColorStop(0, 'rgba(' + v + ', 0)');
        g.addColorStop(1, 'rgba(' + v + ', 1)');

        r.globalAlpha = .5;
        r.fs(g);
        r.fr(0, 0, c.w, c.h);
    }, 'pattern', true),

    title = cache(475, 115, function (c, r) {
        drawText(r, 'T-REX ', 'white', 0, 0, 1, 1);
        drawText(r, '¡Escape Lava!', 'white', 0, 60, 1, 1);
    }),

    button = function (t, st) {
        return cache(400, 120, function (c, r) {
            r.fs('#FF4500'); // Lava orange
            r.fr(0, 0, 400, 100);

            r.fs('#8B0000'); // Dark red
            r.fr(0, 100, c.w, 20);

            drawText(r, t, '#FFD700', (c.w - textWidth(t)) / 2, 25); // Gold text
        });
    },

    playButton = button('jugar'),
    tutorialButton = button('tutorial'),
    retryButton = button('continuar'),
    colorsButton = button('color'),
    menuButton = button('salir'),

    gameover = cache(345, 55, function (c, r) {
        drawText(r, 'EXTINCIÓN', 'white', 0, 0, 1, 1);
    }),

    rarrow = cache(80, 80, function (c, r) {
        r.fs('#FF4500'); // Lava orange
        r.beginPath();
        r.mt(0, 0);
        r.lt(c.w, c.h / 2);
        r.lt(0, c.h);
        r.fill();
    }, 0, true),

    larrow = cache(80, 80, function (c, r) {
        r.tr(c.w, 0);
        r.sc(-1, 1);

        r.di(rarrow, 0, 0);
    }, 0, true),

    jump = cache(80, 80, function (c, r) {
        r.fs('#FF4500'); // Lava orange
        r.bp();
        r.arc(c.w / 2, c.h / 2, c.w / 2, 0, M.PI * 2, true);
        r.fill();
    }, 0, true),

    boxArrow = cache(80, 80, function (c, r) {
        with (r) {
            tr(0, c.h);
            sc(2, -2);
            fs('#FF4500'); // Lava orange
            bp();
            mt(20, 40);
            lt(40, 20);
            lt(30, 20);
            lt(30, 0);
            lt(10, 0);
            lt(10, 20);
            lt(0, 20);
            fill();
        }
    }, 0, true),

    heroHalo = cache(150, 150, function (c, r) {
        var g = r.createRadialGradient(
            c.w / 2,
            c.h / 2,
            1,
            c.w / 2,
            c.h / 2,
            c.h / 2),
            v = !P.inverted ? '255,215,0' : '139,0,0'; // Gold/Dark red for T-Rex halo

        g.addColorStop(0, 'rgba(' + v + ',1)');
        g.addColorStop(1, 'rgba(' + v + ',0)');

        r.globalAlpha = .3;

        r.fs(g);
        r.fr(0, 0, c.w, c.h);
    }, 0, true),

    boxHalo = cache(20, 200, function (c, r) {
        var g = r.clg(0, 0, 0, c.h),
            v = !P.inverted ? '255,69,0' : '139,0,0'; // Lava colors for box halo

        g.addColorStop(0, 'rgba(' + v + ', 0)');
        g.addColorStop(1, 'rgba(' + v + ', 1)');

        r.globalAlpha = .5;
        r.fs(g);
        r.fr(0, 0, c.w, c.h);
    }, 'pattern', true);

addEventListener('load', function () {
    new Game();
});

var tweens = [];

function linear(t, b, c, d) {
    return (t / d) * c + b;
};

function easeOutBack(t, b, c, d, s) {
    if (s == undefined) s = 1.70158;
    return c * ((t = t / d - 1) * t * ((s + 1) * t + s) + 1) + b;
};

function easeOutBounce(t, b, c, d) {
    if ((t /= d) < (1 / 2.75)) {
        return c * (7.5625 * t * t) + b;
    } else if (t < (2 / 2.75)) {
        return c * (7.5625 * (t -= (1.5 / 2.75)) * t + .75) + b;
    } else if (t < (2.5 / 2.75)) {
        return c * (7.5625 * (t -= (2.25 / 2.75)) * t + .9375) + b;
    } else {
        return c * (7.5625 * (t -= (2.625 / 2.75)) * t + .984375) + b;
    }
};

var Easing = {
    tween: function (o, p, a, b, d, l, f, e) {
        tweens.push({
            o: o, // object
            p: p, // property
            a: a, // from
            b: b, // to
            d: d, // duration
            l: l || 0,
            f: f || linear, // easing function
            e: e || noop, // end callback
            t: 0
        });
    },
    cycle: function (e) {
        var tw;
        for (var i = tweens.length - 1; i >= 0; i--) {
            tw = tweens[i];
            if (tw.l > 0) {
                tw.l -= e;
                tw.o[tw.p] = tw.a;
            } else {
                tw.t = min(tw.d, tw.t + e);
                tw.o[tw.p] = tw.f(tw.t, tw.a, tw.b - tw.a, tw.d);
                if (tw.t == tw.d) {
                    tw.e();
                    tweens.splice(i, 1);
                }
            }
        }
    }
};

function Button(img, x, y, f) {
    this.img = img;
    this.x = x;
    this.y = y;
    this.clickf = f;
    this.enabled = true;
};

Button.prototype = {
    render: function () {
        di(this.img, this.x, this.y);
    },
    contains: function (x, y) {
        return this.enabled
            && x > this.x
            && y > this.y
            && x < this.x + this.img.width
            && y < this.y + this.img.height;
    },
    click: function () {
        this.clickf();
        play('button');
    }
}

function PlayScenario(skip) {
    this.nextSpawn = 5 - (P.difficultyLevel * 0.5); // Spawn faster with higher difficulty
    this.nextScoreIncrease = this.waterDelay = 10;
    this.nextEvent = 40 - (P.difficultyLevel * 5); // Events happen more frequently with difficulty

    this.flooding = false;

    this.topWorldTimer = 40;

    wld.hero.controllable = true;

    this.gimmicks = [
        ['¡Soy un T-Rex!', '¡RAWR!'],
        ['¡Meteoritos!', '¡La extinción!'],
        ['¡La lava sube!', '¡Corre!'],
        ['¡Era jurásico!', '¡No cretácico!'],
        ['¡Sobrevive!', '¡Escala!'],
        ['¡Mi territorio!'],
        ['¡Hambre!', '¡Quiero carne!'],
        ['¡Caliente!', '¡La lava quema!'],
        ['¡Más alto!', '¡Escala!'],
        ['¡Fuego!', '¡Volcán!'],
        ['¡Terremoto!', '¡Se mueve!'],
        ['¡Supervivencia!', '¡Instinto!'],
        ['¡Peligro!', '¡Meteoritos!']
    ];

    shuffle(this.gimmicks);

    this.schedule = {};

    var t = 0;
    if (!skip) {
        this.schedule[0] = '¡RAWR!';
        if (G.highscore > 0 && G.lastScore === undefined) {
            this.schedule[0] = '¡Otra vez aquí!';
        }
        t += 3;
    }

    var s = 0;
    if (!skip) {
        if ('lastScore' in G && G.highscore < 40) {
            this.schedule[3] = 'La última vez no fue bien';
            this.schedule[6] = 'Escucha T-Rex';
            this.schedule[9] = 'Esquiva meteoritos';
            this.schedule[12] = 'Usa las rocas';
            this.schedule[15] = 'No dejes de escalar';
            this.schedule[18] = '¡La lava sube!';
            this.schedule[21] = '¡Sobrevive!';

            s = 30;

            this.nextSpawn = 20;
        } else {
            this.schedule[t] = '¡Calor!';
            this.schedule[t + 7] = '¡Lava!';

            this.nextSpawn = 5;

            s = 15;
        }
    }
    this.nextScoreIncrease = this.waterDelay = this.nextSpawn + 7;

    for (var i = 0; i < this.gimmicks.length; i++, s += 15) {
        for (var j = 0; j < this.gimmicks[i].length; j++, s += 3) {
            this.schedule[s] = this.gimmicks[i][j];
        }
    }

    this.schedule[s + 10] = '¡Más fuerte!';
    this.schedule[s + 13] = '¡T-Rex poder!';

    this.t = 0;
};

PlayScenario.prototype = {
    cycle: function (e) {
        if (!wld.hero.dead && !G.menu) {
            this.t += e;

            // Gimmicks
            var rt = ~~this.t;
            if (this.schedule[rt]) {
                wld.hero.say(this.schedule[rt]);
                this.schedule[rt] = null;
            }

            if ((this.nextSpawn -= e) <= 0) {
                // Spawn meteorites more frequently at higher difficulty
                var spawnMeteorite = rd() < (0.3 + P.difficultyLevel * 0.1);
                if (spawnMeteorite) {
                    var b = wld.spawnMeteorite();
                } else {
                    var b = wld.spawnBox();
                }
                this.nextSpawn = max(1, 3 - (P.difficultyLevel * 0.3));

                if (abs(b.x - wld.hero.x) < (wld.hero.w + b.w) / 2) {
                    wld.hero.say('¡Cuidado!', 2);
                }
            }

            if ((this.topWorldTimer -= e) <= 0 && wld.hero.liesOn) {
                var higher, b;
                for (var i = 0; i < wld.boxes.length; i++) {
                    b = wld.boxes[i];
                    if (b != wld.hero && b.topY() < wld.hero.bottomY() && b.liesOn) {
                        higher = true;
                        break;
                    }
                }
                if (!higher) {
                    wld.hero.say('¡Abajo lava!');
                    this.topWorldTimer = 20;
                }
            }

            if ((this.nextScoreIncrease -= e) <= 0) {
                wld.score += P.difficultyLevel; // More points at higher difficulty
                this.nextScoreIncrease = 1;

                if (wld.score === G.highscore + 1 && G.highscore) {
                    wld.hero.say('¡Nuevo récord!');
                }
            }

            if (this.waterDelay > 0) {
                this.waterDelay -= e;
                if (this.waterDelay <= 0) {
                    wld.hero.say('¡Lava sube!');
                }
                wld.waterSpeed = 0;
            } else {
                wld.waterSpeed = 2.5 + (P.difficultyLevel * 0.5); // Lava rises faster with difficulty
                if (this.t > 60) {
                    wld.waterSpeed = 3.5 + (P.difficultyLevel * 0.5);
                }
            }

            this.nextEvent -= e;
            if (this.nextEvent <= 0) {
                var events = ['quake', 'flood', 'boxStorm', 'tilt'];
                // More frequent events at higher difficulty
                for (var i = 0; i < P.difficultyLevel; i++) {
                    if (rd() < 0.3) {
                        var t = rp(events);
                        wld[t].call(wld);
                    }
                }
                var t = rp(events);
                wld[t].call(wld);
                this.nextEvent = max(10, 40 - (P.difficultyLevel * 5));
            }
        }
    }
};

// ... (rest of the code remains similar with T-Rex theme updates)
// TutorialScenario and other classes would need similar T-Rex themed updates

function TutorialScenario() {
    var s = this,
        dims = { w: 60, h: 60 };

    this.states = {
        hello: {
            init: function () {
                wld.hero.say('¡RAWR!');
                wld.hero.controllable = false;
            },
            cycle: function () {
                if (wld.hero.sayT < 0) {
                    s.startState('name');
                }
            }
        },
        name: {
            init: function () {
                wld.hero.say('Soy T-Rex');
            },
            cycle: function () {
                if (wld.hero.sayT < 0) {
                    s.startState('spawn');
                }
            }
        },
        spawn: {
            init: function () {
                wld.hero.say('¡Meteorito!');
                s.bx = wld.spawnMeteorite(wld.pf.x - wld.pf.w / 2 + dims.w / 2, -100);
            },
            cycle: function () {
                if (s.bx.liesOn) {
                    s.startState('push');
                }
            }
        },
        push: {
            init: function () {
                wld.hero.say('¡Empuja!');
                wld.hero.controllable = true;
            },
            cycle: function () {
                if (wld.boxes.length === 2) {
                    s.startState('pushed');
                } else if (wld.hero.sayT < 0) {
                    wld.hero.say(G.touch ? 'Botones mover' : 'Flechas mover');
                }
            }
        },
        pushed: {
            init: function () {
                wld.hero.say('¡Bien!');
                wld.hero.controllable = false;
            },
            cycle: function () {
                if (wld.hero.sayT < 0) {
                    s.startState('stacking');
                }
            }
        },
        stacking: {
            init: function () {
                wld.hero.say('Apila rocas');

                var b = wld.pf.x + wld.pf.w / 2 - 70;
                if (wld.hero.x > P.w / 2) {
                    b = P.w - b;
                }

                s.boxes = [];

                var xs = [b, b - 70, b + 70, b - 35, b + 35, b];
                xs.forEach(function (x, i) {
                    to(function () {
                        s.boxes.push(wld.spawnBox(x, null, dims));
                    }, i * 400);
                });
                to(function () {
                    s.startState('stack');
                }, xs.length * 200 + 2000);
            },
            cycle: noop
        },
        stack: {
            init: function () {
                wld.hero.say('¡Sube alto!');
                wld.hero.controllable = true;

                for (var i = 0; i < s.boxes.length; i++) {
                    s.boxes[i].pushable = false;
                }
            },
            cycle: function () {
                if (wld.hero.liesOn === s.boxes[s.boxes.length - 1]) {
                    s.startState('jumped');
                } else if (wld.hero.sayT < 0) {
                    wld.hero.say(G.touch ? 'Círculo saltar' : 'Flecha arriba saltar');
                }
            }
        },
        jumped: {
            init: function () {
                wld.hero.say('¡Excelente!');
                wld.hero.controllable = false;
            },
            cycle: function () {
                if (wld.hero.sayT < 0) {
                    s.startState('explain');
                }
            }
        },
        explain: {
            init: function () {
                wld.hero.say('¡No caigas!');

                for (var i = 0; i < s.boxes.length; i++) {
                    s.boxes[i].pushable = true;
                }
            },
            cycle: function () {
                if (wld.hero.sayT < 0) {
                    s.startState('start');
                }
            }
        },
        start: {
            init: function () {
                wld.hero.say('¡Listo T-Rex!');
                wld.hero.controllable = true;
            },
            cycle: function () {
                if (wld.hero.sayT < 0) {
                    s.end(true);
                }
            }
        }
    };

    if (localStorage['tut'] == 1) {
        to(this.end, 1);
    } else {
        this.startState('hello');
    }
};

TutorialScenario.prototype = {
    cycle: function (e) {
        if (this.state) {
            this.state.cycle(e);
        }

        wld.hero.x = limit(wld.hero.x, wld.pf.x - wld.pf.w / 2, wld.pf.x + wld.pf.w / 2);
    },
    startState: function (s) {
        (this.state = this.states[s]).init();
    },
    end: function (s) {
        localStorage['tut'] = 1;
        wld.scenario = new PlayScenario(s);
    }
};

function MenuScenario() {
    this.nb = 0;
};

MenuScenario.prototype = {
    cycle: function (e) {
        this.nb -= e;
        if (this.nb <= 0) {
            // Spawn meteorites in menu
            var b = wld.spawnMeteorite();
            b.decoration = true;
            this.nb = .5;
        }
    }
};

function Particle(s, c) {
    this.s = s;
    this.c = c;
};

Particle.prototype = {
    render: function (e) {
        fs(this.c);
        fr(this.x - this.s / 2, this.y - this.s / 2, this.s, this.s);
    },
    remove: function () {
        wld.removeParticle(this);
    }
};

function J() { this.B = function (e) { for (var f = 0; 24 > f; f++)this[String.fromCharCode(97 + f)] = e[f] || 0; 0.01 > this.c && (this.c = 0.01); e = this.b + this.c + this.e; 0.18 > e && (e = 0.18 / e, this.b *= e, this.c *= e, this.e *= e) } }
var W = new function () {
    this.A = new J; var e, f, d, g, l, z, K, L, M, A, m, N; this.reset = function () { var c = this.A; g = 100 / (c.f * c.f + 0.001); l = 100 / (c.g * c.g + 0.001); z = 1 - 0.01 * c.h * c.h * c.h; K = 1E-6 * -c.i * c.i * c.i; c.a || (m = 0.5 - c.n / 2, N = 5E-5 * -c.o); L = 0 < c.l ? 1 - 0.9 * c.l * c.l : 1 + 10 * c.l * c.l; M = 0; A = 1 == c.m ? 0 : 2E4 * (1 - c.m) * (1 - c.m) + 32 }; this.D = function () { this.reset(); var c = this.A; e = 1E5 * c.b * c.b; f = 1E5 * c.c * c.c; d = 1E5 * c.e * c.e + 10; return e + f + d | 0 }; this.C = function (c, O) {
        var a = this.A, P = 1 != a.s || a.v, r = 0.1 * a.v * a.v, Q = 1 + 3E-4 * a.w, n = 0.1 * a.s * a.s * a.s, X = 1 + 1E-4 * a.t, Y = 1 !=
            a.s || a.v, Z = a.x * a.x, $ = a.g || a.q, R = a.q || a.r, aa = 0.2 * a.r * a.r * a.r, D = a.q * a.q * (0 > a.q ? -1020 : 1020), S = a.p ? (2E4 * (1 - a.p) * (1 - a.p) | 0) + 32 : 0, ba = a.d, T = a.j / 2, ca = 0.01 * a.k * a.k, E = a.a, F = e, da = 1 / e, ea = 1 / f, fa = 1 / d, a = 5 / (1 + 20 * a.u * a.u) * (0.01 + n); 0.8 < a && (a = 0.8); for (var a = 1 - a, G = !1, U = 0, v = 0, w = 0, B = 0, t = 0, x, u = 0, h, p = 0, s, H = 0, b, V = 0, q, I = 0, C = Array(1024), y = Array(32), k = C.length; k--;)C[k] = 0; for (k = y.length; k--;)y[k] = 2 * Math.random() - 1; for (k = 0; k < O; k++) {
                if (G) return k; S && ++V >= S && (V = 0, this.reset()); A && ++M >= A && (A = 0, g *= L); z += K; g *= z; g > l && (g = l, 0 < $ && (G = !0)); h = g; 0 <
                    T && (I += ca, h *= 1 + Math.sin(I) * T); h |= 0; 8 > h && (h = 8); E || (m += N, 0 > m ? m = 0 : 0.5 < m && (m = 0.5)); if (++v > F) switch (v = 0, ++U) { case 1: F = f; break; case 2: F = d }switch (U) { case 0: w = v * da; break; case 1: w = 1 + 2 * (1 - v * ea) * ba; break; case 2: w = 1 - v * fa; break; case 3: w = 0, G = !0 }R && (D += aa, s = D | 0, 0 > s ? s = -s : 1023 < s && (s = 1023)); P && Q && (r *= Q, 1E-5 > r ? r = 1E-5 : 0.1 < r && (r = 0.1)); q = 0; for (var ga = 8; ga--;) {
                        p++; if (p >= h && (p %= h, 3 == E)) for (x = y.length; x--;)y[x] = 2 * Math.random() - 1; switch (E) {
                            case 0: b = p / h < m ? 0.5 : -0.5; break; case 1: b = 1 - 2 * (p / h); break; case 2: b = p / h; b = 0.5 < b ? 6.28318531 *
                                (b - 1) : 6.28318531 * b; b = 0 > b ? 1.27323954 * b + 0.405284735 * b * b : 1.27323954 * b - 0.405284735 * b * b; b = 0 > b ? 0.225 * (b * -b - b) + b : 0.225 * (b * b - b) + b; break; case 3: b = y[Math.abs(32 * p / h | 0)]
                        }P && (x = u, n *= X, 0 > n ? n = 0 : 0.1 < n && (n = 0.1), Y ? (t += (b - u) * n, t *= a) : (u = b, t = 0), u += t, B += u - x, b = B *= 1 - r); R && (C[H % 1024] = b, b += C[(H - s + 1024) % 1024], H++); q += b
                    } q = 0.125 * q * w * Z; c[k] = 1 <= q ? 32767 : -1 >= q ? -32768 : 32767 * q | 0
            } return O
    }
};
window.jsfxr = function (e) {
    W.A.B(e); var f = W.D(); e = new Uint8Array(4 * ((f + 1) / 2 | 0) + 44); var f = 2 * W.C(new Uint16Array(e.buffer, 44), f), d = new Uint32Array(e.buffer, 0, 44); d[0] = 1179011410; d[1] = f + 36; d[2] = 1163280727; d[3] = 544501094; d[4] = 16; d[5] = 65537; d[6] = 44100; d[7] = 88200; d[8] = 1048578; d[9] = 1635017060; d[10] = f; for (var f = f + 44, d = 0, g = "data:audio/wav;base64,"; d < f; d += 3)var l = e[d] << 16 | e[d + 1] << 8 | e[d + 2], g = g + ("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"[l >> 18] + "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"[l >>
        12 & 63] + "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"[l >> 6 & 63] + "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"[l & 63]); d -= f; return g.slice(0, g.length - d) + "==".slice(0, d)
};

var sounds = {},
    prepare = function (sid, settings) {
        sounds[sid] = [];

        settings.forEach(function (s) {
            var a = new Audio();
            a.src = jsfxr(s);

            sounds[sid].push(a);
        });
    },
    play = function (sid) {
        sounds[sid] && rp(sounds[sid]).play();
    };