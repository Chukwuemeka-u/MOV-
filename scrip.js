document.addEventListener("DOMContentLoaded", () => {

    // =====================================
    // 1. NOTIFICATION SYSTEM
    // =====================================

    const toast = document.createElement("div");

    toast.className = "werk-toast";

    toast.style.cssText = `
        position: fixed;
        bottom: 25px;
        left: 50%;
        transform: translate(-50%, 20px);
        background: #f5f5f5;
        color: #111;
        padding: 14px 22px;
        border-radius: 8px;
        font-size: 14px;
        z-index: 99999;
        opacity: 0;
        pointer-events: none;
        transition: all 0.3s ease;
        max-width: 90%;
        text-align: center;
    `;

    document.body.appendChild(toast);

    let toastTimer;

    function showToast(message) {
        toast.textContent = message;
        toast.style.opacity = "1";
        toast.style.transform = "translate(-50%, 0)";

        clearTimeout(toastTimer);

        toastTimer = setTimeout(() => {
            toast.style.opacity = "0";
            toast.style.transform = "translate(-50%, 20px)";
        }, 3000);
    }


    // =====================================
    // 2. HERO BACKGROUND VIDEO
    // =====================================

    const heroVideo = document.querySelector(".hero-film video");
    const videoButton = document.querySelector(".film-toggle");

    if (heroVideo && videoButton) {

        const reducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

        heroVideo.muted = true;
        heroVideo.playsInline = true;

        function updateVideoButton(isPlaying) {

            videoButton.classList.toggle("paused", !isPlaying);

            videoButton.setAttribute(
                "aria-label",
                isPlaying
                    ? "Pause background video"
                    : "Play background video"
            );
        }

        if (!reducedMotion) {
            heroVideo.play()
                .then(() => updateVideoButton(true))
                .catch(() => updateVideoButton(false));
        }

        videoButton.addEventListener("click", () => {

            if (heroVideo.paused) {

                heroVideo.play()
                    .then(() => updateVideoButton(true))
                    .catch(() => {
                        showToast("Video playback is unavailable.");
                    });

            } else {

                heroVideo.pause();
                updateVideoButton(false);

            }

        });

    }


    // =====================================
    // 3. GET STARTED DROPDOWN
    // =====================================

    const dropdownButton = document.querySelector(
        ".nav-category-labels button"
    );

    if (dropdownButton) {

        const dropdown = document.createElement("div");

        dropdown.className = "werk-dropdown";

        dropdown.style.cssText = `
            position: absolute;
            top: calc(100% + 12px);
            right: 0;
            width: 230px;
            background: #171717;
            border: 1px solid #333;
            border-radius: 12px;
            padding: 10px;
            z-index: 9999;
            display: none;
            box-shadow: 0 15px 40px rgba(0,0,0,.35);
        `;

        const menuItems = [
            {
                label: "Explore dance services",
                target: "#sales"
            },
            {
                label: "Marketing tools",
                target: "#marketing"
            },
            {
                label: "Pricing plans",
                target: "#pricing"
            },
            {
                label: "Get started",
                target: "#start"
            }
        ];

        menuItems.forEach(item => {

            const link = document.createElement("a");

            link.href = item.target;
            link.textContent = item.label;

            link.style.cssText = `
                display: block;
                padding: 12px;
                color: white;
                text-decoration: none;
                font-size: 14px;
                border-radius: 7px;
                transition: background .2s ease;
            `;

            link.addEventListener("mouseenter", () => {
                link.style.background = "#292929";
            });

            link.addEventListener("mouseleave", () => {
                link.style.background = "transparent";
            });

            link.addEventListener("click", () => {
                dropdown.style.display = "none";
                dropdownButton.setAttribute("aria-expanded", "false");
            });

            dropdown.appendChild(link);

        });

        const dropdownParent = dropdownButton.parentElement;

        dropdownParent.style.position = "relative";
        dropdownParent.appendChild(dropdown);

        dropdownButton.addEventListener("click", (event) => {

            event.stopPropagation();

            const isOpen = dropdown.style.display === "block";

            dropdown.style.display = isOpen ? "none" : "block";

            dropdownButton.setAttribute(
                "aria-expanded",
                String(!isOpen)
            );

        });

        document.addEventListener("click", (event) => {

            if (!dropdownParent.contains(event.target)) {

                dropdown.style.display = "none";

                dropdownButton.setAttribute(
                    "aria-expanded",
                    "false"
                );

            }

        });

        document.addEventListener("keydown", (event) => {

            if (event.key === "Escape") {

                dropdown.style.display = "none";

                dropdownButton.setAttribute(
                    "aria-expanded",
                    "false"
                );

            }

        });

    }


    // =====================================
    // 4. DANCE STORE USERNAME FORM
    // =====================================

    const claimForms = document.querySelectorAll(".claim");

    claimForms.forEach(form => {

        const input = form.querySelector('input[name="handle"]');

        const status = form.parentElement.querySelector(".claim-status");

        const submitButton = form.querySelector(
            'button[type="submit"]'
        );

        if (!input) return;

        input.addEventListener("input", () => {

            input.value = input.value
                .toLowerCase()
                .replace(/[^a-z0-9-]/g, "")
                .replace(/^-+|-+$/g, "");

        });

        form.addEventListener("submit", (event) => {

            event.preventDefault();

            const username = input.value.trim();

            if (!username) {

                showToast("Please enter a dance-store username.");

                input.focus();

                return;

            }

            if (username.length < 3) {

                showToast("Your username must contain at least 3 characters.");

                input.focus();

                return;

            }

            if (username.length > 30) {

                showToast("Your username is too long.");

                input.focus();

                return;

            }

            if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(username)) {

                showToast("Please use letters, numbers, and single hyphens.");

                input.focus();

                return;

            }

            if (status) {

                status.textContent =
                    `Your link preview: werk.dance/${username}`;

                status.dataset.state = "success";

            }

            showToast(
                `Username formatted: werk.dance/${username}`
            );

            /*
             * IMPORTANT:
             * This is a front-end demonstration.
             * Connect a backend to check username availability
             * and create an actual user account.
             */

        });

    });


    // =====================================
    // 5. CTA BUTTON NAVIGATION
    // =====================================

    const ctaButtons = document.querySelectorAll(
        ".hero-store, .final .btn, #pricing .btn"
    );

    ctaButtons.forEach(button => {

        button.addEventListener("click", (event) => {

            const target = button.getAttribute("href");

            if (target && target.startsWith("#")) {

                const section = document.querySelector(target);

                if (section) {

                    event.preventDefault();

                    section.scrollIntoView({
                        behavior: "smooth",
                        block: "start"
                    });

                }

            }

        });

    });


    // =====================================
    // 6. LOGIN BUTTON
    // =====================================

    const loginButton = document.querySelector(".login-button");

    if (loginButton) {

        loginButton.addEventListener("click", () => {

            showToast(
                "Login will be available once authentication is connected."
            );

        });

    }


    // =====================================
    // 7. SCROLL REVEAL ANIMATIONS
    // =====================================

    const revealElements = document.querySelectorAll(
        ".chapter, .noho, .final"
    );

    const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    if ("IntersectionObserver" in window && !prefersReducedMotion) {

        const observer = new IntersectionObserver(
            (entries, observerInstance) => {

                entries.forEach(entry => {

                    if (entry.isIntersecting) {

                        entry.target.style.opacity = "1";
                        entry.target.style.transform = "translateY(0)";

                        observerInstance.unobserve(entry.target);

                    }

                });

            },
            {
                threshold: 0.12
            }
        );

        revealElements.forEach(element => {

            element.style.opacity = "0";
            element.style.transform = "translateY(25px)";
            element.style.transition =
                "opacity .7s ease, transform .7s ease";

            observer.observe(element);

        });

    }


    // =====================================
    // 8. CURRENT YEAR
    // =====================================

    document.querySelectorAll("[data-current-year]").forEach(element => {

        element.textContent = new Date().getFullYear();

    });


    console.log("Werk-style website JavaScript loaded successfully.");

});
