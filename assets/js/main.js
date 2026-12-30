"use strict";

const initNavigation = (nav) => {
    const toggle = nav.querySelector(".nav__toggle");
    if (!toggle) return;

    const label = toggle.querySelector(".sr-only");
    const isOpen = () => toggle.getAttribute("aria-expanded") === "true";
    const setOpen = (open) => {
        toggle.setAttribute("aria-expanded", String(open));
        label.textContent = open ? "Cerrar menú" : "Abrir menú";
    };

    const closeIfOutside = (event) => {
        if (isOpen() && !nav.contains(event.target)) setOpen(false);
    };

    toggle.addEventListener("click", () => setOpen(!isOpen()));
    nav.addEventListener("click", (event) => {
        if (isOpen() && event.target.closest("a")) setOpen(false);
    });
    document.addEventListener("click", closeIfOutside);
    document.addEventListener("focusin", closeIfOutside);
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && isOpen()) {
            setOpen(false);
            toggle.focus();
        }
    });
    window.matchMedia("(min-width: 50rem)").addEventListener("change", () => setOpen(false));
    toggle.hidden = false;
};

document.querySelectorAll(".nav").forEach(initNavigation);
document.querySelectorAll("[data-current-year]").forEach((element) => {
    element.textContent = String(new Date().getFullYear());
});
