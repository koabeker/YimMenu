// Game state
let gameStarted = false;
let candlesLit = 0;
const totalCandles = 11;
let currentRoom = 1;
let jumpscared = false;
let gameOver = false;

// Three.js variables
let scene, camera, renderer;
let player = { x: 0, y: 1.7, z: 5, velocityY: 0, onGround: true };
let keys = {};
let mouseLocked = false;
let candles = [];
let roomObjects = [];

// Audio context for procedural sounds
let audioContext;

// Initialize audio
function initAudio() {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
}

// Play ambient sound
function playAmbientSound() {
    if (!audioContext) return;
    
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = 50;
    oscillator.type = 'sine';
    gainNode.gain.value = 0.02;
    
    oscillator.start();
    
    // Modulate for eerie effect
    setInterval(() => {
        if (oscillator.frequency) {
            oscillator.frequency.value = 40 + Math.random() * 30;
        }
    }, 2000);
}

// Play candle lighting sound
function playCandleSound() {
    if (!audioContext) return;
    
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = 800;
    oscillator.type = 'sine';
    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
    
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.3);
}

// Play jumpscare sound
function playJumpscareSound() {
    if (!audioContext) return;
    
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = 200;
    oscillator.type = 'sawtooth';
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 1);
    
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 1);
    
    // Add some noise
    setTimeout(() => {
        const osc2 = audioContext.createOscillator();
        const gain2 = audioContext.createGain();
        osc2.connect(gain2);
        gain2.connect(audioContext.destination);
        osc2.frequency.value = 150;
        osc2.type = 'square';
        gain2.gain.setValueAtTime(0.2, audioContext.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
        osc2.start();
        osc2.stop(audioContext.currentTime + 0.5);
    }, 100);
}

// Play romantic music
function playRomanticMusic() {
    if (!audioContext) return;
    
    const notes = [261.63, 329.63, 392.00, 523.25]; // C major arpeggio
    
    let noteIndex = 0;
    setInterval(() => {
        if (gameOver && audioContext) {
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.value = notes[noteIndex % notes.length];
            oscillator.type = 'sine';
            gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 1);
            
            oscillator.start();
            oscillator.stop(audioContext.currentTime + 1);
            
            noteIndex++;
        }
    }, 1000);
}

// Initialize Three.js scene
function initScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a0a);
    scene.fog = new THREE.Fog(0x0a0a0a, 1, 15);

    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(player.x, player.y, player.z);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    document.getElementById('game-container').appendChild(renderer.domElement);

    // Add ambient light
    const ambientLight = new THREE.AmbientLight(0x222222);
    scene.add(ambientLight);

    createRoom1();
}

// Create first room with candles
function createRoom1() {
    // Floor
    const floorGeometry = new THREE.PlaneGeometry(20, 20);
    const floorMaterial = new THREE.MeshStandardMaterial({ 
        color: 0x1a1a1a,
        roughness: 0.8
    });
    const floor = new THREE.Mesh(floorGeometry, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    roomObjects.push(floor);

    // Ceiling
    const ceilingGeometry = new THREE.PlaneGeometry(20, 20);
    const ceilingMaterial = new THREE.MeshStandardMaterial({ color: 0x0f0f0f });
    const ceiling = new THREE.Mesh(ceilingGeometry, ceilingMaterial);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 4;
    scene.add(ceiling);
    roomObjects.push(ceiling);

    // Walls
    const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x2a1a1a, roughness: 0.9 });
    
    const walls = [
        { pos: [0, 2, -10], size: [20, 4, 0.5], rot: 0 },
        { pos: [0, 2, 10], size: [20, 4, 0.5], rot: 0 },
        { pos: [-10, 2, 0], size: [0.5, 4, 20], rot: Math.PI / 2 },
        { pos: [10, 2, 0], size: [0.5, 4, 20], rot: Math.PI / 2 }
    ];

    walls.forEach(wall => {
        const geometry = new THREE.BoxGeometry(...wall.size);
        const mesh = new THREE.Mesh(geometry, wallMaterial);
        mesh.position.set(...wall.pos);
        mesh.rotation.y = wall.rot;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        scene.add(mesh);
        roomObjects.push(mesh);
    });

    // Create 11 candles in various positions
    const candlePositions = [
        [-8, 0.5, -8], [8, 0.5, -8], [0, 0.5, -9],
        [-8, 0.5, 8], [8, 0.5, 8], [0, 0.5, 9],
        [-9, 0.5, 0], [9, 0.5, 0],
        [-5, 0.5, -5], [5, 0.5, 5], [0, 0.5, 0]
    ];

    candlePositions.forEach((pos, index) => {
        createCandle(pos[0], pos[1], pos[2], index);
    });

    // Add door to next room
    const doorGeometry = new THREE.BoxGeometry(2, 3, 0.2);
    const doorMaterial = new THREE.MeshStandardMaterial({ color: 0x3a1a1a });
    const door = new THREE.Mesh(doorGeometry, doorMaterial);
    door.position.set(0, 1.5, -9.8);
    door.name = 'door';
    scene.add(door);
    roomObjects.push(door);
}

// Create a candle
function createCandle(x, y, z, index) {
    const candleGroup = new THREE.Group();

    // Candle body
    const candleGeometry = new THREE.CylinderGeometry(0.1, 0.1, 0.5, 8);
    const candleMaterial = new THREE.MeshStandardMaterial({ color: 0x8b0000 });
    const candle = new THREE.Mesh(candleGeometry, candleMaterial);
    candle.position.y = 0.25;
    candleGroup.add(candle);

    // Flame (initially off)
    const flameGeometry = new THREE.SphereGeometry(0.08, 8, 8);
    const flameMaterial = new THREE.MeshBasicMaterial({ 
        color: 0xff4500,
        transparent: true,
        opacity: 0
    });
    const flame = new THREE.Mesh(flameGeometry, flameMaterial);
    flame.position.y = 0.6;
    flame.name = 'flame';
    candleGroup.add(flame);

    // Candle light (initially off)
    const light = new THREE.PointLight(0xff4500, 0, 3);
    light.position.y = 0.6;
    candleGroup.add(light);

    candleGroup.position.set(x, y, z);
    candleGroup.name = `candle-${index}`;
    candleGroup.userData = { lit: false, index: index };
    
    scene.add(candleGroup);
    candles.push(candleGroup);
}

// Start game function
function startGame() {
    initAudio();
    initScene();
    
    document.getElementById('start-menu').classList.add('hidden');
    document.getElementById('ui-overlay').style.display = 'block';
    document.getElementById('instructions').style.display = 'block';
    
    gameStarted = true;
    playAmbientSound();
    
    // Request pointer lock
    document.body.requestPointerLock();
    
    animate();
}

// Handle keyboard input
document.addEventListener('keydown', (e) => {
    keys[e.code] = true;
});

document.addEventListener('keyup', (e) => {
    keys[e.code] = false;
});

// Handle mouse movement for camera
document.addEventListener('mousemove', (e) => {
    if (!mouseLocked || !gameStarted) return;
    
    const sensitivity = 0.002;
    camera.rotation.y -= e.movementX * sensitivity;
    camera.rotation.x -= e.movementY * sensitivity;
    
    // Limit vertical look
    camera.rotation.x = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, camera.rotation.x));
});

// Handle pointer lock
document.addEventListener('pointerlockchange', () => {
    mouseLocked = document.pointerLockElement === document.body;
});

// Handle click for lighting candles
document.addEventListener('click', () => {
    if (!gameStarted || !mouseLocked) {
        if (gameStarted && !mouseLocked) {
            document.body.requestPointerLock();
        }
        return;
    }
    
    // Check for candle interaction
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    
    candles.forEach(candle => {
        if (!candle.userData.lit) {
            const intersects = raycaster.intersectObject(candle, true);
            if (intersects.length > 0 && intersects[0].distance < 3) {
                lightCandle(candle);
            }
        }
    });
});

// Light a candle
function lightCandle(candle) {
    candle.userData.lit = true;
    candlesLit++;
    
    // Update flame appearance
    const flame = candle.getObjectByName('flame');
    if (flame) {
        flame.material.opacity = 1;
        
        // Animate flame
        animateFlame(flame);
    }
    
    // Turn on light
    candle.children.forEach(child => {
        if (child.isPointLight) {
            child.intensity = 1;
        }
    });
    
    playCandleSound();
    updateUI();
    
    // Check if all candles are lit
    if (candlesLit >= totalCandles) {
        showMessage("The door opens...");
        setTimeout(transitionToRoom2, 2000);
    }
}

// Animate flame
function animateFlame(flame) {
    if (!flame) return;
    
    setInterval(() => {
        if (flame.scale) {
            const flicker = 0.8 + Math.random() * 0.4;
            flame.scale.set(flicker, flicker, flicker);
        }
    }, 100);
}

// Update UI
function updateUI() {
    document.getElementById('candle-counter').textContent = `🕯️ Candles Lit: ${candlesLit}/${totalCandles}`;
}

// Show message
function showMessage(text) {
    const msgDiv = document.getElementById('message');
    msgDiv.textContent = text;
    msgDiv.style.display = 'block';
}

// Hide message
function hideMessage() {
    document.getElementById('message').style.display = 'none';
}

// Transition to room 2
function transitionToRoom2() {
    hideMessage();
    
    // Remove room 1 objects
    roomObjects.forEach(obj => scene.remove(obj));
    candles.forEach(candle => scene.remove(candle));
    roomObjects = [];
    candles = [];
    
    // Move player to room 2
    player.x = 0;
    player.z = 5;
    camera.position.set(player.x, player.y, player.z);
    
    createRoom2();
    currentRoom = 2;
    
    // Trigger jumpscare after a delay
    setTimeout(triggerJumpscare, 1500);
}

// Create room 2
function createRoom2() {
    // Similar structure but different appearance
    const floorGeometry = new THREE.PlaneGeometry(20, 20);
    const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x1a0a0a, roughness: 0.8 });
    const floor = new THREE.Mesh(floorGeometry, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    roomObjects.push(floor);

    const ceilingGeometry = new THREE.PlaneGeometry(20, 20);
    const ceilingMaterial = new THREE.MeshStandardMaterial({ color: 0x0f0505 });
    const ceiling = new THREE.Mesh(ceilingGeometry, ceilingMaterial);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 4;
    scene.add(ceiling);
    roomObjects.push(ceiling);

    const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x2a0a0a, roughness: 0.9 });
    
    const walls = [
        { pos: [0, 2, -10], size: [20, 4, 0.5], rot: 0 },
        { pos: [0, 2, 10], size: [20, 4, 0.5], rot: 0 },
        { pos: [-10, 2, 0], size: [0.5, 4, 20], rot: Math.PI / 2 },
        { pos: [10, 2, 0], size: [0.5, 4, 20], rot: Math.PI / 2 }
    ];

    walls.forEach(wall => {
        const geometry = new THREE.BoxGeometry(...wall.size);
        const mesh = new THREE.Mesh(geometry, wallMaterial);
        mesh.position.set(...wall.pos);
        mesh.rotation.y = wall.rot;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        scene.add(mesh);
        roomObjects.push(mesh);
    });

    // Add some decorative elements for the romantic horror theme
    createHeartDecorations();
}

// Create heart decorations
function createHeartDecorations() {
    const heartShape = new THREE.Shape();
    const x = 0, y = 0;
    heartShape.moveTo(x + 0.25, y + 0.25);
    heartShape.bezierCurveTo(x + 0.25, y + 0.25, x + 0.20, y, x, y);
    heartShape.bezierCurveTo(x - 0.25, y, x - 0.25, y + 0.25, x - 0.25, y + 0.25);
    heartShape.bezierCurveTo(x - 0.25, y + 0.50, x - 0.20, y + 0.75, x, y + 0.75);
    heartShape.bezierCurveTo(x + 0.20, y + 0.75, x + 0.25, y + 0.50, x + 0.25, y + 0.25);

    const extrudeSettings = { depth: 0.1, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelSize: 0.05, bevelThickness: 0.05 };

    const heartGeometry = new THREE.ExtrudeGeometry(heartShape, extrudeSettings);
    const heartMaterial = new THREE.MeshStandardMaterial({ color: 0x8b0000, emissive: 0x330000 });

    for (let i = 0; i < 20; i++) {
        const heart = new THREE.Mesh(heartGeometry, heartMaterial);
        heart.position.set(
            (Math.random() - 0.5) * 15,
            1 + Math.random() * 2,
            (Math.random() - 0.5) * 15
        );
        heart.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        heart.scale.setScalar(0.5 + Math.random() * 0.5);
        scene.add(heart);
        roomObjects.push(heart);
    }
}

// Trigger jumpscare
function triggerJumpscare() {
    if (jumpscared) return;
    jumpscared = true;
    
    playJumpscareSound();
    
    // Flash red screen
    const originalBg = scene.background.clone();
    scene.background = new THREE.Color(0xff0000);
    
    // Shake camera violently
    let shakeCount = 0;
    const shakeInterval = setInterval(() => {
        camera.position.x += (Math.random() - 0.5) * 0.5;
        camera.position.y += (Math.random() - 0.5) * 0.5;
        camera.position.z += (Math.random() - 0.5) * 0.5;
        shakeCount++;
        
        if (shakeCount >= 10) {
            clearInterval(shakeInterval);
            scene.background = originalBg;
            
            // Reset camera position
            camera.position.set(player.x, player.y, player.z);
            
            // Show final message and transition to love scene
            setTimeout(showLoveScene, 1000);
        }
    }, 50);
}

// Show love scene
function showLoveScene() {
    showMessage("Happy 18th Birthday Aysia! ❤️\nTogether since March 23\nThis horror love story is just beginning...");
    gameOver = true;
    playRomanticMusic();
    
    // Change scene to romantic atmosphere
    scene.background = new THREE.Color(0x1a0a0a);
    scene.fog.color.setHex(0x1a0a0a);
    
    // Add more hearts and romantic elements
    createMoreHearts();
}

// Create more hearts for the love scene
function createMoreHearts() {
    const heartShape = new THREE.Shape();
    const x = 0, y = 0;
    heartShape.moveTo(x + 0.25, y + 0.25);
    heartShape.bezierCurveTo(x + 0.25, y + 0.25, x + 0.20, y, x, y);
    heartShape.bezierCurveTo(x - 0.25, y, x - 0.25, y + 0.25, x - 0.25, y + 0.25);
    heartShape.bezierCurveTo(x - 0.25, y + 0.50, x - 0.20, y + 0.75, x, y + 0.75);
    heartShape.bezierCurveTo(x + 0.20, y + 0.75, x + 0.25, y + 0.50, x + 0.25, y + 0.25);

    const extrudeSettings = { depth: 0.1, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelSize: 0.05, bevelThickness: 0.05 };
    const heartGeometry = new THREE.ExtrudeGeometry(heartShape, extrudeSettings);
    const heartMaterial = new THREE.MeshStandardMaterial({ 
        color: 0xff0000, 
        emissive: 0xff0000,
        emissiveIntensity: 0.5
    });

    for (let i = 0; i < 50; i++) {
        const heart = new THREE.Mesh(heartGeometry, heartMaterial);
        heart.position.set(
            (Math.random() - 0.5) * 18,
            0.5 + Math.random() * 3,
            (Math.random() - 0.5) * 18
        );
        heart.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        heart.scale.setScalar(0.3 + Math.random() * 0.7);
        scene.add(heart);
        
        // Animate hearts floating
        animateHeart(heart);
    }
}

// Animate heart floating
function animateHeart(heart) {
    const speed = 0.5 + Math.random() * 0.5;
    const amplitude = 0.5 + Math.random() * 0.5;
    const offset = Math.random() * Math.PI * 2;
    
    setInterval(() => {
        if (heart.position) {
            heart.position.y += Math.sin(Date.now() * 0.001 * speed + offset) * 0.01 * amplitude;
            heart.rotation.y += 0.01;
        }
    }, 50);
}

// Player movement
function updatePlayer() {
    if (!gameStarted || gameOver) return;
    
    const moveSpeed = 0.1;
    const direction = new THREE.Vector3();
    
    // Get forward and right vectors from camera
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    forward.y = 0;
    forward.normalize();
    
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    right.y = 0;
    right.normalize();
    
    if (keys['KeyW'] || keys['ArrowUp']) {
        player.x += forward.x * moveSpeed;
        player.z += forward.z * moveSpeed;
    }
    if (keys['KeyS'] || keys['ArrowDown']) {
        player.x -= forward.x * moveSpeed;
        player.z -= forward.z * moveSpeed;
    }
    if (keys['KeyA'] || keys['ArrowLeft']) {
        player.x -= right.x * moveSpeed;
        player.z -= right.z * moveSpeed;
    }
    if (keys['KeyD'] || keys['ArrowRight']) {
        player.x += right.x * moveSpeed;
        player.z += right.z * moveSpeed;
    }
    
    // Boundary checks for room 1
    if (currentRoom === 1) {
        player.x = Math.max(-9, Math.min(9, player.x));
        player.z = Math.max(-9, Math.min(9, player.z));
    } else if (currentRoom === 2) {
        player.x = Math.max(-9, Math.min(9, player.x));
        player.z = Math.max(-9, Math.min(9, player.z));
    }
    
    camera.position.set(player.x, player.y, player.z);
}

// Animation loop
function animate() {
    requestAnimationFrame(animate);
    
    updatePlayer();
    
    // Animate any lit candles
    candles.forEach(candle => {
        if (candle.userData.lit) {
            const flame = candle.getObjectByName('flame');
            if (flame && flame.material) {
                flame.material.opacity = 0.8 + Math.random() * 0.4;
            }
        }
    });
    
    renderer.render(scene, camera);
}

// Handle window resize
window.addEventListener('resize', () => {
    if (camera && renderer) {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    }
});
