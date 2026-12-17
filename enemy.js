// 敵 : 作る・入れる・動かす・描く (足すものの形)

const MAX_ENEMIES = 4;  // 敵は、同時にこの数まで
const ENEMY_FLASH_TIME = 0.12; // 白く光る時間(秒)

// ① 作る : 敵を1体作って返す関数 (呼ぶたびに、新しい敵が1体できる)
function moveToward(enemy, targetX, targetY, speed, dt) {
    const dx = targetX - enemy.x;
    const dy = targetY - enemy.y;

    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance > 0) {
        enemy.x += (dx / distance) * speed * dt;
        enemy.y += (dy / distance) * speed * dt;
    }
}
function createEnemy(x, vx, type = "pink", y = floor.y - 32) {
    return { x: x, y: y, baseY: y, w: 32, h: 32, vx: vx, alive: true, type: type, mode: "wait", hitTimer: 0, speedTimer: 0, direction: 1, time: Math.random() * Math.PI * 2, state: "walk", flashTimer: 0 };
}

// ② 入れる : 敵をまとめて入れる配列 (7-6で入れ直すので let)
let enemies = [];
let spawnTimer = 0;  // 敵を出すタイマー
let nextSpawn = 2;  // 次の敵を出すまでの時間 (秒)

// 最初の敵を入れ直す (★ main.js の resetGame から呼ばれる)
function resetEnemies() {
    enemies = [];
    enemies.push(createEnemy(200, 80, "pink"));
    enemies.push(createEnemy(380, -120, "pink"));
    enemies.push(createEnemy(540, 60, "pink"));
    enemies.push(createEnemy(180, 0, "blue", 45));
    enemies.push(createEnemy(440, 0, "blue", 75));
    spawnTimer = 0;
    nextSpawn = 2;
}

// 敵を時間で出す (タイマーの形・くり返す)
function spawnEnemies(dt) {
    spawnTimer += dt;

    if (spawnTimer >= nextSpawn) {
        const pinkCount = enemies.filter(enemy => enemy.type === "pink").length;

        if (pinkCount < MAX_ENEMIES) {
            const speed = 80 + Math.random() * 100;

            if (Math.random() < 0.5) {
                enemies.push(createEnemy(camera.x, speed, "pink"));
            } else {
                enemies.push(createEnemy(camera.x + canvas.width - 32, -speed, "pink"));
            }
        }

        spawnTimer = 0;
        nextSpawn = 1 + Math.random() * 2;
    }
}

// ③ 動かす : 配列の敵を1体ずつ取り出して、同じ処理をする
function updateEnemies(dt) {
    for (const enemy of enemies) {

        // 白く光っている間
        if (enemy.state === "hit") {
            enemy.flashTimer -= dt;

            if (enemy.flashTimer <= 0) {
                enemy.alive = false;
                enemy.state = "gone";
            }
            continue;
        }

        // プレイヤーに気づく敵
        if (enemy.type === "pink") {
            enemy.time += dt * 3;
            enemy.x += enemy.vx * dt;
            enemy.y = enemy.baseY + Math.sin(enemy.time) * 40;
            
         // 端を越えたら、位置を戻して、向きを反対に (5-4の跳ね返り)
         if (enemy.x < 0) {
            enemy.x = 0;
            enemy.vx = -enemy.vx;
         }
         if (enemy.x + enemy.w > STAGE_W) {
            enemy.x = STAGE_W - enemy.w;
            enemy.vx = -enemy.vx;
         }
        }

        if (enemy.type === "blue") {

           // 攻撃していないときは左右に動く
           if (enemy.mode === "wait") {
              enemy.x += enemy.direction * 100 * dt;

              // 左右の移動範囲
              const blueEnemies = enemies.filter(e => e.type === "blue");
              const index = blueEnemies.indexOf(enemy);

              const leftLimit = index === 0 ? 100 : 360;
              const rightLimit = index === 0 ? 260 : 560;

              // 端まで来たら向きを変える
              if (enemy.x <= leftLimit) {
                 enemy.x = leftLimit;
                 enemy.direction = 1;
                }

              if (enemy.x >= rightLimit) {
                 enemy.x = rightLimit;
                 enemy.direction = -1;
                }

              // プレイヤーとの距離を調べる
              const playerCenter = player.x + player.w / 2;
              const enemyCenter = enemy.x + enemy.w / 2;
              const distance = Math.abs(playerCenter - enemyCenter);

              // プレイヤーが近づいたら攻撃
              if (distance < 100 && player.y > enemy.y + enemy.h) {
                  enemy.mode = "hit";
                  enemy.hitTimer = 0.35;
                }
            }

            // 攻撃中
            if (enemy.mode === "hit") {
               moveToward(enemy, player.x, player.y, 450, dt);

               enemy.hitTimer -= dt;

               if (enemy.hitTimer <= 0) {
                  enemy.mode = "return";
                }
            }

            // 元の位置に戻る
            else if (enemy.mode === "return") {
              const blueEnemies = enemies.filter(e => e.type === "blue");
              const index = blueEnemies.indexOf(enemy);

              const targetX = index === 0 ? 180 : 440;
              const targetY = index === 0 ? 45 : 75;

              moveToward(enemy, targetX, targetY, 300, dt);

              if (Math.abs(enemy.x - targetX) < 2 &&
                 Math.abs(enemy.y - targetY) < 2) {

                 enemy.x = targetX;
                 enemy.y = targetY;
                 enemy.mode = "wait";
                }
            }
        }
    }
}

// プレイヤーとぶつかったとき : 上から落ちてきたときだけ、敵を倒す
function collideWithEnemies(prevBottom) {
    for (const enemy of enemies) {
        if(enemy.state === "hit") continue;
        if (aabb(player, enemy)) {
            const stomp = prevBottom <= enemy.y && player.vy > 0;
            if (stomp && enemy.type === "pink") {
                enemy.state = "hit";
                enemy.flashTimer = ENEMY_FLASH_TIME;
                player.vy = -JUMP_SPEED / 2;
                score = score + 1;
            } else if (player.hitTimer <= 0) {
                player.hp = player.hp - 1;
                player.hitTimer = HIT_TIME;
                if (stomp) {
                    player.vy = -JUMP_SPEED / 2;
                }
            }
        }
    }
    enemies = enemies.filter(enemy => enemy.alive);
}
// ④ 描く : 配列の敵を1体ずつ取り出して描く
function drawEnemies() {
    for (const enemy of enemies) {
        if (enemy.state === "hit") {
            ctx.fillStyle = "white";
        } else if (enemy.type === "blue") {
            ctx.fillStyle = "#10eee7";
        } else {
            ctx.fillStyle = "#ff69b4";
        }
        ctx.fillRect(enemy.x, enemy.y, enemy.w, enemy.h);
    }
    ctx.fillStyle = "#e8eeff";
    ctx.fillText("敵 = " + enemies.length, 10, 40);
}