/* ===================================
   Café Lambreta - Main JavaScript
   3D Coffee Animation & Scroll Interactions
   =================================== */

// ===================================
// Initialize GSAP
// ===================================
gsap.registerPlugin(ScrollTrigger);

// ===================================
// DOM Elements
// ===================================
const nav = document.querySelector('.nav');
const navToggle = document.querySelector('.nav-toggle');
const navLinks = document.querySelector('.nav-links');
const coffeeContainer = document.getElementById('coffee-canvas-container');
const coffeeCanvas = document.getElementById('coffee-canvas');

// ===================================
// Navigation
// ===================================
function initNavigation() {
    let lastScroll = 0;
    
    window.addEventListener('scroll', () => {
        const currentScroll = window.pageYOffset;
        
        if (currentScroll > 100) {
            nav.classList.add('scrolled');
        } else {
            nav.classList.remove('scrolled');
        }
        
        lastScroll = currentScroll;
    });
    
    navToggle.addEventListener('click', () => {
        navLinks.classList.toggle('active');
        navToggle.classList.toggle('active');
    });
    
    navLinks.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            navLinks.classList.remove('active');
            navToggle.classList.remove('active');
        });
    });
}

// ===================================
// 3D Coffee Cup with Three.js - OBJ Loader
// ===================================
let scene, camera, renderer, coffeeCup;
let mouseX = 0, mouseY = 0;
let scrollProgress = 0;
let initialScale = 1;

function init3DCoffee() {
    if (window.innerWidth < 1024) return;
    
    // Scene setup
    scene = new THREE.Scene();
    
    // Camera
    camera = new THREE.PerspectiveCamera(45, coffeeCanvas.clientWidth / coffeeCanvas.clientHeight, 0.1, 1000);
    camera.position.z = 8;
    camera.position.y = 1;
    
    // Renderer
    renderer = new THREE.WebGLRenderer({
        canvas: coffeeCanvas,
        alpha: true,
        antialias: true
    });
    renderer.setSize(coffeeCanvas.clientWidth, coffeeCanvas.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    
    // Enhanced Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);
    
    const mainLight = new THREE.DirectionalLight(0xffffff, 1);
    mainLight.position.set(5, 10, 7);
    mainLight.castShadow = true;
    scene.add(mainLight);
    
    const fillLight = new THREE.DirectionalLight(0xc4a77d, 0.5);
    fillLight.position.set(-5, 5, -5);
    scene.add(fillLight);
    
    const rimLight = new THREE.PointLight(0xffeedd, 0.8);
    rimLight.position.set(0, 5, -5);
    scene.add(rimLight);
    
    // Load OBJ with MTL
    loadCoffeeModel();
    
    // Mouse movement
    document.addEventListener('mousemove', onMouseMove);
    
    // Window resize
    window.addEventListener('resize', onWindowResize);
    
    // Start animation
    animate();
    
    // Setup scroll animation
    setupScrollAnimation();
}

function loadCoffeeModel() {
    const mtlLoader = new THREE.MTLLoader();
    
    mtlLoader.load('coffee_cup_obj.mtl', (materials) => {
        materials.preload();
        
        const objLoader = new THREE.OBJLoader();
        objLoader.setMaterials(materials);
        
        objLoader.load('coffee_cup_obj.obj', (object) => {
            coffeeCup = object;
            
            // Apply beautiful ceramic material
            const cupMaterial = new THREE.MeshStandardMaterial({
                color: 0xf5f0e8,
                roughness: 0.15,
                metalness: 0.05,
                envMapIntensity: 1
            });
            
            coffeeCup.traverse((child) => {
                if (child.isMesh) {
                    child.material = cupMaterial;
                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });
            
            // Center and scale the model
            const box = new THREE.Box3().setFromObject(coffeeCup);
            const center = box.getCenter(new THREE.Vector3());
            const size = box.getSize(new THREE.Vector3());
            
            const maxDim = Math.max(size.x, size.y, size.z);
            const scale = 3.5 / maxDim;
            initialScale = scale;
            coffeeCup.scale.setScalar(scale);
            
            coffeeCup.position.x = -center.x * scale;
            coffeeCup.position.y = -center.y * scale;
            coffeeCup.position.z = -center.z * scale;
            
            // Initial rotation
            coffeeCup.rotation.x = 0.3;
            coffeeCup.rotation.y = -0.5;
            
            scene.add(coffeeCup);
            
            console.log('Coffee cup model loaded successfully');
        }, 
        (xhr) => {
            console.log((xhr.loaded / xhr.total * 100) + '% loaded');
        },
        (error) => {
            console.error('Error loading OBJ:', error);
            createProceduralCoffeeCup();
        });
    }, 
    undefined,
    (error) => {
        console.error('Error loading MTL:', error);
        loadOBJWithoutMTL();
    });
}

function loadOBJWithoutMTL() {
    const objLoader = new THREE.OBJLoader();
    
    const cupMaterial = new THREE.MeshStandardMaterial({
        color: 0xf5f0e8,
        roughness: 0.15,
        metalness: 0.05
    });
    
    objLoader.load('coffee_cup_obj.obj', (object) => {
        coffeeCup = object;
        
        coffeeCup.traverse((child) => {
            if (child.isMesh) {
                child.material = cupMaterial;
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });
        
        // Center and scale
        const box = new THREE.Box3().setFromObject(coffeeCup);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        
        const maxDim = Math.max(size.x, size.y, size.z);
        const scale = 3.5 / maxDim;
        initialScale = scale;
        coffeeCup.scale.setScalar(scale);
        
        coffeeCup.position.x = -center.x * scale;
        coffeeCup.position.y = -center.y * scale;
        coffeeCup.position.z = -center.z * scale;
        
        coffeeCup.rotation.x = 0.3;
        coffeeCup.rotation.y = -0.5;
        
        scene.add(coffeeCup);
    },
    undefined,
    (error) => {
        console.error('Error loading OBJ without MTL:', error);
        createProceduralCoffeeCup();
    });
}

function createProceduralCoffeeCup() {
    // Fallback procedural coffee cup
    coffeeCup = new THREE.Group();
    
    const cupMaterial = new THREE.MeshStandardMaterial({
        color: 0xf5f0e8,
        roughness: 0.15,
        metalness: 0.05
    });
    
    // Cup body
    const cupPoints = [];
    for (let i = 0; i < 15; i++) {
        const t = i / 14;
        const radius = 0.7 + Math.sin(t * Math.PI * 0.3) * 0.15;
        const y = t * 1.8 - 0.9;
        cupPoints.push(new THREE.Vector2(radius, y));
    }
    
    const cupGeometry = new THREE.LatheGeometry(cupPoints, 64);
    const cup = new THREE.Mesh(cupGeometry, cupMaterial);
    coffeeCup.add(cup);
    
    // Coffee
    const coffeeMaterial = new THREE.MeshStandardMaterial({
        color: 0x3d2314,
        roughness: 0.3,
        metalness: 0
    });
    const coffeeGeometry = new THREE.CylinderGeometry(0.65, 0.65, 0.05, 64);
    const coffee = new THREE.Mesh(coffeeGeometry, coffeeMaterial);
    coffee.position.y = 0.75;
    coffeeCup.add(coffee);
    
    // Handle
    const handleCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.75, 0.4, 0),
        new THREE.Vector3(1.1, 0.4, 0),
        new THREE.Vector3(1.2, 0, 0),
        new THREE.Vector3(1.1, -0.4, 0),
        new THREE.Vector3(0.75, -0.4, 0)
    ]);
    const handleGeometry = new THREE.TubeGeometry(handleCurve, 32, 0.08, 16, false);
    const handle = new THREE.Mesh(handleGeometry, cupMaterial);
    coffeeCup.add(handle);
    
    // Saucer
    const saucerGeometry = new THREE.CylinderGeometry(1.3, 1.4, 0.1, 64);
    const saucer = new THREE.Mesh(saucerGeometry, cupMaterial);
    saucer.position.y = -1;
    coffeeCup.add(saucer);
    
    initialScale = 1.5;
    coffeeCup.scale.set(1.5, 1.5, 1.5);
    coffeeCup.rotation.x = 0.3;
    coffeeCup.rotation.y = -0.5;
    
    scene.add(coffeeCup);
}

function setupScrollAnimation() {
    // Show coffee after scrolling past hero
    ScrollTrigger.create({
        trigger: '#about',
        start: 'top 90%',
        onEnter: () => {
            coffeeContainer.classList.add('visible');
        },
        onLeaveBack: () => {
            coffeeContainer.classList.remove('visible');
        }
    });
    
    // Main scroll animation - Coffee moves FAST from left to right
    ScrollTrigger.create({
        trigger: '#about',
        start: 'top bottom',
        endTrigger: '#instagram',
        end: 'bottom center',
        scrub: 0.3, // Faster scrub for quicker response
        onUpdate: (self) => {
            scrollProgress = self.progress;
            
            if (coffeeCup) {
                // FAST left to right movement (from -20% to 70% of viewport)
                const xPos = -20 + (scrollProgress * 90);
                coffeeContainer.style.left = xPos + '%';
                
                // Faster rotation with scroll
                const rotY = -0.5 + (scrollProgress * Math.PI * 3); // 3 full rotations
                const rotX = 0.3 + Math.sin(scrollProgress * Math.PI * 4) * 0.4;
                const rotZ = Math.sin(scrollProgress * Math.PI * 2) * 0.2;
                
                gsap.to(coffeeCup.rotation, {
                    y: rotY,
                    x: rotX,
                    z: rotZ,
                    duration: 0.2,
                    ease: 'power1.out'
                });
                
                // Vertical movement - wave pattern
                const yPos = Math.sin(scrollProgress * Math.PI * 4) * 0.8;
                gsap.to(coffeeCup.position, {
                    y: yPos,
                    duration: 0.2,
                    ease: 'power1.out'
                });
                
                // Scale pulsing as it moves
                const scaleMultiplier = 1 + Math.sin(scrollProgress * Math.PI * 2) * 0.3;
                const newScale = initialScale * scaleMultiplier;
                coffeeCup.scale.setScalar(newScale);
            }
        }
    });
    
    // Hide coffee at visit section
    ScrollTrigger.create({
        trigger: '#visit',
        start: 'top 60%',
        onEnter: () => {
            gsap.to(coffeeContainer, {
                opacity: 0,
                duration: 0.4
            });
        },
        onLeaveBack: () => {
            gsap.to(coffeeContainer, {
                opacity: 1,
                duration: 0.4
            });
        }
    });
}

function onMouseMove(event) {
    mouseX = (event.clientX / window.innerWidth) * 2 - 1;
    mouseY = -(event.clientY / window.innerHeight) * 2 + 1;
}

function onWindowResize() {
    if (window.innerWidth < 1024) {
        coffeeContainer.style.display = 'none';
        return;
    }
    
    coffeeContainer.style.display = 'block';
    camera.aspect = coffeeCanvas.clientWidth / coffeeCanvas.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(coffeeCanvas.clientWidth, coffeeCanvas.clientHeight);
}

function animate() {
    requestAnimationFrame(animate);
    
    if (coffeeCup) {
        // Subtle floating
        coffeeCup.position.y += Math.sin(Date.now() * 0.002) * 0.003;
        
        // Mouse influence (subtle)
        const targetRotY = coffeeCup.rotation.y + mouseX * 0.03;
        const targetRotX = coffeeCup.rotation.x + mouseY * 0.015;
        coffeeCup.rotation.y += (targetRotY - coffeeCup.rotation.y) * 0.01;
        coffeeCup.rotation.x += (targetRotX - coffeeCup.rotation.x) * 0.01;
    }
    
    renderer.render(scene, camera);
}

// ===================================
// Section Scroll Animations - Opposite Directions
// Content comes from opposite direction of coffee cup
// ===================================
function initScrollAnimations() {
    // About section - content from RIGHT (opposite to coffee coming from left)
    ScrollTrigger.create({
        trigger: '#about',
        start: 'top 70%',
        onEnter: () => {
            document.querySelector('.about-content')?.classList.add('animate');
            setTimeout(() => {
                document.querySelector('.about-features')?.classList.add('animate');
            }, 200);
        }
    });
    
    // Features individual animation from LEFT
    const features = document.querySelectorAll('.feature');
    features.forEach((feature, index) => {
        gsap.from(feature, {
            scrollTrigger: {
                trigger: feature,
                start: 'top 85%'
            },
            x: -100,
            opacity: 0,
            duration: 0.8,
            delay: index * 0.15,
            ease: 'power3.out'
        });
    });
    
    // Menu section - titles from LEFT (coffee now more to the right)
    ScrollTrigger.create({
        trigger: '#menu',
        start: 'top 70%',
        onEnter: () => {
            document.querySelector('#menu .section-tag')?.classList.add('animate');
            document.querySelector('#menu .section-title')?.classList.add('animate');
        }
    });
    
    // Menu categories from RIGHT
    const menuCategories = document.querySelectorAll('.menu-category');
    menuCategories.forEach((category, index) => {
        gsap.from(category, {
            scrollTrigger: {
                trigger: category,
                start: 'top 85%'
            },
            x: 120,
            opacity: 0,
            duration: 0.8,
            delay: index * 0.15,
            ease: 'power3.out'
        });
    });
    
    // Gallery section - titles from RIGHT (coffee moving further right)
    ScrollTrigger.create({
        trigger: '#gallery',
        start: 'top 70%',
        onEnter: () => {
            document.querySelector('#gallery .section-tag')?.classList.add('animate');
            document.querySelector('#gallery .section-title')?.classList.add('animate');
        }
    });
    
    // Gallery items from LEFT
    const galleryItems = document.querySelectorAll('.gallery-item');
    galleryItems.forEach((item, index) => {
        gsap.fromTo(item, 
            {
                x: -50,
                opacity: 0.3
            },
            {
                scrollTrigger: {
                    trigger: item,
                    start: 'top 95%'
                },
                x: 0,
                opacity: 1,
                duration: 0.6,
                delay: (index % 3) * 0.1,
                ease: 'power2.out'
            }
        );
    });
    
    // Instagram section - titles from LEFT
    ScrollTrigger.create({
        trigger: '#instagram',
        start: 'top 70%',
        onEnter: () => {
            document.querySelector('#instagram .section-tag')?.classList.add('animate');
            document.querySelector('#instagram .section-title')?.classList.add('animate');
        }
    });
    
    // Instagram posts from RIGHT
    const instaPosts = document.querySelectorAll('.instagram-post');
    instaPosts.forEach((post, index) => {
        gsap.from(post, {
            scrollTrigger: {
                trigger: '.instagram-fallback-grid',
                start: 'top 80%'
            },
            x: 80,
            scale: 0.9,
            opacity: 0,
            duration: 0.5,
            delay: index * 0.08,
            ease: 'back.out(1.2)'
        });
    });
    
    // Visit section
    gsap.from('.visit-info', {
        scrollTrigger: {
            trigger: '#visit',
            start: 'top 70%'
        },
        x: -100,
        opacity: 0,
        duration: 1,
        ease: 'power3.out'
    });
    
    gsap.from('.visit-map', {
        scrollTrigger: {
            trigger: '#visit',
            start: 'top 70%'
        },
        x: 100,
        opacity: 0,
        duration: 1,
        delay: 0.2,
        ease: 'power3.out'
    });
}

// ===================================
// Instagram Feed
// ===================================
function initInstagramFeed() {
    const feedContainer = document.querySelector('.instagram-fallback-grid');
    if (!feedContainer) return;
    
    const posts = feedContainer.querySelectorAll('.instagram-post');
    posts.forEach(post => {
        post.addEventListener('mouseenter', () => {
            gsap.to(post, {
                scale: 1.05,
                duration: 0.3,
                ease: 'power2.out'
            });
        });
        
        post.addEventListener('mouseleave', () => {
            gsap.to(post, {
                scale: 1,
                duration: 0.3,
                ease: 'power2.out'
            });
        });
    });
}

// ===================================
// Smooth Scroll
// ===================================
function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                const offsetTop = target.getBoundingClientRect().top + window.pageYOffset - 80;
                window.scrollTo({
                    top: offsetTop,
                    behavior: 'smooth'
                });
            }
        });
    });
}

// ===================================
// Parallax Effects
// ===================================
function initParallax() {
    const galleryItems = document.querySelectorAll('.gallery-item img');
    galleryItems.forEach(img => {
        gsap.to(img, {
            scrollTrigger: {
                trigger: img,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 1
            },
            y: -30,
            ease: 'none'
        });
    });
}

// ===================================
// Custom Cursor
// ===================================
function initCursorEffects() {
    if (window.innerWidth < 1024) return;
    
    const cursor = document.createElement('div');
    cursor.className = 'custom-cursor';
    cursor.style.cssText = `
        position: fixed;
        width: 20px;
        height: 20px;
        border: 1px solid rgba(196, 167, 125, 0.5);
        border-radius: 50%;
        pointer-events: none;
        z-index: 9999;
        transition: transform 0.15s ease, opacity 0.15s ease;
        mix-blend-mode: difference;
    `;
    document.body.appendChild(cursor);
    
    document.addEventListener('mousemove', (e) => {
        gsap.to(cursor, {
            x: e.clientX - 10,
            y: e.clientY - 10,
            duration: 0.1
        });
    });
    
    const interactiveElements = document.querySelectorAll('a, button, .instagram-post');
    interactiveElements.forEach(el => {
        el.addEventListener('mouseenter', () => {
            gsap.to(cursor, { scale: 2, opacity: 0.5, duration: 0.3 });
        });
        el.addEventListener('mouseleave', () => {
            gsap.to(cursor, { scale: 1, opacity: 1, duration: 0.3 });
        });
    });
}

// ===================================
// Initialize Everything
// ===================================
document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initSmoothScroll();
    init3DCoffee();
    initScrollAnimations();
    initParallax();
    initInstagramFeed();
    initCursorEffects();
    
    console.log('Café Lambreta website initialized');
});
