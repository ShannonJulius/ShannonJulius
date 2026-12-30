(function () {
    "use strict";

    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---------- hero name letters ---------- */
    document.querySelectorAll(".hero-names .word").forEach(function (el, wi) {
        var w = el.getAttribute("data-w") || "";
        var base = wi === 0 ? 0.08 : 0.72;
        el.textContent = "";
        for (var i = 0; i < w.length; i++) {
            var s = document.createElement("span");
            s.className = "char";
            s.textContent = w[i];
            s.style.animationDelay = (base + i * 0.05).toFixed(2) + "s";
            el.appendChild(s);
        }
    });

    /* ---------- guest list gate ----------
       Names are stored as scrambled codes, never in plain text, so the
       guest list cannot be read out of this page. Matching is on first
       name only and ignores case, punctuation and accents.
       To change the list, regenerate the codes in LIST_A and LIST_B.    */
    var SALT = "ls27-kromdraai-x9f2";
    var LIST_A = ["bdd79747e26f065c", "8870704777b1f6a2"];
    var LIST_B = ["9230975439c1a", "147a5d82f2cd6d"];
    var CONTACT = "Jordan";

    function norm(s) {
        return String(s).toLowerCase()
            .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z\s]/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    function cyrb53(str) {
        var h1 = 0xdeadbeef, h2 = 0x41c6ce57, i, ch;
        for (i = 0; i < str.length; i++) {
            ch = str.charCodeAt(i);
            h1 = Math.imul(h1 ^ ch, 2654435761);
            h2 = Math.imul(h2 ^ ch, 1597334677);
        }
        h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
        h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
        return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
    }

    function sha(str) {
        if (!(window.crypto && window.crypto.subtle)) return Promise.resolve(null);
        return window.crypto.subtle
            .digest("SHA-256", new TextEncoder().encode(SALT + str))
            .then(function (buf) {
                return Array.prototype.map.call(new Uint8Array(buf), function (b) {
                    return ("0" + b.toString(16)).slice(-2);
                }).join("").slice(0, 16);
            })
            .catch(function () { return null; });
    }

    // every word typed is a candidate, so "Lavell", "Lavell Harry",
    // "Lavell and Shannon" and "Shannon and Lavell" all open the page
    function onGuestList(raw) {
        var words = norm(raw).split(" ").filter(Boolean);
        if (!words.length) return Promise.resolve(false);
        for (var i = 0; i < words.length; i++) {
            if (LIST_B.indexOf(cyrb53(SALT + words[i])) !== -1) return Promise.resolve(true);
        }
        return Promise.all(words.map(sha)).then(function (hs) {
            return hs.some(function (h) { return h && LIST_A.indexOf(h) !== -1; });
        });
    }

    var KEY = "ls27-guest-ok";
    function remembered() {
        try { return window.localStorage.getItem(KEY) === "1"; } catch (e) { return false; }
    }
    function remember() {
        try { window.localStorage.setItem(KEY, "1"); } catch (e) { }
    }

    /* ---------- envelope ---------- */
    var envelope = document.getElementById("envelope");
    var enterBtn = document.getElementById("enterBtn");
    var gate = document.getElementById("gate");
    var gateInput = document.getElementById("gName2");
    var gateMsg = document.getElementById("gateMsg");
    var gateBtn = document.getElementById("gateBtn");
    var opened = false, tries = 0;

    function openInvite() {
        if (opened) return;
        opened = true;
        document.body.classList.add("is-open");
        document.body.classList.remove("locked");
        envelope.classList.add("gone");
        setTimeout(function () { envelope.style.display = "none"; }, 900);
    }

    document.body.classList.add("locked");

    var known = remembered();
    if (known) {
        gate.hidden = true;
        enterBtn.hidden = false;
        enterBtn.style.animationDelay = "1.3s";
    }
    enterBtn.addEventListener("click", openInvite);

    gate.addEventListener("submit", function (e) {
        e.preventDefault();
        var val = gateInput.value;
        if (!norm(val)) {
            gateMsg.textContent = "Please enter your name.";
            return;
        }
        gateBtn.disabled = true;
        onGuestList(val).then(function (ok) {
            gateBtn.disabled = false;
            if (ok) {
                remember();
                gate.classList.remove("bad");
                gateMsg.textContent = "";
                openInvite();
                return;
            }
            tries++;
            gateMsg.textContent = tries >= 2
                ? "No match, please contact " + CONTACT
                : "No match, please try again.";
            gate.classList.add("bad");
            if (!reduce) {
                gate.classList.remove("shake");
                void gate.offsetWidth;
                gate.classList.add("shake");
            }
            gateInput.select();
        });
    });

    gateInput.addEventListener("input", function () { gate.classList.remove("bad"); });

    /* ---------- scroll rail ---------- */
    var rail = document.getElementById("rail");
    function railUpdate() {
        var d = document.documentElement;
        var max = d.scrollHeight - d.clientHeight;
        rail.style.width = (max > 0 ? (d.scrollTop / max) * 100 : 0) + "%";
    }

    /* ---------- nav show + active ---------- */
    var nav = document.getElementById("nav");
    var navLinks = Array.prototype.slice.call(nav.querySelectorAll("a"));
    var hero = document.getElementById("top");

    function navUpdate() {
        if (window.scrollY > window.innerHeight * 0.72) nav.classList.add("show");
        else nav.classList.remove("show");
    }

    if ("IntersectionObserver" in window) {
        var sectionObs = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (!en.isIntersecting) return;
                var id = en.target.id;
                navLinks.forEach(function (a) {
                    a.classList.toggle("active", a.getAttribute("href") === "#" + id);
                });
            });
        }, { rootMargin: "-45% 0px -50% 0px" });
        ["details", "gallery", "rsvp"].forEach(function (id) {
            var el = document.getElementById(id);
            if (el) sectionObs.observe(el);
        });
    }

    /* ---------- parallax ---------- */
    var heroImg = document.getElementById("heroImg");
    var closeImg = document.getElementById("closeImg");
    var closing = closeImg ? closeImg.parentElement : null;

    function parallax() {
        if (reduce) return;
        var y = window.scrollY;
        if (heroImg && y < window.innerHeight * 1.3) {
            heroImg.style.transform = "translate3d(0," + (y * 0.26) + "px,0)";
        }
        if (closing) {
            var r = closing.getBoundingClientRect();
            if (r.top < window.innerHeight && r.bottom > 0) {
                var p = (window.innerHeight - r.top) / (window.innerHeight + r.height);
                closeImg.style.transform = "translate3d(0," + ((p - 0.5) * 48) + "px,0)";
            }
        }
    }

    var queued = false;
    window.addEventListener("scroll", function () {
        if (queued) return;
        queued = true;
        window.requestAnimationFrame(function () {
            railUpdate(); navUpdate(); parallax();
            queued = false;
        });
    }, { passive: true });
    railUpdate(); navUpdate(); parallax();

    /* ---------- reveals ---------- */
    var rvs = document.querySelectorAll(".rv");
    if ("IntersectionObserver" in window) {
        var rvObs = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (en.isIntersecting) { en.target.classList.add("in"); rvObs.unobserve(en.target); }
            });
        }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
        rvs.forEach(function (el) { rvObs.observe(el); });
    } else {
        rvs.forEach(function (el) { el.classList.add("in"); });
    }

    /* ---------- countdown ---------- */
    var TARGET = new Date("2027-10-07T13:00:00+02:00").getTime();
    var cEls = {
        d: document.getElementById("cDays"), h: document.getElementById("cHrs"),
        m: document.getElementById("cMin"), s: document.getElementById("cSec")
    };

    function put(el, val, width) {
        var str = String(val);
        while (str.length < width) str = "0" + str;
        if (el.textContent === str) return;
        el.textContent = str;
        if (!reduce) {
            el.classList.remove("tick");
            void el.offsetWidth;
            el.classList.add("tick");
        }
    }

    function countdown() {
        var diff = Math.max(0, TARGET - Date.now());
        var d = Math.floor(diff / 86400000); diff -= d * 86400000;
        var h = Math.floor(diff / 3600000); diff -= h * 3600000;
        var m = Math.floor(diff / 60000); diff -= m * 60000;
        var s = Math.floor(diff / 1000);
        put(cEls.d, d, 3); put(cEls.h, h, 2); put(cEls.m, m, 2); put(cEls.s, s, 2);
    }
    countdown();
    setInterval(countdown, 1000);

    /* ---------- calendar ---------- */
    var cal = document.getElementById("calLink");
    if (cal) {
        var u = new URL("https://calendar.google.com/calendar/render");
        u.searchParams.set("action", "TEMPLATE");
        u.searchParams.set("text", "Lavell & Shannon's Wedding");
        u.searchParams.set("dates", "20271007T123000/20271007T210000");
        u.searchParams.set("details", "Arrive by 12:30 for a 13:00 ceremony. Adults only. Dress code: formal.");
        u.searchParams.set("location", "Glenburn Lodge & Spa, R374 Kromdraai Road, Muldersdrift, Gauteng");
        u.searchParams.set("ctz", "Africa/Johannesburg");
        cal.href = u.toString();
    }

    /* ---------- pastel swatch expander ---------- */
    var swBtn = document.getElementById("swatchBtn");
    var swPanel = document.getElementById("swatchPanel");
    if (swBtn && swPanel) {
        swBtn.addEventListener("click", function () {
            var open = swBtn.getAttribute("aria-expanded") === "true";
            swBtn.setAttribute("aria-expanded", String(!open));
            swBtn.querySelector(".lbl").textContent = open ? "See examples" : "Hide examples";
            if (open) {
                swPanel.hidden = true;
                swPanel.classList.remove("anim");
            } else {
                swPanel.hidden = false;
                if (!reduce) { void swPanel.offsetWidth; swPanel.classList.add("anim"); }
            }
        });
    }

    /* ---------- gallery lightbox ---------- */
    var shots = Array.prototype.slice.call(document.querySelectorAll(".shot"));
    var lb = document.getElementById("lb");
    var lbImg = document.getElementById("lbImg");
    var lbCount = document.getElementById("lbCount");
    var lbClose = document.getElementById("lbClose");
    var lbPrev = document.getElementById("lbPrev");
    var lbNext = document.getElementById("lbNext");
    var idx = 0, lastFocus = null;

    var photos = shots.map(function (b) {
        var im = b.querySelector("img");
        return { src: im.getAttribute("src"), alt: im.getAttribute("alt") || "" };
    });

    function show(i) {
        idx = (i + photos.length) % photos.length;
        lbImg.src = photos[idx].src;
        lbImg.alt = photos[idx].alt;
        lbCount.textContent = (idx + 1) + " / " + photos.length;
    }
    function openLb(i) {
        lastFocus = document.activeElement;
        show(i);
        lb.classList.add("open");
        document.body.classList.add("locked");
        lbClose.focus();
    }
    function closeLb() {
        lb.classList.remove("open");
        document.body.classList.remove("locked");
        if (lastFocus) lastFocus.focus();
    }

    shots.forEach(function (b) {
        b.addEventListener("click", function () { openLb(parseInt(b.getAttribute("data-i"), 10)); });
    });
    lbClose.addEventListener("click", closeLb);
    lbPrev.addEventListener("click", function () { show(idx - 1); });
    lbNext.addEventListener("click", function () { show(idx + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) closeLb(); });

    document.addEventListener("keydown", function (e) {
        if (!lb.classList.contains("open")) return;
        if (e.key === "Escape") closeLb();
        else if (e.key === "ArrowLeft") show(idx - 1);
        else if (e.key === "ArrowRight") show(idx + 1);
        else if (e.key === "Tab") {
            // simple focus containment
            var f = [lbClose, lbPrev, lbNext];
            var pos = f.indexOf(document.activeElement);
            e.preventDefault();
            f[(pos + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
        }
    });

    // swipe
    var tx = 0;
    lb.addEventListener("touchstart", function (e) { tx = e.changedTouches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
        var dx = e.changedTouches[0].clientX - tx;
        if (Math.abs(dx) > 48) show(idx + (dx < 0 ? 1 : -1));
    }, { passive: true });

    /* ---------- rsvp ---------- */

    const choiceButtons = document.querySelectorAll('.choice button');
    const rsvpInput = document.getElementById('rsvpResponse');

    choiceButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            rsvpInput.value = btn.dataset.v;

            choiceButtons.forEach((b) => b.setAttribute('aria-pressed', 'false'));
            btn.setAttribute('aria-pressed', 'true');
        });
    });


    (() => {
        const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbz7JEMiLL77FJqyy5rFsgJpEmA8UWB4LKxbMLtaPBhMJCiRHetaB5xo4AdeNPitidua/exec';
        const form = document.getElementById('rsvpForm');
        const statusEl = document.getElementById('rsvp-status');
        const submitBtn = document.getElementById('rsvp-submit');

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (form.website.value) return;
            if (!rsvpInput.value) {
                if (!rsvpInput.value) {
                    statusEl.textContent = "Please fill in all fields.";
                    return;
                }
            }
            submitBtn.disabled = true;
            statusEl.textContent = 'Sending RSVP...';

            try {
                const res = await fetch(SCRIPT_URL, {
                    method: 'POST',
                    body: new FormData(form)
                });

                if (!res.ok) throw new Error('Network error');

                statusEl.textContent = 'Thank you! Your RSVP has been recorded.';
                form.reset();
            } catch (err) {
                statusEl.textContent = 'Something went wrong. Please try again.';
                console.error(err);
            } finally {
                submitBtn.disabled = false;
            }
        });
    })();


    var form = document.getElementById("rsvpForm");
    var doneBox = document.getElementById("done");
    var doneMsg = document.getElementById("doneMsg");
    var againBtn = document.getElementById("againBtn");
    var extra = document.getElementById("extra");
    var attending = null;

    var choiceBtns = Array.prototype.slice.call(form.querySelectorAll(".choice button"));
    choiceBtns.forEach(function (b) {
        b.addEventListener("click", function () {
            attending = b.getAttribute("data-v");
            choiceBtns.forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
            document.getElementById("f-att").classList.remove("bad");
            extra.classList.toggle("on", attending === "yes");
        });
    });

    function flag(id, on) { document.getElementById(id).classList.toggle("bad", !!on); }

    function clearOnInput(id, input) {
        input.addEventListener("input", function () { flag(id, false); });
    }
    clearOnInput("f-name", document.getElementById("Name"));
    clearOnInput("f-mail", document.getElementById("Email"));
    clearOnInput("f-count", document.getElementById("Number"));
    clearOnInput("f-count", document.getElementById("rsvpResponse"));
    clearOnInput("f-count", document.getElementById("Diet"));


    againBtn.addEventListener("click", function () {
        form.reset();
        attending = null;
        choiceBtns.forEach(function (o) { o.setAttribute("aria-pressed", "false"); });
        extra.classList.remove("on");
        form.querySelectorAll(".fld").forEach(function (f) { f.classList.remove("bad"); });
        doneBox.classList.remove("show");
        form.style.display = "";
        form.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    });
    form.addEventListener("submit", function (e) {
        e.preventDefault();
        doneMsg.textContent = attending === "yes"
            ? "Thank you for your reply. We will see you on 7 October 2027."
            : "Thank you for letting us know, we will miss you.";
        form.style.display = "none";
        doneBox.classList.add("show");
        doneBox.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    });

})();