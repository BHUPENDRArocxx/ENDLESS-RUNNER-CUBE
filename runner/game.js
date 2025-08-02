document.addEventListener('DOMContentLoaded', () => {
    // Game elements
    const startScreen = document.getElementById('start-screen');
    const gameScreen = document.getElementById('game-screen');
    const pauseScreen = document.getElementById('pause-screen');
    const endScreen = document.getElementById('end-screen');
    const startBtn = document.getElementById('start-btn');
    const restartBtn = document.getElementById('restart-btn');
    const resumeBtn = document.getElementById('resume-btn');
    const restartFromPauseBtn = document.getElementById('restart-from-pause-btn');
    const pauseBtn = document.getElementById('pause-btn');
    const canvas = document.getElementById('game-canvas');
    const ctx = canvas.getContext('2d');
    const currentScoreDisplay = document.getElementById('current-score');
    const finalScoreDisplay = document.getElementById('final-score');
    const bestScoreDisplay = document.getElementById('best-score-display');
    const finalBestScoreDisplay = document.getElementById('final-best-score');

    // Game variables
    let gameRunning = false;
    let gamePaused = false;
    let score = 0;
    let bestScore = parseInt(localStorage.getItem('bestScore')) || 0;
    let animationId;
    let lastTime = 0;
    let baseGameSpeed = 5;
    let currentGameSpeed = 5;
    let gravity = 0.5;
    let obstacleTimer = 0;
    let baseObstacleInterval = 1800;
    let currentObstacleInterval = 1800;
    
    // Jump variables
    let jumpStartTime = 0;
    const jumpDuration = 600; // ms
    const peakJumpHeight = 120;
    let isJumping = false;
    
    // Player
    const player = {
        x: 50,
        y: 0,
        width: 40,
        height: 60,
        velocityY: 0,
        jumping: false,
        color: '#e94560',
        groundY: 0,
        
        init() {
            this.groundY = ground.y - this.height;
            this.y = this.groundY;
        },
        
        draw() {
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.roundRect(this.x, this.y, this.width, this.height, 10);
            ctx.fill();
            
            // Player details
            ctx.fillStyle = '#ff6b81';
            ctx.beginPath();
            ctx.roundRect(this.x + 5, this.y + 5, this.width - 10, this.height - 30, 5);
            ctx.fill();
            
            // Draw shadow
            const shadowSize = 5 + (this.y / this.groundY) * 15;
            ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
            ctx.beginPath();
            ctx.ellipse(
                this.x + this.width/2, 
                ground.y - 2, 
                shadowSize, 
                shadowSize/3, 
                0, 0, Math.PI * 2
            );
            ctx.fill();
        },
        
        update(deltaTime) {
            if (isJumping) {
                const jumpProgress = (performance.now() - jumpStartTime) / jumpDuration;
                
                if (jumpProgress < 1) {
                    // Ease-out jump curve
                    const jumpHeight = peakJumpHeight * Math.sin(jumpProgress * Math.PI);
                    this.y = this.groundY - jumpHeight;
                } else {
                    // End of jump
                    isJumping = false;
                    this.jumping = false;
                    this.y = this.groundY;
                }
            }
            
            // Apply gravity when not jumping
            if (!isJumping && this.y < this.groundY) {
                this.velocityY += gravity;
                this.y += this.velocityY;
                
                // Check ground collision
                if (this.y > this.groundY) {
                    this.y = this.groundY;
                    this.velocityY = 0;
                }
            }
        },
        
        jump() {
            if (!this.jumping && !isJumping) {
                this.jumping = true;
                isJumping = true;
                jumpStartTime = performance.now();
                this.velocityY = -8; // Small initial velocity for smooth transition
            }
        },
        
        getBounds() {
            return {
                x: this.x + 5,
                y: this.y + 5,
                width: this.width - 10,
                height: this.height - 5
            };
        }
    };
    
    // Obstacles
    let obstacles = [];
    const Obstacle = {
        create() {
            const types = ['low', 'medium', 'high', 'double'];
            const type = types[Math.floor(Math.random() * types.length)];
            const width = 30 + Math.random() * 20;
            
            let obstacle1, obstacle2;
            
            switch(type) {
                case 'low':
                    return [{
                        x: canvas.width,
                        y: ground.y - 40,
                        width: width,
                        height: 40,
                        type: 'low',
                        color: '#0f3460',
                        passed: false,
                        draw() {
                            ctx.fillStyle = this.color;
                            ctx.beginPath();
                            ctx.roundRect(this.x, this.y, this.width, this.height, 5);
                            ctx.fill();
                            
                            ctx.fillStyle = '#1a1a2e';
                            ctx.beginPath();
                            ctx.roundRect(this.x + 3, this.y + 3, this.width - 6, this.height - 6, 3);
                            ctx.fill();
                        }
                    }];
                
                case 'medium':
                    return [{
                        x: canvas.width,
                        y: ground.y - 80,
                        width: width,
                        height: 80,
                        type: 'medium',
                        color: '#533483',
                        passed: false,
                        draw() {
                            ctx.fillStyle = this.color;
                            ctx.beginPath();
                            ctx.roundRect(this.x, this.y, this.width, this.height, 5);
                            ctx.fill();
                            
                            ctx.fillStyle = '#3a1b6d';
                            ctx.beginPath();
                            ctx.roundRect(this.x + 3, this.y + 3, this.width - 6, this.height - 6, 3);
                            ctx.fill();
                        }
                    }];
                
                case 'high':
                    return [{
                        x: canvas.width,
                        y: ground.y - 120,
                        width: width,
                        height: 120,
                        type: 'high',
                        color: '#355c7d',
                        passed: false,
                        draw() {
                            ctx.fillStyle = this.color;
                            ctx.beginPath();
                            ctx.roundRect(this.x, this.y, this.width, this.height, 5);
                            ctx.fill();
                            
                            ctx.fillStyle = '#2a4365';
                            ctx.beginPath();
                            ctx.roundRect(this.x + 3, this.y + 3, this.width - 6, this.height - 6, 3);
                            ctx.fill();
                        }
                    }];
                
                case 'double':
                    const gap = 100 + Math.random() * 50;
                    obstacle1 = {
                        x: canvas.width,
                        y: ground.y - 60,
                        width: width,
                        height: 60,
                        type: 'double-top',
                        color: '#6c5b7b',
                        passed: false,
                        draw() {
                            ctx.fillStyle = this.color;
                            ctx.beginPath();
                            ctx.roundRect(this.x, this.y, this.width, this.height, 5);
                            ctx.fill();
                            
                            ctx.fillStyle = '#553c8b';
                            ctx.beginPath();
                            ctx.roundRect(this.x + 3, this.y + 3, this.width - 6, this.height - 6, 3);
                            ctx.fill();
                        }
                    };
                    
                    obstacle2 = {
                        x: canvas.width,
                        y: obstacle1.y - gap,
                        width: width,
                        height: 60,
                        type: 'double-bottom',
                        color: '#c06c84',
                        passed: false,
                        draw() {
                            ctx.fillStyle = this.color;
                            ctx.beginPath();
                            ctx.roundRect(this.x, this.y, this.width, this.height, 5);
                            ctx.fill();
                            
                            ctx.fillStyle = '#d45d79';
                            ctx.beginPath();
                            ctx.roundRect(this.x + 3, this.y + 3, this.width - 6, this.height - 6, 3);
                            ctx.fill();
                        }
                    };
                    
                    return [obstacle1, obstacle2];
            }
        },
        
        update(obstacle, deltaTime) {
            obstacle.x -= currentGameSpeed * (deltaTime / 16);
        }
    };
    
    // Ground
    const ground = {
        x: 0,
        y: 0,
        width: 0,
        height: 20,
        color: '#0f3460',
        draw() {
            // Main ground
            ctx.fillStyle = this.color;
            ctx.fillRect(this.x, this.y, this.width, this.height);
            
            // Ground details
            ctx.fillStyle = '#1a1a2e';
            for (let i = 0; i < canvas.width; i += 40) {
                ctx.fillRect(i, this.y, 20, 3);
            }
        }
    };
    
    // Stars background
    let stars = [];
    
    // Initialize canvas size
    function initCanvas() {
        canvas.width = gameScreen.clientWidth;
        canvas.height = gameScreen.clientHeight;
        ground.y = canvas.height - ground.height;
        ground.width = canvas.width;
        player.init();
        
        // Create stars for background
        stars = [];
        for (let i = 0; i < 100; i++) {
            stars.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                size: Math.random() * 2 + 1,
                speed: Math.random() * 3 + 1,
                opacity: Math.random() * 0.5 + 0.5
            });
        }
    }
    
    // Update best score display
    function updateBestScoreDisplay() {
        bestScoreDisplay.textContent = bestScore;
        finalBestScoreDisplay.textContent = bestScore;
    }
    
    // Start game
    function startGame() {
        startScreen.classList.add('hidden');
        gameScreen.classList.remove('hidden');
        pauseScreen.classList.add('hidden');
        endScreen.classList.add('hidden');
        
        initCanvas();
        
        // Reset game state
        score = 0;
        currentScoreDisplay.textContent = score;
        obstacles = [];
        currentGameSpeed = baseGameSpeed;
        currentObstacleInterval = baseObstacleInterval;
        obstacleTimer = 0;
        player.init();
        isJumping = false;
        
        gameRunning = true;
        gamePaused = false;
        lastTime = performance.now();
        animationId = requestAnimationFrame(gameLoop);
    }
    
    // Pause game
    function pauseGame() {
        gamePaused = true;
        gameScreen.classList.add('hidden');
        pauseScreen.classList.remove('hidden');
        cancelAnimationFrame(animationId);
    }
    
    // Resume game
    function resumeGame() {
        gamePaused = false;
        pauseScreen.classList.add('hidden');
        gameScreen.classList.remove('hidden');
        lastTime = performance.now();
        animationId = requestAnimationFrame(gameLoop);
    }
    
    // End game
    function endGame() {
        gameRunning = false;
        cancelAnimationFrame(animationId);
        
        // Update best score
        if (score > bestScore) {
            bestScore = score;
            localStorage.setItem('bestScore', bestScore);
        }
        
        updateBestScoreDisplay();
        finalScoreDisplay.textContent = score;
        
        gameScreen.classList.add('hidden');
        endScreen.classList.remove('hidden');
    }
    
    // Game loop
    function gameLoop(timestamp) {
        if (!gameRunning || gamePaused) return;
        
        const deltaTime = timestamp - lastTime;
        lastTime = timestamp;
        
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Update and draw background
        updateBackground(deltaTime);
        drawBackground();
        
        // Update and draw player
        player.update(deltaTime);
        player.draw();
        
        // Update and draw obstacles
        updateObstacles(deltaTime);
        drawObstacles();
        
        // Draw ground
        ground.draw();
        
        // Check collisions
        checkCollisions();
        
        // Increase score
        score++;
        currentScoreDisplay.textContent = Math.floor(score / 10);
        
        // Increase difficulty gradually
        updateDifficulty();
        
        animationId = requestAnimationFrame(gameLoop);
    }
    
    // Update game difficulty
    function updateDifficulty() {
        // Speed increases gradually up to 2x base speed
        if (score < 5000) {
            currentGameSpeed = baseGameSpeed + (baseGameSpeed * (score / 5000));
        }
        
        // Obstacle interval decreases gradually
        if (score < 8000) {
            currentObstacleInterval = baseObstacleInterval - (baseObstacleInterval * 0.5 * (score / 8000));
        }
    }
    
    // Background functions
    function updateBackground(deltaTime) {
        // Move stars
        for (let star of stars) {
            star.x -= star.speed * (deltaTime / 16);
            if (star.x < 0) {
                star.x = canvas.width;
                star.y = Math.random() * canvas.height;
            }
        }
    }
    
    function drawBackground() {
        // Draw space background
        ctx.fillStyle = '#0f0f1a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Draw stars
        for (let star of stars) {
            ctx.fillStyle = `rgba(255, 255, 255, ${star.opacity})`;
            ctx.beginPath();
            ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    
    // Obstacle functions
    function updateObstacles(deltaTime) {
        // Add new obstacles
        obstacleTimer += deltaTime;
        
        if (obstacleTimer > currentObstacleInterval) {
            const newObstacles = Obstacle.create();
            obstacles.push(...newObstacles);
            obstacleTimer = 0;
        }
        
        // Move obstacles
        for (let i = obstacles.length - 1; i >= 0; i--) {
            Obstacle.update(obstacles[i], deltaTime);
            
            // Remove off-screen obstacles
            if (obstacles[i].x + obstacles[i].width < 0) {
                obstacles.splice(i, 1);
            }
        }
    }
    
    function drawObstacles() {
        for (let obstacle of obstacles) {
            obstacle.draw();
        }
    }
    
    // Collision detection using AABB (Axis-Aligned Bounding Box)
    function checkCollisions() {
        const playerBounds = player.getBounds();
        
        for (let obstacle of obstacles) {
            const obstacleBounds = {
                x: obstacle.x,
                y: obstacle.y,
                width: obstacle.width,
                height: obstacle.height
            };
            
            if (
                playerBounds.x < obstacleBounds.x + obstacleBounds.width &&
                playerBounds.x + playerBounds.width > obstacleBounds.x &&
                playerBounds.y < obstacleBounds.y + obstacleBounds.height &&
                playerBounds.y + playerBounds.height > obstacleBounds.y
            ) {
                endGame();
                return;
            }
        }
    }
    
    // Event listeners
    startBtn.addEventListener('click', startGame);
    restartBtn.addEventListener('click', startGame);
    resumeBtn.addEventListener('click', resumeGame);
    restartFromPauseBtn.addEventListener('click', startGame);
    pauseBtn.addEventListener('click', pauseGame);
    
    // Keyboard controls
    document.addEventListener('keydown', (e) => {
        if (e.code === 'Space') {
            e.preventDefault();
            if (gameRunning && !gamePaused) {
                player.jump();
            } else if (gamePaused) {
                resumeGame();
            }
        } else if (e.code === 'Escape') {
            if (gameRunning && !gamePaused) {
                pauseGame();
            } else if (gamePaused) {
                resumeGame();
            }
        }
    });
    
    // Touch/mobile controls
    canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (gameRunning && !gamePaused) {
            player.jump();
        }
    }, { passive: false });
    
    canvas.addEventListener('click', (e) => {
        if (gameRunning && !gamePaused) {
            player.jump();
        }
    });
    
    // Window resize
    window.addEventListener('resize', () => {
        if (gameRunning) {
            initCanvas();
        }
    });
    
    // Prevent touch scroll
    document.addEventListener('touchmove', (e) => {
        if (gameRunning) {
            e.preventDefault();
        }
    }, { passive: false });
    
    // Initialize best score display
    updateBestScoreDisplay();
    
    // Handle visibility change (tab switch)
    document.addEventListener('visibilitychange', () => {
        if (document.hidden && gameRunning && !gamePaused) {
            pauseGame();
        }
    });
});