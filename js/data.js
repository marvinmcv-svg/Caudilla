/* Caudilla — single source of truth for the site, the assistant's tools and any future DB seed.
 * Sources:
 *   M  = https://caudilla.com/nuestra-carta/   (menu + prices, page modified 2026-10-07)
 *   H  = https://caudilla.com/                 (hours, phone, address, reservations link)
 *   IG = https://www.instagram.com/caudilla.bo/ (bio + captions)
 *   FB = https://www.facebook.com/p/Caudilla-61574455239008/ (address, email)
 * Nothing here is invented. Anything not public is listed in README → "Needs owner input".
 */
(function (root, factory) {
  const data = factory();
  if (typeof module === "object" && module.exports) module.exports = data;
  else root.CAUDILLA = data;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const SRC_M = "https://caudilla.com/nuestra-carta/";

  const CAUDILLA = {
    config: {
      name: "Caudilla",
      slogan: "Una parrilla contemporánea",            // IG bio
      tagline: "the Caudilla way",                      // IG captions, #thecaudillaway
      parent: "El Arriero",                             // IG bio: "Nuevo concepto de @elarriero.bo"; logo: "EL ARRIERO · EST. 1989"
      since: 1989,                                      // logo lockup "EST. 1989" (H)
      callCenter: "59162244716",                        // H: +591 622 44716
      whatsapp: "59162244716",                          // H: "WhatsApp" button (wa.link/zw635k) next to the same number — confirm with owner
      reservations: "https://tinyurl.com/Caudillareservations", // H: "Reservar"
      instagram: "https://www.instagram.com/caudilla.bo/",
      facebook: "https://www.facebook.com/people/Caudilla/61574455239008/",
      parentInstagram: "https://www.instagram.com/elarriero.bo/",
      email: "admin@caudilla.com",                      // FB
      maps: "https://maps.app.goo.gl/UiaJUzLPpVpdtLGz7", // H
      address: "Edificio Green Tower, Torre II, Planta Baja", // H
      area: "Equipetrol",                               // tiktok @foodish.bo "Restaurante Caudilla en Equipetrol"
      city: "Santa Cruz de la Sierra",
      country: "Bolivia",
      timezone: "America/La_Paz",
      currency: "Bs",
      locale: "es-BO",
      phonePrefix: "591",
      phoneDigits: 8,
    },

    // Opening hours (H). Day 0 = Sunday. Multiple services per day.
    hours: {
      0: [["11:30", "15:30"]],
      1: [["12:00", "15:00"], ["19:00", "23:00"]],
      2: [["12:00", "15:00"], ["19:00", "23:00"]],
      3: [["12:00", "15:00"], ["19:00", "23:00"]],
      4: [["12:00", "23:00"]],
      5: [["12:00", "23:00"]],
      6: [["12:00", "23:00"]],
    },
    hoursText: [
      ["Lunes – Miércoles", "12:00 – 15:00 · 19:00 – 23:00"],
      ["Jueves – Sábado", "12:00 – 23:00"],
      ["Domingo", "11:30 – 15:30"],
    ],

    // One location. Kept as a list so the ordering code stays branch-aware.
    branches: [
      { id: "green-tower", name: "Caudilla · Green Tower", whatsapp: "59162244716",
        address: "Edificio Green Tower, Torre II, Planta Baja · Equipetrol", maps: "https://maps.app.goo.gl/UiaJUzLPpVpdtLGz7" }, // H
    ],

    // ---- La carta (M) ----
    menu: [
      { id: "compartir", name: "Para compartir", items: [
        { id: "empanada-criolla", name: "Empanada Criolla", price: 6, desc: "Carne cortada a cuchillo" }, // M
        { id: "chorizo", name: "Chorizo", price: 22, desc: "" },                                           // M
        { id: "morcilla", name: "Morcilla", price: 16, desc: "" },                                         // M
        { id: "palta-parrilla", name: "Palta a la parrilla", price: 44, desc: "", veg: true },              // M
        { id: "mollejas-chimichurri", name: "Mollejas seleccionadas a la parrilla", price: 64, desc: "Con chimichurri", hot: true, img: "assets/img/ig/mollejas.webp" }, // M · IG Dff6uM5tlX5
        { id: "mollejas-teriyaki", name: "Mollejas seleccionadas con salsa teriyaki", price: 70, desc: "Caramelizadas con salsa teriyaki y ají gusanito", spicy: true }, // M
        { id: "rinones", name: "Riñones a la parrilla", price: 48, desc: "Con chimichurri" },               // M
        { id: "chinchulines", name: "Chinchulines a la parrilla", price: 52, desc: "Con chimichurri" },      // M
        { id: "provolone", name: "Queso provolone", price: 62, desc: "Al tomate, al orégano o al pesto", veg: true }, // M
        { id: "carpaccio-caudilla", name: "Carpaccio Caudilla", price: 86, desc: "Churrasco de filet, higo, piñones, rúcula, queso parmesano y vinagreta de higo" }, // M
        { id: "tartar-filet", name: "Tartar de filet", price: 88, desc: "Con tostaditas" },                 // M
        { id: "tuetano", name: "Tuétano a la parrilla", price: 54, desc: "Con chimichurri de la casa y pan tostado" }, // M
        { id: "taquito-bone-marrow", name: "Taquito de bone marrow", price: 92, desc: "Gaoneras de ribeye, tuétano a la parrilla y salsa de aguacate" }, // M
        { id: "kfc", name: "KFC", price: 58, desc: "Korean Fried Chicken", spicy: true, hot: true, img: "assets/img/ig/kfc.webp" },        // M · IG Dfx6Ty5Oxkx
        { id: "sando-caudilla", name: "Sando Caudilla", price: 94, desc: "Katsu sando con churrasco de filet y salsa tonkatsu", img: "assets/img/sando-caudilla.webp" }, // M
        { id: "croque-sando", name: "Croque Sando", price: 86, desc: "Churrasco de filet, queso provolone, salsa Caudilla y caviar de mostaza" }, // M
        { id: "taquitos-ribeye", name: "Taquitos de ribeye", price: 78, desc: "Ribeye, cebolla encurtida y salsa chipotle", spicy: true }, // M
        { id: "taquitos-portobello", name: "Taquitos de portobello", price: 74, desc: "Portobello, cebolla encurtida y salsa chipotle", spicy: true, veg: true }, // M
        { id: "taquitos-adobados", name: "Taquitos adobados", price: 74, desc: "Picaña y pico de gallo de piña asada" }, // M
        { id: "matambrito-cerdo", name: "Matambrito de cerdo", price: 62, desc: "A la parrilla con chimichurri" }, // M
      ]},
      { id: "ensaladas", name: "Ensaladas", items: [
        { id: "ensalada-palermo", name: "Ensalada Palermo", price: 68, desc: "Mix de lechugas, pepino, manzana verde y salsa de la casa sobre una milanesa de pollo", img: "assets/img/ensalada-palermo.webp" }, // M
        { id: "ensalada-riviera", name: "Ensalada Riviera", price: 64, desc: "Quinoa, pepino, tomate, cebolla, queso ricota, menta, garbanzo tostado y palta", veg: true }, // M
        { id: "ensalada-caudilla", name: "Ensalada Caudilla", price: 98, desc: "Camarones al ajillo, blue cheese, nueces y salsa de la casa" }, // M
        { id: "cesar-pollo", name: "Ensalada César con pollo", price: 64, desc: "Con pollo" },              // M
        { id: "cesar-salmon", name: "Ensalada César con salmón", price: 74, desc: "Con salmón" },           // M
        { id: "ensalada-rucula", name: "Ensalada de rúcula", price: 44, desc: "Vinagreta de higo, palta y queso parmesano", veg: true }, // M
        { id: "ensalada-kale", name: "Ensalada de kale", price: 54, desc: "Blue cheese, crutones y reducción de aceto balsámico", veg: true, img: "assets/img/ensalada-kale.webp" }, // M
        { id: "vegetales-parrilla", name: "Vegetales a la parrilla", price: 64, desc: "Vegetales de temporada", veg: true }, // M
      ]},
      { id: "carnes", name: "Carnes a la parrilla", items: [
        { id: "colita-cuadril", name: "Colita de cuadril", price: 244, desc: "" },                          // M
        { id: "ojo-de-bife", name: "Ojo de bife", price: 238, desc: "" },                                   // M
        { id: "ojo-de-bife-brangus", name: "Ojo de bife Brangus", price: 184, desc: "" },                   // M
        { id: "entrana", name: "Entraña", price: 172, desc: "Ocasionalmente" },                             // M
        { id: "bife-chorizo-brangus", name: "Bife de chorizo Brangus", price: 184, desc: "" },              // M
        { id: "asado-de-tira", name: "Asado de tira", price: 238, desc: "", img: "assets/img/asado-de-tira.webp" }, // M
        { id: "churrasco-filet", name: "Churrasco de filet", price: 184, desc: "" },                        // M
        { id: "baby-picana", name: "Baby picaña", price: 208, desc: "Ocasionalmente" },                     // M
        { id: "punta-de-s", name: "Punta de S", price: 192, desc: "" },                                     // M
        { id: "bife-de-chorizo", name: "Bife de chorizo", price: 238, desc: "" },                           // M
        { id: "baby-beef", name: "Baby beef", price: 292, desc: "" },                                       // M
        { id: "tablita-caudilla", name: "Tablita Caudilla", price: 256, desc: "Corte del día y asado de tira" }, // M
      ]},
      { id: "acompanar", name: "Para acompañar", items: [
        { id: "pure-rustico", name: "Puré de papa rústico", price: 22, desc: "", veg: true },               // M
        { id: "papa-provenzal", name: "Papa a la provenzal", price: 22, desc: "", veg: true },              // M
        { id: "papa-frita", name: "Papa frita", price: 20, desc: "", veg: true },                           // M
        { id: "yuca-frita", name: "Yuca frita", price: 20, desc: "", veg: true },                           // M
        { id: "arroz-queso", name: "Arroz con queso", price: 14, desc: "", veg: true },                     // M
        { id: "arroz-graneado", name: "Arroz graneado", price: 20, desc: "", veg: true },                   // M
        { id: "ensalada-mixta", name: "Ensalada mixta", price: 20, desc: "", veg: true },                   // M
      ]},
      { id: "comfort", name: "Comfort food", items: [
        { id: "steak-fries", name: "Steak & Fries", price: 188, desc: "Escogé tu salsa: Caudilla, a la Stroganoff, chorellana con huevo frito o a las 3 pimientas", img: "assets/img/steak-fries.webp", hot: true }, // M · IG Df8R81gBtB7, DfXTlyRpVff
        { id: "hamburguesa-caudilla", name: "Hamburguesa Caudilla", price: 86, desc: "220 g de baby picaña, queso provolone, cebolla caramelizada y tocino" }, // M · IG De72NTUPqZo
        { id: "hamburguesa-clasica", name: "Hamburguesa Clásica", price: 86, desc: "220 g de baby picaña, queso mozzarella, lechuga, tomate, cebolla y tocino" }, // M
        { id: "milanesa-pollo", name: "Milanesa de pollo", price: 108, desc: "" },                          // M
        { id: "milanesa-ternera", name: "Milanesa de ternera", price: 118, desc: "" },                      // M
        { id: "napo-pollo", name: "Milanesa a la napolitana de pollo", price: 132, desc: "Mozzarella, tomate fresco, salsa de la casa y orégano" }, // M
        { id: "napo-ternera", name: "Milanesa a la napolitana de ternera", price: 138, desc: "Mozzarella, tomate fresco, salsa de la casa y orégano" }, // M
        { id: "napo-berenjena", name: "Milanesa a la napolitana de berenjena", price: 136, desc: "Mozzarella, tomate fresco, salsa de la casa y orégano", veg: true }, // M
        { id: "stroganoff-pollo", name: "Milanesa a la Stroganoff de pollo", price: 138, desc: "Queso, salsa de la casa, champiñones y cebolla caramelizada" }, // M
        { id: "stroganoff-ternera", name: "Milanesa a la Stroganoff de ternera", price: 148, desc: "Queso, salsa de la casa, champiñones y cebolla caramelizada" }, // M
        { id: "vodka-pollo", name: "Milanesa alla vodka de pollo", price: 152, desc: "Queso y salsa alla vodka cremosa", spicy: true, hot: true }, // M · IG DZ3ZoQPup8S
        { id: "vodka-ternera", name: "Milanesa alla vodka de ternera", price: 162, desc: "Queso y salsa alla vodka cremosa", spicy: true, hot: true }, // M · IG DZ3ZoQPup8S
        { id: "medio-pollo", name: "Medio pollo", price: 98, desc: "Deshuesado a las brasas" },             // M
        { id: "filet-coliflor", name: "Filet de coliflor", price: 52, desc: "A la brasa, con zucchini y salsa de albahaca", veg: true }, // M
        { id: "trucha-limon", name: "Trucha al limón", price: 128, desc: "" },                              // M
        { id: "salmon", name: "Filet de salmón", price: 202, desc: "" },                                    // M
        { id: "salmon-roquefort", name: "Filet de salmón al Roquefort", price: 210, desc: "" },             // M
        { id: "salmon-teriyaki", name: "Filet de salmón con salsa teriyaki", price: 210, desc: "" },        // M
      ]},
      { id: "postres", name: "Postres", items: [
        { id: "torta-helada", name: "Torta helada", price: 38, desc: "", veg: true },                       // M
        { id: "flan-arriero", name: "Flan Arriero con dulce de leche", price: 38, desc: "", veg: true },    // M
        { id: "creme-brulee", name: "Crème brûlée", price: 42, desc: "", veg: true },                       // M
        { id: "cheesecake-vasco", name: "Cheesecake vasco", price: 44, desc: "", veg: true },               // M
        { id: "torta-chocolate", name: "Torta de chocolate", price: 62, desc: "Para compartir", veg: true }, // M
        { id: "apple-crumble", name: "Apple crumble con helado", price: 42, desc: "", veg: true },          // M
      ]},
    ],

    // Hero banners (prices must match the menu above).
    banners: [
      { ref: "asado-de-tira", kicker: "Carnes a la parrilla", title: ["Asado", "de tira"], line: "En tabla, con la carne de siempre de El Arriero, desde 1989.", img: "assets/hero/asado-de-tira.webp", mimg: "assets/hero/m/asado-de-tira.webp", tone: "dark", bg: "#0b0d0b", pos: "50% 62%" },
      { ref: "steak-fries", kicker: "Comfort food", title: ["Steak", "& Fries"], line: "Caudilla, Stroganoff, chorellana o 3 pimientas. Vos elegís la salsa.", img: "assets/hero/steak-fries.webp", tone: "dark", bg: "#2a1a0c", pos: "50% 40%" },
      { ref: null, from: 74, cat: "compartir", kicker: "Se come con las manos", title: ["Taquitos", "de la casa"], line: "Ribeye, portobello o adobados de picaña. Cebolla encurtida y chipotle.", img: "assets/hero/taquitos.webp", tone: "dark", bg: "#1a0503", pos: "50% 50%" },
      { ref: "sando-caudilla", kicker: "Para compartir", title: ["Sando", "Caudilla"], line: "Katsu sando con churrasco de filet y salsa tonkatsu.", img: "assets/hero/sando-caudilla.webp", tone: "dark", bg: "#1c0f06", pos: "50% 45%" },
      { ref: null, kicker: "Just the two of us", title: ["Tu mesa", "te espera"], line: "Reservá tu espacio y brindá the Caudilla way.", img: "assets/hero/brindis.webp", tone: "dark", bg: "#000700", pos: "50% 30%" },
    ],

    // Featured / signatures (from IG captions)
    featured: [
      { ref: "steak-fries", tag: "Comfort food", quote: "The kind of craving you don't ignore", url: "https://instagram.com/p/Df8R81gBtB7", img: "assets/img/ig/steak-stroganoff.webp", pos: "50% 80%" },
      { ref: "mollejas-chimichurri", tag: "Para compartir", quote: "Mollejas done the Caudilla way", url: "https://instagram.com/p/Dff6uM5tlX5", pos: "50% 100%" },
      { ref: "kfc", tag: "Picante", quote: "Korean Fried Chicken, the Caudilla way", url: "https://instagram.com/p/Dfx6Ty5Oxkx", pos: "50% 95%" },
      { ref: "sando-caudilla", tag: "Para compartir", quote: "Love at first sight is cute", url: "https://instagram.com/p/DZpq1kkpsse", img: "assets/img/ig/sando-cerca.webp", pos: "50% 75%" },
      { ref: "asado-de-tira", tag: "Carnes a la parrilla", quote: "La carne es siempre igual de buena", url: "https://instagram.com/p/DOPNjwvklaX", img: "assets/img/ig/asado-mesa.webp", pos: "50% 60%" },
    ],

    // Plain facts for the assistant
    facts: [
      "Caudilla es una parrilla contemporánea en Santa Cruz de la Sierra, Bolivia.",
      "Caudilla es el nuevo concepto de El Arriero, parrilla fundada en 1989.",
      "La carne en Caudilla es siempre igual de buena que en El Arriero.",
      "Está en el Edificio Green Tower, Torre II, planta baja, en Equipetrol.",
      "Se puede reservar mesa y pedir para recoger (pickup) al +591 622 44716 o por WhatsApp.",
      "Horario: lunes a miércoles 12:00–15:00 y 19:00–23:00; jueves a sábado 12:00–23:00; domingo 11:30–15:30.",
      "Hay coctelería: el martini se sirve shaken or stirred, con oliva o twist.",
      "No hay información publicada sobre alérgenos; hay que consultar al restaurante.",
    ],

    story: {
      eyebrow: "Desde 1989",
      title: "La hija creativa de El Arriero",
      paragraphs: [
        "Caudilla es el nuevo concepto de El Arriero: una parrilla contemporánea donde la carne de siempre se cruza con sandos, taquitos, milanesas y coctelería.",
        "La carne en Caudilla, como en El Arriero, es siempre igual de buena. Lo demás se hace the Caudilla way.",
      ],
      timeline: [
        { year: "1989", text: "Nace El Arriero, parrilla de Santa Cruz." },
        { year: "Hoy", text: "Caudilla abre en el Green Tower, Equipetrol." },
        { year: "Siempre", text: "Lo bueno siempre se comparte." },
      ],
    },

    // Instagram posts used on the page (captions from IG)
    posts: [
      { url: "https://instagram.com/p/Df8R81gBtB7", img: "assets/img/ig/steak-stroganoff.webp", caption: "Steak & Fries a la Stroganoff, the kind of craving you don't ignore." },
      { url: "https://instagram.com/p/De0FS6EFOzc", img: "assets/img/ig/martini.webp", caption: "Shaken or stirred? Olive or twist? Have it your way." },
      { url: "https://instagram.com/p/Dfx6Ty5Oxkx", img: "assets/img/ig/kfc.webp", caption: "KFC - Korean Fried Chicken, the Caudilla way 🌶️" },
      { url: "https://instagram.com/p/DfqIAsFNP27", img: "assets/img/ig/caballo.webp", caption: "Just the two of us. 🍸🐎" },
      { url: "https://instagram.com/p/Dff6uM5tlX5", img: "assets/img/ig/mollejas.webp", caption: "Mollejas done the Caudilla way. 🍸🐎" },
      { url: "https://instagram.com/p/DcZugj9O3au", img: "assets/img/ig/espresso-martini.webp", caption: "Dinner, the Caudilla way." },
      { url: "https://instagram.com/p/DWzo75eDqCW", img: "assets/img/ig/vibe.webp", caption: "Caudilla is not just a place, it's a vibe. 🍸🐎" },
      { url: "https://instagram.com/p/DOdxRXkji9k", img: "assets/img/ig/mediodia.webp", caption: "Los mediodías en Caudilla tienen un gustito diferente." },
    ],

    gallery: [
      { img: "assets/img/cena.webp", alt: "Cena en Caudilla: ensalada de kale y asado de tira", url: "https://www.instagram.com/caudilla.bo/" },
      { img: "assets/img/taquitos.webp", alt: "Taquitos con cebolla encurtida y un trago", url: "https://www.instagram.com/caudilla.bo/" },
      { img: "assets/img/brindis.webp", alt: "Brindis con martinis en Caudilla", url: "https://instagram.com/p/De0FS6EFOzc" },
      { img: "assets/img/ensalada-palermo.webp", alt: "Ensalada Palermo sobre milanesa de pollo", url: "https://www.instagram.com/caudilla.bo/" },
      { img: "assets/img/salon.webp", alt: "El salón de Caudilla", url: "https://www.instagram.com/caudilla.bo/" },
      { img: "assets/img/ensalada-kale.webp", alt: "Ensalada de kale", url: "https://www.instagram.com/caudilla.bo/" },
    ],
  };

  CAUDILLA.catalog = function () {
    const out = {};
    for (const cat of CAUDILLA.menu) {
      const kind = { compartir: "starter", ensaladas: "salad", carnes: "main", acompanar: "side", comfort: "main", postres: "dessert" }[cat.id];
      for (const it of cat.items) {
        out[it.id] = { id: it.id, name: it.name, price: it.price, kind, cat: cat.id, catName: cat.name,
          desc: it.desc || "", veg: !!it.veg, spicy: !!it.spicy, hot: !!it.hot, img: it.img || null, src: SRC_M };
      }
    }
    return out;
  };

  return CAUDILLA;
});
