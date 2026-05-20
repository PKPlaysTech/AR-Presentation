let introScene, introCamera, introRenderer;
let particleSystem;
let targetPositions = [];
let randomPositions = [];
let particleState = 'dispersed'; // 'dispersed' or 'formed'
let textShown = false;

function initIntro() {
    const container = document.getElementById('intro-container');
    
    introScene = new THREE.Scene();
    introCamera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    if (introCamera.aspect < 1) {
        introCamera.position.z = 200 / introCamera.aspect;
    } else {
        introCamera.position.z = 200;
    }

    const axesHelper = new THREE.AxesHelper(100);
    introScene.add(axesHelper);

    introRenderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    introRenderer.outputColorSpace = THREE.SRGBColorSpace; // For proper color rendering
    introRenderer.setSize(window.innerWidth, window.innerHeight);
    introRenderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(introRenderer.domElement);

    // Load Image and create particles
    const img = new Image();
    img.src = 'images.png';
    img.onload = () => {
        createParticlesFromImage(img);
    };

    window.addEventListener('resize', onIntroResize, false);
    
    animateIntro();
}

function createParticlesFromImage(img) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    // Scale down image to avoid too many particles
    const maxSize = 200;
    let width = img.width;
    let height = img.height;
    if (width > maxSize || height > maxSize) {
        const ratio = Math.min(maxSize / width, maxSize / height);
        width = Math.floor(width * ratio);
        height = Math.floor(height * ratio);
    }
    
    canvas.width = width;
    canvas.height = height;
    ctx.drawImage(img, 0, 0, width, height);
    
    const imgData = ctx.getImageData(0, 0, width, height).data;
    
    const geometry = new THREE.BufferGeometry();
    const positions = [];
    const colors = [];
    
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const index = (y * width + x) * 4;
            const r = imgData[index];
            const g = imgData[index + 1];
            const b = imgData[index + 2];
            const a = imgData[index + 3];
            
            // Only create particle if pixel is opaque enough
            if (a > 128) {
                // Map pixel coordinates to 3D space centered
                const pX = (x - width / 2) * 1.5;
                const pY = -(y - height / 2) * 1.5;
                const pZ = 0;
                
                targetPositions.push(pX, pY, pZ);
                
                // Random dispersed positions
                const rX = (Math.random() - 0.5) * window.innerWidth;
                const rY = (Math.random() - 0.5) * window.innerHeight;
                const rZ = (Math.random() - 0.5) * 500;
                randomPositions.push(rX, rY, rZ);
                
                // Initially dispersed
                positions.push(rX, rY, rZ);
                
                // Convert sRGB (Canvas) to Linear (Three.js internal) for accurate colors
                const color = new THREE.Color(r / 255, g / 255, b / 255);
                if (color.convertSRGBToLinear) color.convertSRGBToLinear();
                colors.push(color.r, color.g, color.b);
            }
        }
    }
    
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    
    // Custom material for particles matching original image
    const material = new THREE.PointsMaterial({
        size: 2,
        vertexColors: true,
        transparent: true,
        opacity: 1.0,
        sizeAttenuation: true,
        depthWrite: false
    });
    
    particleSystem = new THREE.Points(geometry, material);
    introScene.add(particleSystem);
}

function disperseParticles() {
    if (!particleSystem || particleState === 'dispersed') return;
    particleState = 'dispersed';
    
    const positions = particleSystem.geometry.attributes.position.array;
    for (let i = 0; i < positions.length; i += 3) {
        new TWEEN.Tween(positions)
            .to({
                [i]: randomPositions[i],
                [i+1]: randomPositions[i+1],
                [i+2]: randomPositions[i+2]
            }, 1000 + Math.random() * 1000)
            .easing(TWEEN.Easing.Quadratic.Out)
            .onUpdate(() => {
                particleSystem.geometry.attributes.position.needsUpdate = true;
            })
            .start();
    }
}

function formImage() {
    if (!particleSystem || particleState === 'formed') return;
    particleState = 'formed';
    
    const positions = particleSystem.geometry.attributes.position.array;
    for (let i = 0; i < positions.length; i += 3) {
        new TWEEN.Tween(positions)
            .to({
                [i]: targetPositions[i],
                [i+1]: targetPositions[i+1],
                [i+2]: targetPositions[i+2]
            }, 1500 + Math.random() * 1000)
            .easing(TWEEN.Easing.Cubic.InOut)
            .onUpdate(() => {
                particleSystem.geometry.attributes.position.needsUpdate = true;
            })
            .start();
    }
}

function triggerWelcomeText(handX) {
    if (textShown) return;
    textShown = true;
    
    const textEl = document.getElementById('welcome-text');
    textEl.style.opacity = 1;
    
    // Calculate CSS left based on handX mapping (0-width)
    // handX comes from map(rawX, ...), we'll animate it via CSS
    textEl.style.left = '50%';
    textEl.style.transform = 'translate(-50%, -50%)';
    textEl.style.transition = 'left 2s cubic-bezier(0.1, 0.7, 0.1, 1), opacity 0.5s';
    
    // Transition to main sketch after 4 seconds
    setTimeout(() => {
        transitionToForest();
    }, 4000);
}

function transitionToForest() {
    if (window.appState === 'forest') return;
    
    const textEl = document.getElementById('welcome-text');
    if (textEl) textEl.style.opacity = 0;
    
    const introEl = document.getElementById('intro-container');
    if (introEl) {
        introEl.style.transition = 'opacity 1s';
        introEl.style.opacity = 0;
        setTimeout(() => {
            introEl.style.display = 'none';
        }, 1000);
    }
    
    const uiEl = document.getElementById('ui-container');
    if (uiEl) {
        uiEl.style.display = 'flex';
        uiEl.style.opacity = 0;
        uiEl.style.transition = 'opacity 1s';
        setTimeout(() => {
            uiEl.style.opacity = 1;
        }, 100);
    }
    
    window.appState = 'forest';
}

function onIntroResize() {
    if(introCamera && introRenderer) {
        introCamera.aspect = window.innerWidth / window.innerHeight;
        if (introCamera.aspect < 1) {
            introCamera.position.z = 200 / introCamera.aspect;
        } else {
            introCamera.position.z = 200;
        }
        introCamera.updateProjectionMatrix();
        introRenderer.setSize(window.innerWidth, window.innerHeight);
    }
}

function animateIntro() {
    if (window.appState === 'forest') return; // Stop rendering when done
    requestAnimationFrame(animateIntro);
    TWEEN.update();
    
    if (particleSystem) {
        // Slow rotation for ambient feel
        particleSystem.rotation.y += 0.001;
    }
    
    if (introRenderer && introScene && introCamera) {
        introRenderer.render(introScene, introCamera);
    }
}

// Start Three.js
initIntro();
