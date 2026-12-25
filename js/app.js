const SUPABASE_URL = 'https://ymnwccqnbodyvlkbxurm.supabase.co';
const SUPABASE_KEY = 'sb_publishable_2h_xSz5WP5quR8C_pnFBQQ_qo9jUjjc';

const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

let gameBox = document.getElementById('game-box');

let pauseButton = document.getElementById('pause');
let shopButton = document.getElementById('shop');
let statisticsButton = document.getElementById('statistics');
let closeButton = document.getElementById('close');

let moneyField = document.getElementById('money'); 
let gamesField = document.getElementById('game');
let timeField = document.getElementById('time');

let etalonObject = document.getElementById('etalon');

let isPlaying = false;
let isContinue = false;

let player;
let coin;
let scene = [];

let size = etalon.offsetWidth;
alert(size);

let field = {
    width: gameBox.clientWidth, 
    height: gameBox.clientHeight
}

class Game {
    constructor(speed = 10, meteoritesCount = 5, scoreMultiplier = 1, coinsMultiplier = 1) {
        this.speed = speed;
        this.meteoritesCount = meteoritesCount;
        this.scoreMultiplier = scoreMultiplier;
        this.coinsMultiplier = coinsMultiplier;
        this.running = false;
        this.rafId = null;
        this.lastTime = 0;
    }

    start() {   
        if (this.running) return;
        this.running = true;
        this.lastTime = performance.now();

        const loop = (now) => {
            if (!this.running) return;

            let dt = (now - this.lastTime) / 10.5;
            if (dt > 3) dt = 3;
            this.lastTime = now;

            console.log(dt);

            update(dt);
            this.rafId = requestAnimationFrame(loop);
        };

        this.rafId = requestAnimationFrame(loop);
        timer.start();
    }

    stop() {
        this.running = false;
        if (this.rafId) cancelAnimationFrame(this.rafId);
        this.rafId = null;
        timer.stop();
    }

    finish() {
        this.stop();

        const totalSeconds = timer.sec;

        account.gamesCount += 1;
        if (totalSeconds > account.timeScore) {
            account.timeScore = totalSeconds;
        }

        account.save();

        timer.reset();

        showInformation();

        isPlaying = false;
        isContinue = false;
    }
}

let game = new Game(10, 5);

class GameObject {
    constructor(x, y, width, height, angle = 0, dr = 0, dx = 0, dy = 0, flyState = 'fall', moveState = 'stay', lastDirection = 'stay') {
        this.object = null;
        this.angle = angle;
        this.dr = dr;
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.dx = dx;
        this.dy = dy;
        this.flyState = flyState;
        this.moveState = moveState;
        this.lastDirection = lastDirection;
    }

    update() {}

    updatePosition(dt = 1) {
        this.x += this.dx * dt;
        this.y += this.dy * dt;

        this.angle += this.dr * dt;

        this.object.style.transform = `translate(${this.x}px, ${this.y}px) rotate(${this.angle}deg)`;
        console.log('dt in updatePosition =', dt);
    }

    checkBorder() {
        if (this.x > field.width || this.x < -this.width || this.y > field.height || this.y < -this.height) {
            return true;
        }

        return false;
    }
}

class Timer {
    constructor(delay) {
        this.delay = delay;
        this.sec = 0;
    }

    updater() {
        this.sec++;  
    }  

    start() {   
        this.timerId = setInterval(() => this.updater(), this.delay);
    }

    stop() {
        clearInterval(this.timerId);
    }

    reset() {
        this.sec = 0;
    }

}

let timer = new Timer(1000);

class Player extends GameObject {
    constructor(x, y, width, height, angle = 0, dr = 0, dx = 0, dy = 0, flyState = 'fall', moveState = 'stay', lastDirection = 'stay') {
        super(x, y, width, height, angle, dr, dx, dy, flyState, moveState, lastDirection);
        
        let pageElement = document.createElement('div');
        pageElement.className = 'player';
        pageElement.id = 'player';

        const skin = document.createElement('img');
        skin.src = 'images/kotost-skin.png';
        skin.alt = 'player';

        pageElement.appendChild(skin);
        document.getElementById('game-box').appendChild(pageElement);

        this.object = pageElement;
    }

    update(dt = 1) {
        switch (this.flyState) {
            case 'fall': {this.dy += 0.2 * dt; break; }
            case 'stay': {this.dy = 0; break; }
            case 'jump': {
                this.dy += 0.2 * dt;
                if (this.dy > 0) this.flyState = 'fall';
                break;
            }
        }

        switch (this.moveState) {
            case 'forward': {this.dx = 5; this.angle = 20; this.lastDirection = 'forward'; break; }
            case 'backward': {this.dx = -5; this.angle = -20; this.lastDirection = 'backward'; break; }
            case 'stay': {this.dx = 0; this.angle = 0; break; }
        }

        if (this.checkBorder()) this.onBorder();
        this.updatePosition(dt);
    }

    onBorder() {
        this.dx = 0;
        this.dy = 0;
        this.x = field.width / 2;
        this.y = field.height / 2;
    }
}

class Meteorite extends GameObject {
    static currentId = 0;

    constructor(x, y, width, height, angle = 0, dr = 0, dx = 0, dy = 0, flyState = 'fall', moveState = 'stay', lastDirection = 'stay') {
        super(x, y, width, height, angle, dr, dx, dy, flyState, moveState, lastDirection);

        this.startX = this.x;
        this.startY = this.y;
        
        let pageElement = document.createElement('div');
        pageElement.className = 'meteorite';
        pageElement.id = `meteorite${Meteorite.currentId}`;
        Meteorite.currentId++;

        const skin = document.createElement('img');
        skin.src = 'images/meteorite.png';
        skin.alt = 'meteorite';

        pageElement.appendChild(skin);
        document.getElementById('game-box').appendChild(pageElement);

        this.object = pageElement;
    }

    update(dt = 1) {
        if (this.checkBorder()) this.onBorder();
        this.updatePosition(dt);
    }

    onBorder() {
        this.x = random(0, field.width);
        this.y = this.startY - this.width;
    }
}

class Coin extends GameObject {
    static currentId = 0;
    static animationFrame = 1;
    static lastFrameUpdateTime = 0;
    static FRAME_DURATION = 125;

    constructor(x, y, width, height, angle = 0, dr = 0, dx = 0, dy = 0, flyState = 'fall', moveState = 'stay', lastDirection = 'stay') {
        super(x, y, width, height, angle, dr, dx, dy, flyState, moveState, lastDirection);
        
        let pageElement = document.createElement('div');
        pageElement.className = 'coin';
        pageElement.id = `coin${Coin.currentId}`;
        Coin.currentId++;

        let skin = document.createElement('img');
        this.skin = skin;
        skin.src = `images/coins/${Coin.animationFrame}.png`;
        skin.alt = 'coin';

        pageElement.appendChild(skin);
        document.getElementById('game-box').appendChild(pageElement);

        this.object = pageElement;
    }

    update(dt = 1) {
        let now = performance.now();

        if (!(now - Coin.lastFrameUpdateTime < Coin.FRAME_DURATION)) {
            Coin.lastFrameUpdateTime = now;
            this.skin.src = `images/coins/${Coin.animationFrame}.png`;
            Coin.animationFrame++;

            if (Coin.animationFrame > 8) { Coin.animationFrame = 1; }
        }

        this.updatePosition(dt);
    }
}

function random(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function collision(a, b, t = 25) {
    return a.x + t < b.x + b.width
        && a.x + a.width - t > b.x
        && a.y + t < b.y + b.height
        && a.y + a.height - t > b.y;
}

function checkCollisions() {
    for (const object of scene) {
        if (object instanceof Player) continue;
        if (!collision(object, player)) continue;

        if (object instanceof Coin) {
            coin.x = random(0, field.width - coin.width);
            coin.y = random(0, field.height - coin.height);

            account.totalCoins++;
        }

        if (object instanceof Meteorite) {
            game.finish();

            pauseButton.style.width = '210px';
            pauseButton.style.marginRight = '10px';
            pauseButton.textContent = 'Запуск';
            pauseButton.style.borderRadius = '15px'
        }
    };
}

function formatTime(totalSeconds) {
    let min = Math.floor(totalSeconds / 60);
    let sec = totalSeconds % 60;
    return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function showInformation() {
    moneyField.textContent = account.totalCoins;
    gamesField.textContent = account.gamesCount;

    if (isPlaying) {
        timeField.textContent = formatTime(timer.sec);
    } else {
        timeField.textContent = formatTime(account.timeScore);
    }
}

function update(dt = 1) {
    scene.forEach((object) => {
        object.update(dt);
    });

    checkCollisions();
    showInformation();
}

function initialize() {
    clearScene();
    timer.reset();

    player = new Player(0, field.width, size, size);
    scene.push(player);

    coin = new Coin(0, 0, size, size);       
    coin.x = random(0, field.width - coin.width);
    coin.y = random(0, field.height - coin.height);
    scene.push(coin);

    for (let i = 0; i < game.meteoritesCount; i++) {
        scene.push(new Meteorite(random(0, field.width), 0, size, size, random(0, 45), random(1, 10), random(-5, 5), random(1, 5)));
    }
}

function clearScene() {
    for (const obj of scene) {
        if (obj.object) obj.object.remove();
    }

    scene = [];
    player = null;
    coin = null;
}

let account = {
    username: '',
    avatarColor: 'rgb(0, 0, 0)',
    avatarEmoji: '',
    totalCoins: '-',
    gamesCount: '-',
    timeScore: '-',

    async create(username) {
        const { data, error } = await sb
            .from('profiles')
            .insert({ username })
            .select()
            .single();

        if (error) {
            console.error('Ошибка создания профиля:', error);
            return false;
        }

        this.setFromData(data);
        return true;
    },

    async load(username) {
        const { data, error } = await sb
            .from('profiles')
            .select('*')
            .eq('username', username)
            .maybeSingle();

        if (error) {
            console.error('Ошибка загрузки профиля:', error);
            return false;
        }

        this.setFromData(data);
        return true;
    },

    async save() {
        if (!this.username) return;

        const { error } = await sb
            .from('profiles')
            .update({
                avatar_color: this.avatarColor,
                avatar_emoji: this.avatarEmoji,
                total_coins: this.totalCoins,
                games_count: this.gamesCount,
                time_score: this.timeScore,
            })
            .eq('username', this.username);

        if (error) console.error('Ошибка сохранения профиля:', error);
    },

    setFromData(data) {
        this.username = data.username;
        this.avatarColor = data.avatar_color;
        this.avatarEmoji = data.avatar_emoji;
        this.totalCoins = data.total_coins;
        this.gamesCount = data.games_count;
        this.timeScore = data.time_score;
    }
};

account.load('egrpascs').then((good) => {
    if (good) showInformation();
});

showInformation();

document.addEventListener('keydown', (e) => {
    switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA': {
            player.moveState = 'backward';
            break;
        }

        case 'ArrowRight':
        case 'KeyD': {
            player.moveState = 'forward';
            break;
        }

        case 'Space':
        case 'ArrowUp':
        case 'KeyW': {
            e.preventDefault();
            player.dy = -size * 0.066;
            player.flyState = 'jump';
            break;
        }

        case 'ShiftLeft': {
            switch (player.lastDirection) {
                case 'forward': {
                    player.x += 500;
                    break;
                }

                case 'backward': {
                    player.x -= 500;
                    break;
                }
            }
        }
    }

    console.log(`Нажата ${e.code}`);
});

document.addEventListener('keyup', (e) => {
    switch (e.code) {
        case 'ArrowLeft':
        case 'ArrowRight':
        case 'KeyD':
        case 'KeyA': {
            player.moveState = 'stay';
            break;
        }
    }

    console.log(`Отжата ${e.code}`);
});

window.addEventListener('resize', () => {
    field.width = gameBox.clientWidth, 
    field.height = gameBox.clientHeight;

    size = etalonObject.offsetWidth;

    game.finish();
    pauseButton.textContent = 'Запуск';

    for (let object of scene) {
        object.width = size;
        object.height = size;
    }
});

pauseButton.addEventListener('click', () => {
    if (!isPlaying) {
        if (isContinue) {
            game.start();
            
            pauseButton.style.width = '210px';
            pauseButton.style.marginRight = '10px';
            pauseButton.textContent = 'Пауза';
            pauseButton.style.borderRadius = '15px';
            closeButton.style.display = 'none';
        } else {
            initialize();
            game.start();

            pauseButton.style.width = '210px';
            pauseButton.style.marginRight = '10px';
            pauseButton.textContent = 'Пауза';
            pauseButton.style.borderRadius = '15px';
            closeButton.style.display = 'none';
        }

        isPlaying = true;
    }
    else {
        game.stop();
        isContinue = true;

        pauseButton.style.width = '105px';
        pauseButton.style.marginRight = '-1px';

        pauseButton.style.borderRadius = '15px 0 0 15px';
        closeButton.style.borderRadius = '0 15px 15px 0';

        closeButton.style.display = 'inline-block';
        closeButton.textContent = 'Выйти';

        pauseButton.textContent = 'Дальше';
        isPlaying = false;   
    }
});

closeButton.addEventListener('click', () => {
    game.finish();
    
    pauseButton.style.width = '210px';
    pauseButton.style.marginRight = '10px';
    pauseButton.textContent = 'Запуск';
    pauseButton.style.borderRadius = '15px';

    closeButton.style.display = 'none';

    isContinue = false;
    isPlaying = false;   
});



