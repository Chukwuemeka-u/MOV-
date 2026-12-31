// =====================================
// MOVÉ — MOBILE NAVIGATION
// =====================================

const menuToggle = document.querySelector(”.menu-toggle”);
const navLinks = document.querySelector(”.nav-links”);

menuToggle.addEventListener(“click”, () => {
navLinks.classList.toggle(“active”);

menuToggle.textContent = navLinks.classList.contains("active")
    ? "✕"
    : "☰";

});

// =====================================
// MOVÉ — SLIDE TO GET STARTED
// =====================================

const slideButton = document.querySelector(”.hero-slide”);
const welcomeScreen = document.querySelector(”#welcome-screen”);
const closeWelcome = document.querySelector(”#close-welcome”);

let isDragging = false;
let startX = 0;

slideButton.addEventListener(“pointerdown”, (event) => {
isDragging = true;
startX = event.clientX;

slideButton.setPointerCapture(event.pointerId);

});

slideButton.addEventListener(“pointermove”, (event) => {

if (!isDragging) return;
const distance = event.clientX - startX;
if (distance > 100) {
    isDragging = false;
    welcomeScreen.classList.add("active");
    document.body.style.overflow = "hidden";
}

});

slideButton.addEventListener(“pointerup”, () => {
isDragging = false;
});

slideButton.addEventListener(“pointercancel”, () => {
isDragging = false;
});

closeWelcome.addEventListener(“click”, () => {
welcomeScreen.classList.remove(“active”);
document.body.style.overflow = “”;
});

// =====================================
// MOVÉ — CATEGORY CAROUSEL
// =====================================

const categoryCarousel = document.querySelector(”.category-carousel”);

let carouselDragging = false;
let carouselStartX = 0;
let carouselScrollLeft = 0;

categoryCarousel.addEventListener(“pointerdown”, (event) => {

carouselDragging = true;
carouselStartX = event.clientX;
carouselScrollLeft = categoryCarousel.scrollLeft;

});

categoryCarousel.addEventListener(“pointermove”, (event) => {

if (!carouselDragging) return;
const distance = event.clientX - carouselStartX;
categoryCarousel.scrollLeft = carouselScrollLeft - distance;

});

categoryCarousel.addEventListener(“pointerup”, () => {
carouselDragging = false;
});

categoryCarousel.addEventListener(“pointerleave”, () => {
carouselDragging = false;
});

categoryCarousel.addEventListener(“pointercancel”, () => {
carouselDragging = false;
});

// =====================================
// MOVÉ — SMOOTH NAVIGATION
// =====================================

document.querySelectorAll(”.nav-links a”).forEach(link => {

link.addEventListener("click", () => {
    navLinks.classList.remove("active");
    menuToggle.textContent = "☰";
});

});
