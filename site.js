/* ============================================================ */
/* site.js — small scroll effects shared by every page.          */
/*                                                                */
/* Nothing here is required to read the site: if this file fails */
/* to load, every page still shows all of its content.           */
/*                                                                */
/* 1. Fade-up "reveal" as things scroll into view                */
/* 2. Header changes style once you scroll                       */
/* 3. Reading-progress bar at the top                            */
/* 4. Numbers that count up (data-count="12")                    */
/* 5. Timeline line that fills as you scroll (.timeline)         */
/* 6. Side table of contents that highlights the current section */
/* 7. Click a gallery photo to see it larger                     */
/* ============================================================ */

(function () {
    var root = document.documentElement;
    root.classList.add("js");

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---------- 1. Reveal on scroll ---------- */

    // Anything with class "reveal" fades up. These common blocks are
    // added automatically so project pages don't need extra markup.
    var autoReveal = document.querySelectorAll(
        ".project-card, .proj-desc, .proj-img-container, .proj-gallery, " +
        ".proj-code, .proj-video-container, .proj-pager"
    );
    autoReveal.forEach(function (el) {
        el.classList.add("reveal");
    });

    // Stagger cards in a grid so they arrive one after another.
    document.querySelectorAll(".portfolio, [data-stagger]").forEach(function (group) {
        Array.prototype.forEach.call(group.children, function (child, i) {
            child.style.setProperty("--reveal-delay", (i % 3) * 0.08 + "s");
        });
    });

    var revealItems = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window && !reduceMotion) {
        var revealObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-visible");
                    revealObserver.unobserve(entry.target);
                }
            });
        }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
        revealItems.forEach(function (el) {
            revealObserver.observe(el);
        });
    } else {
        revealItems.forEach(function (el) {
            el.classList.add("is-visible");
        });
    }

    /* ---------- 2 + 3 + 5. Scroll-linked effects ---------- */

    var header = document.querySelector(".header");
    var progress = document.createElement("div");
    progress.className = "scroll-progress";
    progress.setAttribute("aria-hidden", "true");
    document.body.appendChild(progress);

    var timelines = document.querySelectorAll(".timeline");
    var parallaxItems = reduceMotion ? [] : document.querySelectorAll("[data-parallax]");

    function onScroll() {
        var y = window.scrollY;
        var max = document.documentElement.scrollHeight - window.innerHeight;

        if (header) {
            header.classList.toggle("is-scrolled", y > 24);
        }

        progress.style.transform = "scaleX(" + (max > 0 ? y / max : 0) + ")";

        // Fill each timeline's line up to the middle of the screen.
        timelines.forEach(function (line) {
            var box = line.getBoundingClientRect();
            var middle = window.innerHeight * 0.6;
            var amount = (middle - box.top) / box.height;
            amount = Math.max(0, Math.min(1, amount));
            line.style.setProperty("--fill", amount);
        });

        // Gentle parallax: data-parallax="0.1" moves at 10% of scroll speed.
        parallaxItems.forEach(function (el) {
            var box = el.getBoundingClientRect();
            var speed = parseFloat(el.getAttribute("data-parallax")) || 0.08;
            var offset = (box.top + box.height / 2 - window.innerHeight / 2) * -speed;
            el.style.transform = "translate3d(0," + offset.toFixed(1) + "px,0)";
        });
    }

    var ticking = false;
    window.addEventListener("scroll", function () {
        if (!ticking) {
            window.requestAnimationFrame(function () {
                onScroll();
                ticking = false;
            });
            ticking = true;
        }
    }, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();

    /* ---------- 4. Count-up numbers ---------- */

    var counters = document.querySelectorAll("[data-count]");
    function runCounter(el) {
        var target = parseFloat(el.getAttribute("data-count"));
        var suffix = el.getAttribute("data-suffix") || "";
        if (reduceMotion) {
            el.textContent = target + suffix;
            return;
        }
        var start = null;
        var duration = 1200;
        function step(time) {
            if (start === null) {
                start = time;
            }
            var t = Math.min(1, (time - start) / duration);
            var eased = 1 - Math.pow(1 - t, 3);
            el.textContent = Math.round(target * eased) + suffix;
            if (t < 1) {
                window.requestAnimationFrame(step);
            }
        }
        window.requestAnimationFrame(step);
    }
    if ("IntersectionObserver" in window) {
        var countObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    runCounter(entry.target);
                    countObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.6 });
        counters.forEach(function (el) {
            countObserver.observe(el);
        });
    }

    /* ---------- 6. Table of contents highlight ---------- */

    var tocLinks = document.querySelectorAll(".toc a[href^='#']");
    if (tocLinks.length && "IntersectionObserver" in window) {
        var byId = {};
        tocLinks.forEach(function (link) {
            byId[link.getAttribute("href").slice(1)] = link;
        });
        var tocObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    tocLinks.forEach(function (link) {
                        link.classList.remove("is-active");
                    });
                    var active = byId[entry.target.id];
                    if (active) {
                        active.classList.add("is-active");
                    }
                }
            });
        }, { rootMargin: "-40% 0px -55% 0px" });
        Object.keys(byId).forEach(function (id) {
            var section = document.getElementById(id);
            if (section) {
                tocObserver.observe(section);
            }
        });
    }

    /* ---------- 7. Photo viewer ---------- */

    var zoomable = document.querySelectorAll(".proj-gallery img, .proj-img-container img, [data-zoom]");
    if (zoomable.length) {
        var box = document.createElement("div");
        box.className = "lightbox";
        box.setAttribute("role", "dialog");
        box.setAttribute("aria-modal", "true");
        box.setAttribute("aria-label", "Enlarged photo");
        var big = document.createElement("img");
        var caption = document.createElement("p");
        caption.className = "lightbox-caption";
        box.appendChild(big);
        box.appendChild(caption);
        document.body.appendChild(box);

        function closeBox() {
            box.classList.remove("is-open");
        }
        box.addEventListener("click", closeBox);
        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") {
                closeBox();
            }
        });

        zoomable.forEach(function (img) {
            img.style.cursor = "zoom-in";
            img.setAttribute("tabindex", "0");
            function openBox() {
                big.src = img.currentSrc || img.src;
                big.alt = img.alt;
                caption.textContent = img.alt;
                box.classList.add("is-open");
            }
            img.addEventListener("click", openBox);
            img.addEventListener("keydown", function (event) {
                if (event.key === "Enter") {
                    openBox();
                }
            });
        });
    }
})();
