(() => {
    const dropdown = document.getElementById("tools-dropdown");
    const toggleBtn = document.getElementById("tools-dropdown-btn");
    if (!dropdown || !toggleBtn) return;

    function setOpen(open) {
        dropdown.classList.toggle("open", open);
        toggleBtn.setAttribute("aria-expanded", String(open));
    }

    toggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        setOpen(!dropdown.classList.contains("open"));
    });

    document.addEventListener("click", (e) => {
        if (!dropdown.contains(e.target)) {
            setOpen(false);
        }
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            setOpen(false);
        }
    });
})();
