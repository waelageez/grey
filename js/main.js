document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener("click", function (e) {
    e.preventDefault();
    const id = this.getAttribute("href");
    const target = id === "#" ? document.body : document.querySelector(id); // "#" is the top of the page
    if (target) {
      const offsetTop = Math.max(0, target.offsetTop - 100);
      window.scrollTo({
        top: offsetTop,
        behavior: "smooth",
      });
    }
  });
});

const observerOptions = {
  threshold: 0.15,
  rootMargin: "0px 0px -100px 0px",
};

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry, index) => {
    if (entry.isIntersecting) {
      setTimeout(() => {
        entry.target.style.opacity = "1";
        entry.target.style.transform = "translateY(0) scale(1)";
      }, index * 100);
    }
  });
}, observerOptions);

document.querySelectorAll(".reveal").forEach((el) => {
  el.style.opacity = "0";
  el.style.transform = "translateY(30px) scale(0.95)";
  el.style.transition =
    "opacity 0.8s cubic-bezier(0.4, 0, 0.2, 1), transform 0.8s cubic-bezier(0.4, 0, 0.2, 1)";
  observer.observe(el);
});

const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.style.animation =
          "smoothReveal 1s cubic-bezier(0.4, 0, 0.2, 1) both";
      }
    });
  },
  { threshold: 0.1 }
);

document.querySelectorAll("section").forEach((section) => {
  // these manage their own animations — skip them here
  if (section.classList.contains("rp-section") || section.classList.contains("zone")) return;
  sectionObserver.observe(section);
});

const scrollToTopBtn = document.getElementById("scroll-to-top");

window.addEventListener("scroll", () => {
  if (window.pageYOffset > 300) {
    scrollToTopBtn.classList.add("show");
  } else {
    scrollToTopBtn.classList.remove("show");
  }
});

scrollToTopBtn.addEventListener("click", () => {
  window.scrollTo({
    top: 0,
    behavior: "smooth",
  });
});

const counters = document.querySelectorAll(".counter");
let hasAnimated = false;

const animateCounter = (counter) => {
  const target = parseInt(counter.getAttribute("data-target"));
  const duration = 2000;
  const increment = target / (duration / 16);
  let current = 0;

  const updateCounter = () => {
    current += increment;
    if (current < target) {
      counter.textContent = Math.floor(current);
      requestAnimationFrame(updateCounter);
    } else {
      counter.textContent = target;
    }
  };

  updateCounter();
};

const counterObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting && !hasAnimated) {
        hasAnimated = true;
        counters.forEach((counter) => {
          animateCounter(counter);
        });
      }
    });
  },
  { threshold: 0.5 }
);

const statsSection = document.querySelector(".grid.grid-cols-2.gap-6");
if (statsSection) {
  counterObserver.observe(statsSection);
}

// each row of logos is shown twice, so it runs round without a gap
document.querySelectorAll(".partners-track").forEach((track) => {
  [...track.children].forEach((logo) => {
    const copy = logo.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    track.append(copy);
  });
});
// the logos load just before the section appears, and the rows start moving once it is seen
const partnersSlider = document.querySelector(".partners-slider");
if (partnersSlider && "IntersectionObserver" in window) {
  partnersSlider.classList.add("waiting");
  const whenNear = (margin, act) => {
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      watch.disconnect();
      act();
    }, { rootMargin: margin });
    watch.observe(partnersSlider);
  };
  whenNear("120% 0px", () => partnersSlider.querySelectorAll("img").forEach((img) => { img.loading = "eager"; }));
  whenNear("0px", () => partnersSlider.classList.remove("waiting"));
}

const aboutSlides = document.querySelectorAll(".about-slide");
if (aboutSlides.length > 0) {
  let currentSlide = 0;

  function showNextSlide() {
    aboutSlides[currentSlide].classList.remove("active");
    currentSlide = (currentSlide + 1) % aboutSlides.length;
    aboutSlides[currentSlide].classList.add("active");
  }

  setInterval(showNextSlide, 3000);
}

document.addEventListener("DOMContentLoaded", () => {
  const lazyImages = document.querySelectorAll('img[loading="lazy"]');

  if ("IntersectionObserver" in window) {
    const imageObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const img = entry.target;
          img.addEventListener("load", () => {
            img.classList.add("loaded");
          });
          if (img.complete) {
            img.classList.add("loaded");
          }
          observer.unobserve(img);
        }
      });
    });

    lazyImages.forEach((img) => imageObserver.observe(img));
  } else {
    lazyImages.forEach((img) => img.classList.add("loaded"));
  }
});

window.addEventListener("load", () => {
  // Optimized image loading for portfolio
  const images = document.querySelectorAll("section img");

  // Use IntersectionObserver for better performance
  const imageObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const img = entry.target;

          // Add loading transition
          img.style.opacity = "0";
          img.style.transition = "opacity 0.3s ease-in";

          // Load image when it's about to enter viewport
          if (img.dataset.src) {
            img.src = img.dataset.src;
            img.onload = () => {
              img.style.opacity = "1";
              img.removeAttribute("data-src");
            };
          } else if (!img.complete) {
            img.addEventListener("load", () => {
              img.style.opacity = "1";
            });
          } else {
            img.style.opacity = "1";
          }

          // Stop observing once loaded
          imageObserver.unobserve(img);
        }
      });
    },
    {
      rootMargin: "50px 0px", // Start loading 50px before entering viewport
      threshold: 0.01,
    }
  );

  images.forEach((img) => imageObserver.observe(img));
});


// Scroll sections fade in/out animation
const scrollSectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = "1";
        entry.target.style.transform = "translateY(0) scale(1)";
      } else {
        entry.target.style.opacity = "0";
        entry.target.style.transform = "translateY(30px) scale(0.95)";
      }
    });
  },
  {
    threshold: 0.15,
    rootMargin: "0px 0px -100px 0px",
  }
);

// Initialize and observe all sections with scroll-section class
document.querySelectorAll(".scroll-section").forEach((section) => {
  section.style.transition =
    "opacity 0.8s cubic-bezier(0.4, 0, 0.2, 1), transform 0.8s cubic-bezier(0.4, 0, 0.2, 1)";
  scrollSectionObserver.observe(section);
});

// ============================================================
//  HERO COVER — PARTICLE NETWORK
// ============================================================
function initHeroParticles() {
  const canvas = document.getElementById("hero-particles");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");

  function resize() {
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
  }
  window.addEventListener("resize", resize);
  resize();

  const count = window.innerWidth < 768 ? 45 : 85;
  const particles = Array.from({ length: count }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    vx: (Math.random() - 0.5) * 0.38,
    vy: (Math.random() - 0.5) * 0.38,
    radius: Math.random() * 1.6 + 0.5,
    opacity: Math.random() * 0.45 + 0.08,
  }));

  const CONNECTION_DIST = 135;

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];

      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > canvas.width)  p.vx *= -1;
      if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

      // Particle dot
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(213,207,206,${p.opacity})`;
      ctx.fill();

      // Connection lines to nearby particles
      for (let j = i + 1; j < particles.length; j++) {
        const p2 = particles[j];
        const dx = p.x - p2.x;
        const dy = p.y - p2.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < CONNECTION_DIST) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = `rgba(213,207,206,${0.2 * (1 - dist / CONNECTION_DIST)})`;
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }
      }
    }

    requestAnimationFrame(draw);
  }

  draw();
}

// ============================================================
//  HERO COVER — MOUSE PARALLAX ON BACKGROUND
// ============================================================
function initHeroParallax() {
  const hero = document.getElementById("home");
  if (!hero) return;

  let targetX = 50, targetY = 50;
  let currentX = 50, currentY = 50;

  document.addEventListener("mousemove", (e) => {
    targetX = 50 + (e.clientX / window.innerWidth  - 0.5) * -18;
    targetY = 50 + (e.clientY / window.innerHeight - 0.5) * -12;
  });

  (function lerp() {
    currentX += (targetX - currentX) * 0.06;
    currentY += (targetY - currentY) * 0.06;
    hero.style.backgroundPosition = `${currentX}% ${currentY}%`;
    requestAnimationFrame(lerp);
  })();
}

initHeroParticles();
initHeroParallax();

// ============================================================
//  SOCIAL MEDIA ICONS — STAGGERED APP-ICON ENTRANCE + FLOAT
// ============================================================
function initSocialIcons() {
  const icons = document.querySelectorAll(".social-icon-link");
  if (!icons.length) return;

  const row = document.querySelector(".social-icons-row");

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        icons.forEach((icon, i) => {
          setTimeout(() => {
            // 1. Smooth entrance via transition
            icon.style.transition =
              "opacity 0.5s ease, transform 0.72s cubic-bezier(0.34,1.56,0.64,1), background 0.28s ease, border-color 0.28s ease, box-shadow 0.28s ease";
            icon.style.opacity = "1";
            icon.style.transform = "translateY(0) scale(1) rotate(0deg)";

            // 2. Hand off to idle float animation after entrance settles
            setTimeout(() => {
              icon.style.transition =
                "background 0.28s ease, border-color 0.28s ease, box-shadow 0.28s ease";
              icon.style.transform = "";
              icon.style.opacity = "";
              icon.style.animationDelay = `${i * 0.45}s`;
              icon.classList.add("si-float");
            }, 750);
          }, i * 110);
        });

        observer.disconnect();
      });
    },
    { threshold: 0.4 }
  );

  if (row) observer.observe(row);
}

initSocialIcons();

// ============================================================
//  GS-SECTION — SCROLL-TRIGGERED REVEAL + COUNTER ANIMATION
// ============================================================

// Module-scope counter so applyLanguage can re-trigger it
function gsRunCounter(el) {
  const target = parseInt(el.getAttribute("data-target"), 10);
  if (isNaN(target)) return;
  el.textContent = "0";
  const duration = 1800;
  const step = target / (duration / 16);
  let current = 0;
  (function tick() {
    current += step;
    if (current < target) {
      el.textContent = Math.floor(current);
      requestAnimationFrame(tick);
    } else {
      el.textContent = target;
    }
  })();
}

(function initGsSections() {
  const gsSections = document.querySelectorAll(".gs-section");
  if (!gsSections.length) return;

  // ── Classes to activate inside each gs-section ─────────────
  const GS_CLASSES = [
    ".gs-tab",
    ".gs-heading",
    ".gs-rule",
    ".gs-col",
    ".gs-li",
  ];

  const gsObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        const section = entry.target;

        // Add gs-visible to every animated child
        GS_CLASSES.forEach((selector) => {
          section.querySelectorAll(selector).forEach((el) => {
            el.classList.add("gs-visible");
          });
        });

        // Fire counters
        section.querySelectorAll(".gs-counter").forEach((el) => {
          gsRunCounter(el);
        });

        // Mark as animated for language switching
        section.dataset.gsAnimated = "true";

        // Only animate once
        gsObserver.unobserve(section);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -60px 0px" }
  );

  gsSections.forEach((section) => gsObserver.observe(section));
})();

// ============================================================
//  LANGUAGE SWITCHER — EN / AR (Cairo font)
// ============================================================
const translations = {
  en: {
    nav_home: "Home",
    nav_about: "About",
    nav_services: "Services",
    nav_partners: "Partners",
    nav_portfolio: "Productions",
    nav_menu: "Menu",
    nav_close: "Close",
    nav_reels: "Reels",
    show_more: "Show more",
    nav_designs: "Designs",
    nav_contact: "Contact Us",
    designs_eyebrow: "Designed · Branded · Crafted by Grey",
    designs_sub: "Scroll-stopping social designs we create for our clients — concept, art direction, and final artwork.",
    designs_stat_1: "Designs Crafted",
    designs_stat_2: "Brands Served",
    designs_stat_3: "Cities",
    designs_cta_h: "Designs that make your brand impossible to scroll past.",
    designs_cta_p: "From concept to final artwork — we craft a visual identity that gets noticed. Let's build yours.",
    designs_cta_btn: "Start Your Project",
    designs_cta_reels: "Watch Our Reels",
    reels_eyebrow: "Shot · Directed · Edited by Grey",
    reels_sub: "Vertical stories we crafted for our clients — concept to final cut. Every frame engineered to stop the scroll.",
    reels_stat_reels: "Reels Produced",
    reels_stat_clients: "Brands Filmed",
    reels_stat_views: "Total Views",
    reels_bar: "Grey Production",
    reels_watch: "Watch on Instagram",
    reels_back: "Back",
    nav_clients: "Partners",
    clients_eyebrow: "Brands we create for",
    clients_sub: "Every logo here is a brand we film, design and grow. Tap one to see the reels and designs we made for them.",
    clients_stat_clients: "Partners",
    clients_stat_reels: "Reels",
    clients_stat_designs: "Designs",
    clients_search: "Search partners",
    clients_empty: "No partner matches your search.",
    clients_all: "All partners",
    clients_cta_h: "Your brand could be the next logo on this wall.",
    clients_cta_p: "Tell us about your project — we'll handle the filming, the design and the growth.",
    clients_cta_btn: "Start Your Project",
    reels_cta_h: "Your brand deserves a reel that performs.",
    reels_cta_p: "From the first idea to the final export — we handle the whole production. Let's make something that gets watched.",
    reels_cta_btn: "Start Your Reel",
    reels_cta_designs: "View Our Designs",
    hct_label: "Creative Marketing Agency",
    cin_a1: "A New",
    cin_a2: "Perspective",
    cin_b1: "More Details",
    cin_bg2: "Discover",
    cin_a3: "Beyond",
    cin_b2: "The Horizon",
    hero_bg_word: "STORIES",
    hero_tagline_top: "We Don't Create",
    hero_tagline_bot: `We Tell <span class="accent">Stories</span>`,
    hero_download: "Download Portfolio",
    hero_whatsapp: "Chat on WhatsApp",
    wa_message: "Hello Grey, I'd like to talk about a project.",
    wa_about: "Hello Grey, I'd like to ask about this service: ",
    rp_showreel: "SHOWREEL &nbsp;·&nbsp; 2025",
    rp_sub: "Transforming visions into extraordinary stories",
    rp_playing: "PLAYING NOW",
    rp_watch: "Watch Now",
    rp_scroll: "scroll",
    zone_black: "Some people see black.",
    zone_white: "Some people see white.",
    zone_line: "We work in the grey between them.",
    zone_story: "Nothing in life is absolute. Every person carries more than one side, and every story changes with the angle you see it from. Grey was born from that idea.",
    zone_ref: "Quran, Ash-Shams 91:7–8",
    zone_alt1: "Two of our crew planning a shot beside the camera",
    zone_alt2: "Our cameraman holding a stabilised camera",
    zone_alt3: "Our cameraman leaning in to frame a close shot",
    zone_alt4: "People from the Grey team smiling together in the office",
    zone_how1_t: "We look before we shoot.",
    zone_how1_p: "We learn why your business exists before we touch the brand. Then we study the market, the audience and the openings others walk past.",
    zone_how2_t: "Vision first, then skill.",
    zone_how2_p: "More than 25 specialists in marketing, branding and media production, chosen with care and professionally trained.",
    zone_close: "A new perspective is how we think.",
    zone_cta: "Tell us your story",
    bill_title: "Six services under one roof",
    bill_hint: "Choose a service to see it.",
    bill_ask: "Ask us on WhatsApp",
    bill_media: "Media production",
    bill_media_p: "Films, ads, reels, podcasts, photography and events, with our own crew and kit on your location.",
    bill_marketing: "Digital marketing &amp; ads",
    bill_marketing_p: "We run your accounts, content and paid campaigns, and keep improving the results.",
    bill_branding: "Branding &amp; design",
    bill_branding_p: "Full visual identities, creative campaigns, print, packaging and giveaways, down to the last detail.",
    bill_web: "Websites &amp; tools",
    bill_web_p: "Websites, stores, apps and business systems built around what you need.",
    bill_training: "Training &amp; development",
    bill_training_p: "Hands-on programmes for marketing, media and production teams.",
    bill_solutions: "Business solutions",
    bill_solutions_p: "IT and networks, logistics and supply chain, and market research.",
    partners_heading: `<span style="color:#fef7f5;">Our</span> <span class="text-gradient">Partners</span>`,
    strip_title: "Reels watched to the last second.",
    strip_all: "See all reels",
    partners_sub: "Trusted by leading brands and professionals across industries",
    contact_h1: "Ready to Elevate",
    contact_h2: "Your Brand?",
    contact_body: "Let's collaborate to create something extraordinary. Get in touch and let's discuss how we can help transform your brand into a legend.",
    cta_download: "Download Portfolio",
    cta_whatsapp: "Chat on WhatsApp",
    cta_touch: "Get In Touch",
    cta_portfolio: "See our productions",
    footer_link_home: "Home",
    footer_link_about: "About",
    footer_link_services: "Services",
    footer_link_portfolio: "Productions",
    footer_link_partners: "Partners",
    footer_copy: "© 2026 Grey Agency. All rights reserved.",
    footer_tagline: "Transforming brands through strategic creativity and innovative marketing solutions.",
    footer_explore: "Grey",
    footer_work: "Our work",
    footer_talk: "Talk to us",
    footer_where: "Where we are",
    city_cairo: "Cairo",
    city_mansoura: "Mansoura",
    city_riyadh: "Riyadh",
    city_jeddah: "Jeddah",
    city_madinah: "Madinah",
    city_yanbu: "Yanbu",
    footer_top: "Grey Agency: back to top",
    lang_btn: "عربي",
    contact_page_h1: "Get In",
    contact_page_h2: "Touch",
    contact_page_sub: "Let's collaborate to create something extraordinary. Fill out the form below and we'll get back to you as soon as possible.",
    form_name_label: "Full Name",
    form_email_label: "Email Address",
    form_phone_label: "Phone Number",
    form_msg_label: "Message",
    form_name_ph: "Enter your full name",
    form_email_ph: "your.email@example.com",
    form_phone_ph: "+1 (555) 123-4567",
    form_msg_ph: "Tell us about your project...",
    form_submit: "Send Message",
    form_success: "✓ Thank you! Your message has been sent successfully. We'll get back to you soon.",
    form_whatsapp: "Send it on WhatsApp",
    form_error: "✗ Oops! Something went wrong. Please try again or email us directly.",
    contact_direct: "Or reach us directly:",
    pair_watch: "Watch the film",
    partners_all: "Meet our partners",
    films_title: "Original productions by Grey",
    film_athar: "Athar",
    film_isc: "Integrated Solutions",
    film_yanbu: "Yanbu Strategic Tanks",
    films_tab_films: "Films",
    films_tab_podcast: "Podcast",
    film_motakhases: "Al Motakhases Podcast",
    film_motakhases_sub: "The psychological side of a cross-eyed patient, with Dr. Mostafa Gomaa Siam",
    film_dayf: "Dayf Sharaf Podcast",
    film_dayf_sub: "The Scary Ones Ltd. (Derma Edition), with Dr. Ayman Amer",
    film_habiba_sub: "A special episode with the world-renowned Dr. Ahmed Habiba",
    pod_label: "Podcast",
    pod_air: "On air",
    pod_show: "Dayf Sharaf",
    pod_watch: "Watch the episode",
    pod_all: "All podcast episodes",
    bts_title: "Behind the scenes",
    bts_sub: "The light, the camera and the people: this is how we make what you see.",
    films_end: "The next film is your story.",
    nav_websites: "Websites",
    bill_web_see: "See our websites",
    sites_title: "Some of the sites we've built",
    sites_all: "See all our websites",
    ws_eyebrow: "Websites &amp; tools",
    ws_h1a: "Websites that are seen,",
    ws_h1b: "and remembered.",
    ws_lead: "Websites, online stores, training platforms and business systems: designed, built and launched by us, as good on a phone as on a computer, in Arabic and English.",
    ws_see: "See the work",
    ws_count_sites: "sites live now",
    ws_count_fields: "sectors",
    ws_count_screens: "screens for every site",
    ws_work_eyebrow: "Our work",
    ws_work_title: "A selection of our sites.",
    ws_work_sub: "Some of the sites we designed and built, as their visitors see them today on a computer and a phone.",
    ws_visit: "Visit the site",
    ws_qtl_name: "Quality Tests Laboratory",
    ws_qtl_kind: "Engineering laboratory · Yanbu",
    ws_qtl_p: "A Saudi lab for soil, concrete and asphalt testing. We built its site on the QTL identity we designed, to show its services and accreditations and take test requests.",
    ws_qtl_t1: "Identity and website",
    ws_qtl_t2: "Test requests",
    ws_qtl_t3: "Services and accreditations",
    ws_ebdaa_name: "Ibdaa Al Eaj Contracting",
    ws_ebdaa_kind: "Construction contracting · Riyadh",
    ws_ebdaa_p: "A Saudi contractor for concrete and structural works. A 3D website that brings the scale of its projects onto the screen, and leads to the company profile and a quote request.",
    ws_ebdaa_t1: "3D website",
    ws_ebdaa_t2: "Company profile",
    ws_ebdaa_t3: "Quote request",
    ws_refit_name: "REFIT",
    ws_refit_kind: "Women's gym · Madinah",
    ws_refit_p: "Madinah's first 24-hour women's gym. A dark, energetic site with the club's own spirit, showing classes and memberships and leading straight to sign-up.",
    ws_refit_t1: "Classes and coaches",
    ws_refit_t2: "Memberships",
    ws_refit_t3: "Arabic and English",
    ws_communityhealth_name: "Community Health Medical Complex",
    ws_communityhealth_kind: "Medical complex · Yanbu",
    ws_communityhealth_p: "Thirteen departments under one roof. A site that takes a patient from finding a doctor or specialty to booking a visit.",
    ws_communityhealth_t1: "Doctor directory",
    ws_communityhealth_t2: "Search by specialty",
    ws_communityhealth_t3: "Appointment booking",
    ws_cleo_name: "Cléo Clinics",
    ws_cleo_kind: "Dermatology &amp; aesthetics · Egypt",
    ws_cleo_p: "Four clinics under one roof in Mansoura and Damietta. A refined site in the brand's own spirit, showing treatments and the medical team, and booking consultations on WhatsApp.",
    ws_cleo_t1: "Consultation booking",
    ws_cleo_t2: "Seasonal offers",
    ws_cleo_t3: "Medical team",
    ws_onecenter_name: "ONE Center",
    ws_onecenter_kind: "Physiotherapy &amp; rehab · Madinah",
    ws_onecenter_p: "Seven departments, one treatment plan. A calm site that explains every programme, from hydrotherapy to sports injuries, and books a visit from any page.",
    ws_onecenter_t1: "Treatment programmes",
    ws_onecenter_t2: "Women's section",
    ws_onecenter_t3: "Direct booking",
    ws_azzamallam_name: "Dr. Azzam Allam Medical Complex",
    ws_azzamallam_kind: "Medical complex · Madinah",
    ws_azzamallam_p: "A general medical complex with many specialties. A site that brings clinics, offers and insurance partners together, with booking in front of the visitor from the first screen.",
    ws_azzamallam_t1: "Specialties",
    ws_azzamallam_t2: "Offers",
    ws_azzamallam_t3: "Insurance partners",
    ws_beactive_name: "BeActive",
    ws_beactive_kind: "Online store · Madinah",
    ws_beactive_p: "A complete store for mattresses, beds and sleep essentials: categories, offers, a cart and instalments with Tabby and Tamara, with delivery across Madinah.",
    ws_beactive_t1: "Online store",
    ws_beactive_t2: "Payments and instalments",
    ws_beactive_t3: "Offers and discounts",
    ws_naya_name: "Naya Medical Academy",
    ws_naya_kind: "Medical training academy · Madinah",
    ws_naya_p: "An academy for health and aesthetic training. A site for accredited courses, board preparation and events, taking registrations online.",
    ws_naya_t1: "Accredited courses",
    ws_naya_t2: "Registration",
    ws_naya_t3: "Events",
    ws_azzamallam_lms_name: "Azzam Allam Health Training Center",
    ws_azzamallam_lms_kind: "Training platform · Madinah",
    ws_azzamallam_lms_p: "A complete health-training platform: programmes, courses, conferences and registration, with certificates anyone can verify, all run from one dashboard.",
    ws_azzamallam_lms_t1: "Courses and registration",
    ws_azzamallam_lms_t2: "Certificate verification",
    ws_azzamallam_lms_t3: "Admin dashboard",
    ws_sys_eyebrow: "Dashboards &amp; internal systems",
    ws_sys_title: "And behind the screen, systems that run your business.",
    ws_sys_p: "We build professional dashboards and internal systems around the way you work, not the other way round: every number on one screen, every team on one system, and reports ready the moment you need them instead of scattered spreadsheets.",
    ws_sys_1: "Live dashboards and reports",
    ws_sys_2: "Booking and appointment systems",
    ws_sys_3: "Laboratory management systems",
    ws_sys_4: "Learning and training platforms",
    ws_sys_5: "Client and sales management",
    ws_sys_6: "Inventory and purchasing",
    ws_sys_note: "Secure, with permissions for every role on your team, and usable from any device.",
    ws_d_title: "Dashboard",
    ws_d_live: "Live",
    ws_d_k1: "Today's bookings",
    ws_d_k2: "New requests",
    ws_d_k3: "Completion",
    ws_d_chart: "This month",
    ws_d_goal: "Goal",
    ws_d_s1: "Done",
    ws_d_s2: "In progress",
    ws_d_s3: "New",
    ws_d_toast: "New booking · just now",
    ws_steps_title: "From idea to launch",
    ws_s1: "Understand",
    ws_s1p: "We start with your business, your audience and what the site must achieve, before any design.",
    ws_s2: "Design",
    ws_s2p: "Screens in your identity, designed for the phone first, then the computer.",
    ws_s3: "Build",
    ws_s3p: "Fast, secure code, ready for search engines, in Arabic and English.",
    ws_s4: "Launch &amp; care",
    ws_s4p: "We launch it and stay with it: updates, support and steady improvement.",
    ws_end: "Your next site starts with a message.",
    ws_end_p: "Tell us your idea, and we'll come back with a concept, a plan and a launch date.",
  },
  ar: {
    nav_home: "الرئيسية",
    nav_about: "من نحن",
    nav_services: "خدماتنا",
    nav_partners: "شركاؤنا",
    nav_portfolio: "إنتاجاتنا",
    nav_menu: "القائمة",
    nav_close: "إغلاق",
    nav_reels: "ريلز",
    show_more: "عرض المزيد",
    nav_designs: "التصاميم",
    nav_contact: "تواصل معنا",
    designs_eyebrow: "تصميم · هوية · إبداع من جراي",
    designs_sub: "تصاميم سوشيال توقف التمرير نصنعها لعملائنا — من الفكرة والإخراج الفني حتى التصميم النهائي.",
    designs_stat_1: "تصميم",
    designs_stat_2: "علامة تجارية",
    designs_stat_3: "مدن",
    designs_cta_h: "تصاميم تجعل علامتك مستحيلة التجاهل.",
    designs_cta_p: "من الفكرة حتى التصميم النهائي — نصنع هوية بصرية تلفت الأنظار. لنبنِ هويتك.",
    designs_cta_btn: "ابدأ مشروعك",
    designs_cta_reels: "شاهد الريلز",
    reels_eyebrow: "تصوير · إخراج · مونتاج من جراي",
    reels_sub: "قصص عمودية صنعناها لعملائنا — من الفكرة حتى المونتاج النهائي. كل لقطة مصمّمة لتوقف التمرير.",
    reels_stat_reels: "ريلز منتَجة",
    reels_stat_clients: "علامات تم تصويرها",
    reels_stat_views: "إجمالي المشاهدات",
    reels_bar: "إنتاج جراي",
    reels_watch: "شاهد على إنستغرام",
    reels_back: "رجوع",
    nav_clients: "شركاؤنا",
    clients_eyebrow: "علامات نصنع لها",
    clients_sub: "كل شعار هنا علامة نصوّر لها ونصمّم وننمّيها. اضغط على أي شعار لترى الريلز والتصاميم التي صنعناها له.",
    clients_stat_clients: "شريك",
    clients_stat_reels: "ريلز",
    clients_stat_designs: "تصميم",
    clients_search: "ابحث عن شريك",
    clients_empty: "لا يوجد شريك بهذا الاسم.",
    clients_all: "كل الشركاء",
    clients_cta_h: "قد تكون علامتك الشعار التالي هنا.",
    clients_cta_p: "حدّثنا عن مشروعك، ونحن نتولى التصوير والتصميم والنمو.",
    clients_cta_btn: "ابدأ مشروعك",
    reels_cta_h: "علامتك التجارية تستحق ريلز يحقق نتائج.",
    reels_cta_p: "من الفكرة الأولى حتى التصدير النهائي — نتولى الإنتاج بالكامل. لنصنع شيئاً يستحق المشاهدة.",
    reels_cta_btn: "ابدأ الريلز الخاص بك",
    reels_cta_designs: "شاهد تصاميمنا",
    hct_label: "وكالة تسويق إبداعية",
    cin_a1: "رؤية",
    cin_a2: "جديدة",
    cin_b1: "اكتشف",
    cin_bg2: "اكتشف",
    cin_a3: "ما وراء",
    cin_b2: "الأفق",
    hero_bg_word: "قصص",
    hero_tagline_top: "لا نصنع فحسب",
    hero_tagline_bot: `نحن نروي <span class="accent">القصص</span>`,
    hero_download: "تحميل ملف الأعمال",
    hero_whatsapp: "تواصل عبر واتساب",
    wa_message: "مرحباً جراي، أودّ التحدث معكم عن مشروع.",
    wa_about: "مرحباً جراي، أودّ السؤال عن خدمة: ",
    rp_showreel: "أحدث أعمالنا &nbsp;·&nbsp; 2025",
    rp_sub: "نحوّل الأفكار إلى قصص استثنائية",
    rp_playing: "يُعرض الآن",
    rp_watch: "شاهد الآن",
    rp_scroll: "اسحب",
    zone_black: "هناك من يرى الأمور سوداء.",
    zone_white: "وهناك من يراها بيضاء.",
    zone_line: "ونحن نعمل في المنطقة الرمادية بينهما.",
    zone_story: "لا شيء في الحياة مطلق. كل إنسان يحمل أكثر من جانب، وكل قصة تتغيّر بتغيّر الزاوية التي تراها منها. من هذه الفكرة وُلدت جراي.",
    zone_ref: "سورة الشمس، الآيتان ٧–٨",
    zone_alt1: "اثنان من طاقمنا يخططان للقطة بجانب الكاميرا",
    zone_alt2: "مصوّرنا يحمل كاميرا على مثبّت",
    zone_alt3: "مصوّرنا ينحني لضبط لقطة قريبة",
    zone_alt4: "أفراد من فريق جراي يبتسمون معاً في المكتب",
    zone_how1_t: "ننظر قبل أن نصوّر.",
    zone_how1_p: "نفهم دوافعك قبل أن نلمس علامتك التجارية، ثم ندرس السوق والجمهور والفرص التي يغفل عنها الآخرون.",
    zone_how2_t: "الرؤية أولاً، ثم المهارة.",
    zone_how2_p: "أكثر من 25 متخصصاً في التسويق والهوية التجارية والإنتاج الإعلامي، اخترناهم بعناية ودرّبناهم باحتراف.",
    zone_close: "الرؤية الجديدة هي طريقة تفكيرنا.",
    zone_cta: "احكِ لنا قصتك",
    bill_title: "ست خدمات تحت سقف واحد",
    bill_hint: "اختر خدمة لتراها.",
    bill_ask: "اسألنا على واتساب",
    bill_media: "الإنتاج الإعلامي",
    bill_media_p: "أفلام وإعلانات وريلز وبودكاست وتصوير فوتوغرافي وتغطية فعاليات، بطاقمنا ومعدّاتنا في موقعك.",
    bill_marketing: "التسويق الرقمي والإعلانات",
    bill_marketing_p: "ندير حساباتك ونصنع محتواها، ونطلق حملاتك الممولة ونتابع نتائجها ونحسّنها باستمرار.",
    bill_branding: "الهوية والتصميم",
    bill_branding_p: "هويات بصرية كاملة وحملات إبداعية ومطبوعات وتغليف وهدايا ترويجية، حتى آخر تفصيلة.",
    bill_web: "المواقع والأدوات",
    bill_web_p: "مواقع ومتاجر وتطبيقات وأنظمة أعمال تُبنى على احتياجك.",
    bill_training: "التدريب والتطوير",
    bill_training_p: "برامج تدريبية عملية لفرق التسويق والإعلام والإنتاج.",
    bill_solutions: "حلول الأعمال المتكاملة",
    bill_solutions_p: "تقنية المعلومات والشبكات، والخدمات اللوجستية وسلاسل الإمداد، وأبحاث السوق.",
    partners_heading: `<span style="color:#fef7f5;">شركاؤنا</span>`,
    strip_title: "ريلز تُشاهَد حتى آخر ثانية.",
    strip_all: "شاهد كل الريلز",
    partners_sub: "يثق بنا كبار العلامات التجارية والمحترفين في مختلف القطاعات",
    contact_h1: "هل أنت مستعد للارتقاء",
    contact_h2: "بعلامتك التجارية؟",
    contact_body: "دعنا نتعاون لنصنع شيئاً استثنائياً. تواصل معنا لنناقش كيف يمكننا مساعدتك في تحويل علامتك التجارية إلى أسطورة.",
    cta_download: "تحميل ملف الأعمال",
    cta_whatsapp: "تواصل عبر واتساب",
    cta_touch: "أرسل رسالة",
    cta_portfolio: "شاهد إنتاجاتنا",
    footer_link_home: "الرئيسية",
    footer_link_about: "من نحن",
    footer_link_services: "خدماتنا",
    footer_link_portfolio: "إنتاجاتنا",
    footer_link_partners: "شركاؤنا",
    footer_copy: "© 2026 وكالة جراي. جميع الحقوق محفوظة.",
    footer_tagline: "نحوّل العلامات التجارية من خلال الإبداع الاستراتيجي وحلول التسويق المبتكرة.",
    footer_explore: "جراي",
    footer_work: "معرض الأعمال",
    footer_talk: "تواصل معنا",
    footer_where: "أين نحن",
    city_cairo: "القاهرة",
    city_mansoura: "المنصورة",
    city_riyadh: "الرياض",
    city_jeddah: "جدة",
    city_madinah: "المدينة المنورة",
    city_yanbu: "ينبع",
    footer_top: "وكالة جراي: العودة إلى الأعلى",
    lang_btn: "English",
    contact_page_h1: "تواصل",
    contact_page_h2: "معنا",
    contact_page_sub: "دعنا نتعاون لنصنع شيئاً استثنائياً. أكمل النموذج أدناه وسنرد عليك في أقرب وقت.",
    form_name_label: "الاسم الكامل",
    form_email_label: "البريد الإلكتروني",
    form_phone_label: "رقم الهاتف",
    form_msg_label: "الرسالة",
    form_name_ph: "أدخل اسمك الكامل",
    form_email_ph: "بريدك@مثال.com",
    form_phone_ph: "+20 10 0000 0000",
    form_msg_ph: "أخبرنا عن مشروعك...",
    form_submit: "إرسال الرسالة",
    form_success: "✓ شكراً! تم إرسال رسالتك بنجاح. سنرد عليك قريباً.",
    form_whatsapp: "أرسلها عبر واتساب",
    form_error: "✗ عذراً! حدث خطأ. يرجى المحاولة مرة أخرى أو مراسلتنا مباشرة.",
    contact_direct: "أو تواصل معنا مباشرة:",
    pair_watch: "شاهد الفيلم",
    partners_all: "تعرّف على شركائنا",
    films_title: "إنتاجات جراي الأصلية",
    film_athar: "أثر",
    film_isc: "الحلول المتكاملة",
    film_yanbu: "خزانات ينبع الاستراتيجية",
    films_tab_films: "أفلام",
    films_tab_podcast: "بودكاست",
    film_motakhases: "بودكاست المتخصص",
    film_motakhases_sub: "المشاكل النفسية لمريض حول العين، مع د. مصطفى جمعة صيام",
    film_dayf: "بودكاست ضيف شرف",
    film_dayf_sub: "حلقة شركة المرعبين المحدودة (Derma Edition)، مع د. أيمن عامر",
    film_habiba_sub: "حلقة مميزة ومختلفة مع العالمي د. أحمد حبيبة",
    pod_label: "بودكاست",
    pod_air: "على الهواء",
    pod_show: "ضيف شرف",
    pod_watch: "شاهد الحلقة",
    pod_all: "كل حلقات البودكاست",
    bts_title: "خلف الكواليس",
    bts_sub: "الضوء، والكاميرا، والناس: هكذا نصنع ما تراه.",
    films_end: "الفيلم القادم قصتك.",
    nav_websites: "المواقع",
    bill_web_see: "شاهد المواقع",
    sites_title: "من المواقع التي بنيناها",
    sites_all: "شاهد كل المواقع",
    ws_eyebrow: "المواقع والأدوات",
    ws_h1a: "مواقع تُرى،",
    ws_h1b: "وتُذكَر.",
    ws_lead: "مواقع ومتاجر ومنصات تدريب وأنظمة أعمال: نصممها ونبنيها ونطلقها، لتعمل على الجوال كما تعمل على الحاسوب، بالعربية والإنجليزية.",
    ws_see: "شاهد أعمالنا",
    ws_count_sites: "مواقع تعمل الآن",
    ws_count_fields: "قطاعات",
    ws_count_screens: "شاشتان لكل موقع",
    ws_work_eyebrow: "من أعمالنا",
    ws_work_title: "مختارات من مواقعنا.",
    ws_work_sub: "بعض المواقع التي صممناها وبنيناها، كما يراها زوارها اليوم على الحاسوب والجوال.",
    ws_visit: "زيارة الموقع",
    ws_qtl_name: "مختبر اختبارات الجودة",
    ws_qtl_kind: "مختبر هندسي · ينبع",
    ws_qtl_p: "مختبر سعودي لاختبارات التربة والخرسانة والأسفلت. بنينا موقعه على هوية QTL التي صممناها، ليعرض الخدمات والاعتمادات ويستقبل طلبات الاختبار.",
    ws_qtl_t1: "الهوية والموقع",
    ws_qtl_t2: "طلب اختبار",
    ws_qtl_t3: "الخدمات والاعتمادات",
    ws_ebdaa_name: "إبداع العاج للمقاولات",
    ws_ebdaa_kind: "مقاولات إنشائية · الرياض",
    ws_ebdaa_p: "مقاول سعودي للأعمال الخرسانية والإنشائية. موقع بتجربة ثلاثية الأبعاد ينقل حجم المشاريع إلى الشاشة، ويقود إلى الملف التعريفي وطلب عرض السعر.",
    ws_ebdaa_t1: "موقع ثلاثي الأبعاد",
    ws_ebdaa_t2: "الملف التعريفي",
    ws_ebdaa_t3: "طلب عرض سعر",
    ws_refit_name: "REFIT",
    ws_refit_kind: "نادٍ رياضي نسائي · المدينة المنورة",
    ws_refit_p: "أول نادٍ نسائي يعمل على مدار الساعة في المدينة المنورة. موقع داكن وحيوي بروح الصالة نفسها، يعرض الحصص والباقات ويقود إلى الاشتراك.",
    ws_refit_t1: "الحصص والمدربات",
    ws_refit_t2: "باقات العضوية",
    ws_refit_t3: "عربي وإنجليزي",
    ws_communityhealth_name: "مجمع صحة المجتمع الطبي",
    ws_communityhealth_kind: "مجمع طبي · ينبع",
    ws_communityhealth_p: "مجمع طبي بثلاثة عشر قسمًا تحت سقف واحد. موقع يقود المريض من البحث عن الطبيب أو التخصص إلى حجز موعده.",
    ws_communityhealth_t1: "دليل الأطباء",
    ws_communityhealth_t2: "بحث بالتخصص",
    ws_communityhealth_t3: "حجز المواعيد",
    ws_cleo_name: "Cléo Clinics",
    ws_cleo_kind: "عيادات جلدية وتجميل · مصر",
    ws_cleo_p: "أربع عيادات تحت سقف واحد في المنصورة ودمياط. موقع فاخر بروح العلامة، يعرض العلاجات والفريق الطبي ويحجز الاستشارة على واتساب.",
    ws_cleo_t1: "حجز الاستشارة",
    ws_cleo_t2: "العروض الموسمية",
    ws_cleo_t3: "الفريق الطبي",
    ws_onecenter_name: "مركز وان للتأهيل الحركي",
    ws_onecenter_kind: "علاج طبيعي وتأهيل · المدينة المنورة",
    ws_onecenter_p: "سبعة أقسام وخطة علاج واحدة. موقع هادئ يشرح كل برنامج، من العلاج المائي إلى إصابات الملاعب، ويحجز الموعد من أي صفحة.",
    ws_onecenter_t1: "البرامج العلاجية",
    ws_onecenter_t2: "قسم نسائي",
    ws_onecenter_t3: "حجز مباشر",
    ws_azzamallam_name: "مجمع د. عزام علام الطبي",
    ws_azzamallam_kind: "مجمع طبي · المدينة المنورة",
    ws_azzamallam_p: "مجمع طبي عام بتخصصات متعددة. موقع يجمع العيادات والعروض وشركات التأمين في مكان واحد، ويضع الحجز أمام الزائر من أول شاشة.",
    ws_azzamallam_t1: "التخصصات",
    ws_azzamallam_t2: "العروض",
    ws_azzamallam_t3: "شركاء التأمين",
    ws_beactive_name: "بي أكتيف",
    ws_beactive_kind: "متجر إلكتروني · المدينة المنورة",
    ws_beactive_p: "متجر متكامل للمراتب والأسرّة ومستلزمات النوم: تصنيفات وعروض وسلة ودفع بالتقسيط عبر تابي وتمارا، مع توصيل داخل المدينة.",
    ws_beactive_t1: "متجر إلكتروني",
    ws_beactive_t2: "الدفع والتقسيط",
    ws_beactive_t3: "العروض والخصومات",
    ws_naya_name: "أكاديمية نايا الطبية",
    ws_naya_kind: "أكاديمية تدريب طبي · المدينة المنورة",
    ws_naya_p: "أكاديمية للتدريب الصحي والتجميلي. موقع يعرض الدورات المعتمدة وتحضير البورد والفعاليات، ويستقبل طلبات التسجيل.",
    ws_naya_t1: "الدورات المعتمدة",
    ws_naya_t2: "التسجيل",
    ws_naya_t3: "الفعاليات",
    ws_azzamallam_lms_name: "مركز عزام علام للتدريب الصحي",
    ws_azzamallam_lms_kind: "منصة تدريب · المدينة المنورة",
    ws_azzamallam_lms_p: "منصة تدريب صحي متكاملة: برامج ودورات ومؤتمرات وتسجيل، وشهادات يمكن التحقق منها، تُدار كلها من لوحة تحكم واحدة.",
    ws_azzamallam_lms_t1: "الدورات والتسجيل",
    ws_azzamallam_lms_t2: "التحقق من الشهادات",
    ws_azzamallam_lms_t3: "لوحة إدارة",
    ws_sys_eyebrow: "لوحات التحكم والأنظمة الداخلية",
    ws_sys_title: "وخلف الشاشة، أنظمة تدير عملك.",
    ws_sys_p: "نبني لوحات تحكم احترافية وأنظمة داخلية على مقاس طريقة عملك، لا العكس: أرقامك كلها في شاشة واحدة، وفرقك على نظام واحد، وتقاريرك جاهزة لحظة تحتاجها بدل جداول متفرقة.",
    ws_sys_1: "لوحات تحكم وتقارير لحظية",
    ws_sys_2: "أنظمة الحجوزات والمواعيد",
    ws_sys_3: "أنظمة إدارة المختبرات",
    ws_sys_4: "منصات التعليم والتدريب",
    ws_sys_5: "إدارة العملاء والمبيعات",
    ws_sys_6: "المخزون والمشتريات",
    ws_sys_note: "آمنة، بصلاحيات لكل دور في فريقك، وتعمل من أي جهاز.",
    ws_d_title: "لوحة التحكم",
    ws_d_live: "مباشر",
    ws_d_k1: "مواعيد اليوم",
    ws_d_k2: "طلبات جديدة",
    ws_d_k3: "نسبة الإنجاز",
    ws_d_chart: "الأداء هذا الشهر",
    ws_d_goal: "الهدف",
    ws_d_s1: "مكتمل",
    ws_d_s2: "قيد التنفيذ",
    ws_d_s3: "جديد",
    ws_d_toast: "حجز جديد · الآن",
    ws_steps_title: "من الفكرة إلى الإطلاق",
    ws_s1: "نفهم",
    ws_s1p: "نبدأ بعملك وجمهورك وما يجب أن يحققه الموقع، قبل أي تصميم.",
    ws_s2: "نصمم",
    ws_s2p: "واجهات بهويتك، تُصمَّم للجوال أولًا ثم للحاسوب.",
    ws_s3: "نبني",
    ws_s3p: "كود سريع وآمن، جاهز لمحركات البحث، بالعربية والإنجليزية.",
    ws_s4: "نطلق ونرعى",
    ws_s4p: "نطلق الموقع ونبقى معه: تحديثات ودعم وتطوير مستمر.",
    ws_end: "موقعك القادم يبدأ برسالة.",
    ws_end_p: "أخبرنا بفكرتك، ونعود إليك بتصوّر وخطة وموعد للإطلاق.",
  },
};

let currentLang = "ar";

function applyLanguage(lang) {
  currentLang = lang;
  const isAr = lang === "ar";
  const t = translations[lang];

  // Set HTML attributes
  document.documentElement.setAttribute("lang", lang);
  document.documentElement.setAttribute("dir", isAr ? "rtl" : "ltr");

  // Replace all [data-i18n] elements via innerHTML
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (t[key] !== undefined) el.innerHTML = t[key];
  });

  // WhatsApp links: open the chat with a first message in the visitor's language
  document.querySelectorAll("[data-wa]").forEach((el) => {
    const about = el.dataset.waAbout;                 // a service's own button names the service
    const text = about ? t.wa_about + t[about].replace("&amp;", "&") : t.wa_message;
    el.href = `https://wa.me/${el.dataset.wa}?text=${encodeURIComponent(text)}`;
  });

  // Replace image descriptions
  document.querySelectorAll("[data-i18n-alt]").forEach((el) => {
    const key = el.getAttribute("data-i18n-alt");
    if (t[key] !== undefined) el.setAttribute("alt", t[key]);
  });

  // Replace placeholder attributes
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    if (t[key] !== undefined) el.setAttribute("placeholder", t[key]);
  });

  // Show/hide lang-specific elements (e.g. rp-title)
  document.querySelectorAll(".lang-en").forEach((el) => {
    el.style.display = isAr ? "none" : "";
  });
  document.querySelectorAll(".lang-ar").forEach((el) => {
    el.style.display = isAr ? "" : "none";
  });

  // Re-run counters in already-animated sections
  document
    .querySelectorAll(".gs-section[data-gs-animated]")
    .forEach((section) => {
      section.querySelectorAll(".gs-counter").forEach((el) => {
        gsRunCounter(el);
      });
    });

  // Update all lang toggle buttons text
  document.querySelectorAll(".lang-toggle").forEach((btn) => {
    btn.textContent = t.lang_btn;
  });

  // Title of the tab: written in Arabic in the page, the English one beside it
  const title = document.querySelector("title[data-en]");
  if (title) {
    title.dataset.ar = title.dataset.ar || title.textContent;
    document.title = isAr ? title.dataset.ar : title.dataset.en;
  }
}

(function initLangSwitcher() {
  // Wire up toggle buttons
  document.querySelectorAll(".lang-toggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyLanguage(currentLang === "en" ? "ar" : "en");
      // only a choice is remembered (the old "grey_lang" was saved on every visit, chosen or not)
      try { localStorage.setItem("grey_lang_choice", currentLang); } catch (e) {}
    });
  });

  // Arabic, unless the visitor chose English before
  let saved = "ar";
  try { saved = localStorage.getItem("grey_lang_choice") || "ar"; } catch (e) {}
  applyLanguage(saved);
})();
