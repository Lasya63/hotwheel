const canvas = document.getElementById("hero-lightpass");
const context = canvas.getContext("2d");

const frameCount = 240;
const getFrameUrl = (index, scene) => {
    const folder = scene === 1 ? 'pics' : 'actual';
    return `${folder}/ezgif-frame-${(index + 1).toString().padStart(3, '0')}.jpg`;
};

let activeScene = 1;
const images1 = [];
const images2 = [];
let activeImages = images1;

const state = { frame: 0 };
let currentScroll = 0;
let targetScroll = 0;

let imagesLoaded = 0;
const loader = document.querySelector('.loader');
const progressEl = document.getElementById('progress');

const ESSENTIAL_COUNT = 5;
let initialized = false;

function forceInit() {
    if (initialized) return;
    initialized = true;
    
    loader.style.transition = 'opacity 0.5s';
    loader.style.opacity = '0';
    setTimeout(() => {
        loader.style.display = 'none';
    }, 500);
    
    init();
}

setTimeout(forceInit, 1500);

let essentialFramesLoaded = 0;

function loadSequence1() {
    for (let i = 0; i < frameCount; i++) {
        const img = new Image();
        img.onload = () => handleLoad1(i);
        img.onerror = () => handleLoad1(i);
        img.src = getFrameUrl(i, 1);
        images1.push(img);
    }
}

function handleLoad1(i) {
    imagesLoaded++;
    if (i < ESSENTIAL_COUNT) {
         essentialFramesLoaded++;
         if (essentialFramesLoaded === ESSENTIAL_COUNT) forceInit();
    }
    if (imagesLoaded <= frameCount && loader.style.display !== 'none' && progressEl) {
        progressEl.innerText = `${Math.floor((imagesLoaded / frameCount) * 100)}%`;
    }
    
    // Preload Scene 2 in background when Scene 1 finishes
    if (imagesLoaded === frameCount) {
        loadSequence2();
    }
}

function loadSequence2() {
    for (let i = 0; i < frameCount; i++) {
        const img = new Image();
        img.src = getFrameUrl(i, 2);
        images2.push(img);
    }
}

try {
    loadSequence1();
} catch (e) {
    forceInit();
}

function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    
    context.scale(dpr, dpr);
    render();
}

function drawImageCover(img, alpha = 1) {
    if (!img || !img.complete || img.naturalWidth === 0) return;
    
    const cw = window.innerWidth;
    const ch = window.innerHeight;

    const scale = Math.max(cw / img.width, ch / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    const x = (cw - w) / 2;
    const y = (ch - h) / 2;
    
    context.globalAlpha = alpha;
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(img, x, y, w, h);
    context.globalAlpha = 1;
}

function render() {
    const frameContent = Math.min(Math.max(state.frame, 0), frameCount - 1);
    const frameInt = Math.floor(frameContent);
    const frameFraction = frameContent - frameInt;
    
    context.clearRect(0, 0, window.innerWidth, window.innerHeight);
    
    drawImageCover(activeImages[frameInt], 1);
    
    if (frameFraction > 0.01 && frameInt + 1 < frameCount) {
        drawImageCover(activeImages[frameInt + 1], frameFraction);
    }
}

let isTransitioning = false;

window.startTransition = function() {
    if (isTransitioning || activeScene === 2) return;
    isTransitioning = true;
    
    const endPopup = document.getElementById("endPopup");
    const overlay = document.querySelector(".overlay");
    if (endPopup) endPopup.style.pointerEvents = 'none';
    
    // Parallax background shift illusion for Canvas
    canvas.style.transition = 'transform 1.2s cubic-bezier(0.16, 1, 0.3, 1)';
    canvas.style.transform = 'scale(1.1) translateY(-5vh)';
    
    // Trigger Ferrari Drop
    const transitionEl = document.getElementById('ferrari-transition');
    transitionEl.classList.add('drop');
    
    // Lock scroll
    document.body.style.overflow = 'hidden';
    
    // Midway through the drop (700ms), swap out scenes exactly when Ferrari covers the screen
    setTimeout(() => {
        activeScene = 2;
        activeImages = images2;
        
        // Reset canvas scale back for the new scene instantly
        canvas.style.transition = 'none';
        canvas.style.transform = 'scale(1) translateY(0)';
        
        // Reset scroll to top invisibly
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        targetScroll = 0;
        currentScroll = 0;
        state.frame = 0;
        
        // Force an immediate render of the new scene under the drop overlay
        render();
        
        // Start dissolve exactly as scene switches to prevent popping
        transitionEl.classList.add('dissolve');
        
        if (endPopup) endPopup.style.display = 'none';
        if (overlay) overlay.style.display = 'none'; // Nissan overlay removed permanently
        
        // Unlock scroll after effect clears
        setTimeout(() => {
            document.body.style.overflow = '';
            isTransitioning = false;
            transitionEl.style.display = 'none';
        }, 800);
        
    }, 600);
};

function updateScroll() {
    if (!isTransitioning) {
        currentScroll += (targetScroll - currentScroll) * 0.1;
        
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        let fraction = maxScroll > 0 ? currentScroll / maxScroll : 0;
        fraction = Math.max(0, Math.min(1, fraction));
        
        state.frame = fraction * (frameCount - 1);
        
        // Fade logic only for Scene 1
        if (activeScene === 1) {
            const overlay = document.querySelector(".overlay");
            if (overlay) overlay.style.opacity = Math.max(1 - (fraction * 5), 0);
            
            const endPopup = document.getElementById("endPopup");
            if (endPopup) {
                if (fraction >= 0.98) {
                    endPopup.style.opacity = 1;
                    endPopup.style.transform = "translate(-50%, -50%) scale(1)";
                    endPopup.style.pointerEvents = 'auto';
                } else {
                    endPopup.style.opacity = 0;
                    endPopup.style.transform = "translate(-50%, -50%) scale(0.9)";
                    endPopup.style.pointerEvents = 'none';
                }
            }
        }
    }

    render();
    requestAnimationFrame(updateScroll);
}

function init() {
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    
    window.addEventListener("scroll", () => {
        if (!isTransitioning) {
            targetScroll = window.scrollY;
        }
    }, { passive: true });
    
    targetScroll = window.scrollY;
    currentScroll = window.scrollY;
    
    updateScroll();
}
