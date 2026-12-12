const APP_VERSION = '0.4.29';
const BUILD_ID = '24c7ad46c44f';
const shuSheetPaths = ["assets/shu-walk-00.png","assets/shu-walk-01.png","assets/shu-walk-02.png","assets/shu-walk-03.png","assets/shu-walk-04.png","assets/shu-walk-05.png","assets/shu-walk-06.png","assets/shu-walk-07.png","assets/shu-walk-08.png","assets/shu-walk-09.png","assets/shu-walk-10.png","assets/shu-walk-11.png","assets/shu-walk-12.png","assets/shu-walk-13.png","assets/shu-walk-14.png","assets/shu-walk-15.png","assets/shu-close-00.png","assets/shu-close-01.png","assets/shu-close-02.png","assets/shu-close-03.png","assets/shu-close-04.png","assets/shu-close-05.png","assets/shu-close-06.png","assets/shu-close-07.png","assets/shu-close-08.png","assets/shu-close-09.png","assets/shu-close-10.png","assets/shu-close-11.png","assets/shu-close-12.png","assets/shu-close-13.png","assets/shu-close-14.png","assets/shu-close-15.png"];
const fishSheetPaths = ["assets/swim-overview.png","assets/swim-tang.png","assets/swim-tang-depth.png","assets/swim-clown.png","assets/swim-clown-depth.png","assets/swim-ray.png","assets/swim-ray-depth.png","assets/swim-shark.png","assets/swim-shark-depth.png","assets/swim-jelly.png","assets/swim-jelly-depth.png","assets/swim-carp.png","assets/swim-carp-depth.png","assets/swim-tetra.png","assets/swim-tetra-depth.png","assets/swim-arowana.png","assets/swim-arowana-depth.png","assets/swim-discus.png","assets/swim-discus-depth.png","assets/swim-guppy.png","assets/swim-guppy-depth.png","assets/swim-bichir.png","assets/swim-bichir-depth.png","assets/swim-bannerfish.png","assets/swim-bannerfish-depth.png","assets/swim-cardinalfish.png","assets/swim-cardinalfish-depth.png"];

const scope = new URL(self.registration.scope);
const cachePrefix = 'shuu-aquarium-game:pages:' + scope.pathname + ':';
const releaseCache = cachePrefix + APP_VERSION + ':' + BUILD_ID;
const indexURL = new URL('index.html', scope).href;
const updateURL = new URL('update.html', scope).href;
// The Pages build supplies SRI strings for the exact files in this release.
const releaseIntegrity = {"admission-pop.js":"sha256-vV+L/NkjUBTFdvlxeIwmqm58RB/NO70XbZPWNJe1Iew=","advisor.js":"sha256-VaOB2mMTgcDIhjJPOfaQM8dE6Zffy+tHcAG5+BqTsJ4=","ambient.js":"sha256-E2Z9RKL6TEqxohG5H3+cgsQZfQ/B4eVUD/Qt/Z2ZN7s=","amenity-art.js":"sha256-zXXnGrQ1OCnvp4/awlm+ztxj+BJ6GUY4DBASAsPqEDE=","animal-care.js":"sha256-50gETam3p3FufhMkzkdUEqJRy3s0cX00JsUWaRpXN7U=","animal-records.js":"sha256-LHWrwbKVNltvl8AsexSdN6eXaVzu2Ies6/Hm2uI71pU=","app.js":"sha256-Spl+eoRqHozJMv/j78Hu8UJzbxNHrqhG3Q/KB/SU9g8=","arrival-balance.js":"sha256-kpIoOiAqtZ95dTyYKAQWrzZ97YGLWvEgnKP/b1kSibM=","assets/bench-back.webp":"sha256-+tlpQVKbKhTou5U6K/+5B6mgRlrFAfCqgyPcqtL74KM=","assets/bench.webp":"sha256-FUO7uFUzG0D5HtBqc/o9cJd2zTRfP3T0JgCQEB7XQHc=","assets/closure-anemonefish.png":"sha256-8rSnjv9+01GI0Cu2WEEbMJiLCWtf+v3nrfdad67rqcg=","assets/closure-angelfish.png":"sha256-rXhscf/99Gyvo6IIHfwW9dXlPYxfhAr5Psesrl6Lzqo=","assets/closure-tang.png":"sha256-qNH0dJ76grSm3rKf3OIYCWJlZ/Exmxr1V4bZjni9RVU=","assets/door.webp":"sha256-ABGwa0w07SZ0Finq+LN87JTWheI25g7fo+575aPYIIE=","assets/icon-192.png":"sha256-8ybC4VRh6kSOa7clDyNEOwQRkO+IcxeL50AFHLKjEZ8=","assets/icon-512.png":"sha256-x/TEscfpf/1sO2kFKAxO//wl8XoryDmoWcg0UjwH1eM=","assets/lamp.webp":"sha256-ZYK523s6/yc1Baob189K2P5fl9RKL2zBwhRq+drDtmc=","assets/large-deep.webp":"sha256-vlzc58pyHapLaNsPpgHcXZL750LPiww4GoONuZewB+8=","assets/large.webp":"sha256-NV2aFDkh27zzLqQxWsLKHlyH5CLYLV20FxyZV00VnHQ=","assets/medium.webp":"sha256-1LaTFzkErNU5DUvHcwNODY+TxSFCXg9HlaqF2AxSjEo=","assets/plant.webp":"sha256-ELKNPmg24W2P3YHT/P/CLG0HhwyyW+mp/30SxPiRIkk=","assets/round.webp":"sha256-QJXK0cIl46aHpEnX1aJ3HMtGav0U6GrCZ5JHwUzECQo=","assets/shione-gallery.webp":"sha256-EbsFgNL6CLwUyc7fVinrnrM9V0GKUlNirJg7oZf7vuk=","assets/shu-close-00.png":"sha256-MdZUEuugh5AUjUBQ91iJwIkJCRs40GVePGNO9UhbLyI=","assets/shu-close-01.png":"sha256-idd6dL5tvH70lKLvLYSn4vgN5WEZMb/PTEl3uYJ+0R0=","assets/shu-close-02.png":"sha256-sj0T1WQS6ULLyPRyYfJye4qV4cya4pSA/1zO4j+NdG4=","assets/shu-close-03.png":"sha256-ymql+Zg3sNCnuDtsnk4aRIDShFCMVv1Ce+xVVI72k7U=","assets/shu-close-04.png":"sha256-z1W+kd0TQzLvAiBms2+1tAGaKA31oBzVbMOYKFOOkHY=","assets/shu-close-05.png":"sha256-ERslebiFihCF5IvlFrFMEiCsbj5nda+Oy4Dsf2o8bQY=","assets/shu-close-06.png":"sha256-RJUaYCi/7FEpkjsY6lmJ/LyaFnaz/xtW18t2JhZpa7Q=","assets/shu-close-07.png":"sha256-RSCoKfX416iV6AJUxfnIr71m94pBZfX2GeVzR4ZvkX4=","assets/shu-close-08.png":"sha256-+rbQtSu20bSfZYXTqlOTMJMotJ2tEmoaO2lEG9055SM=","assets/shu-close-09.png":"sha256-jfTV1p5zdF0Nu/GOLqY0dZVhmEMI89Im7+SuvW59g/g=","assets/shu-close-10.png":"sha256-fxVr3+OWO/peF50HaUgaOISiCruUXvvs4ezldmZJ7V4=","assets/shu-close-11.png":"sha256-4Bg8JDubD8B8pbyMGUTnI1nHglAPpnxRnvEp3sAodAA=","assets/shu-close-12.png":"sha256-xtd7BnMu5FYcm0YRJAvScN2p/Gn5YdwsAqNNV0Su7Ok=","assets/shu-close-13.png":"sha256-ZlAxIOriyzqcppT5DAOoL8h4dytO+fRz+p5gIFBG5IQ=","assets/shu-close-14.png":"sha256-pb0rROLDIy4vdtutags4ygGaBBgj4zLM8BPXTK6rC10=","assets/shu-close-15.png":"sha256-cv9g+ZChYp3Qqa5DAIJuzwHiZoqrYsnxodtcczz1np4=","assets/shu-walk-00.png":"sha256-e5XFISbR1P5MZE02dPGTs7ChA0JYse9vs8jIqGfJIOk=","assets/shu-walk-01.png":"sha256-rlBGqL/ZSqV+f23yrq77BKXUdACpOw1Xd3BFrjHvHlU=","assets/shu-walk-02.png":"sha256-6JFaRBZ2D08SMPAP5MFzKY5POYEN9Chf9bt7CwFxo4A=","assets/shu-walk-03.png":"sha256-St5s+Gj2ZxvhySVvypwqIRKcQmXqefh8cjzRhQokvV8=","assets/shu-walk-04.png":"sha256-b9PCsybOAF8PVn60I15hpDShoqjr26db0uRl0tvPodc=","assets/shu-walk-05.png":"sha256-nbXKqwZpjgwvwDKP98vGCLpMQbQjpcKAm7LYoDbilXo=","assets/shu-walk-06.png":"sha256-UO0p+BV32j5ZXfuVx7Q4svV2H3PYgV8fZMkCRUQufwc=","assets/shu-walk-07.png":"sha256-A2Pe9gfM6uLgbze9gSLqDUskNCMjXAuzDGeHrH/M6mM=","assets/shu-walk-08.png":"sha256-BTpSaZCN8QWJTMDuaqySFNXO2C1gKyw8Wg4uvkkDy1Q=","assets/shu-walk-09.png":"sha256-OhtSlNTsGbqsxmXI3IAMCYhjJj1HlZixNtmoR7EoVwI=","assets/shu-walk-10.png":"sha256-mBBsZ9vh3SUp0iCWPmmJwa+KKwkwLiOlavsAQoWhRfI=","assets/shu-walk-11.png":"sha256-weQdhLvMR+0rOcv5uf5xSe/acPqqyhw0N5PzpBKtKw8=","assets/shu-walk-12.png":"sha256-C0aRewX3hfqwteWm9GTBbH+gkPI5x/Rp7FIpgPBYkqE=","assets/shu-walk-13.png":"sha256-7C6AF90E0HdUu7oUtG/xFDN30sx7IWreGlxQ15sIPTU=","assets/shu-walk-14.png":"sha256-i0r4wN4N3esmP/5nkrgwnl+OS8erUDGT+drd8N5o/sc=","assets/shu-walk-15.png":"sha256-oWj3o1EQe0J6uXANeg74EB66hYBfQbipMEy47gKtDhY=","assets/sign-back.webp":"sha256-MWKZTMjWlQMvNLpWPQ35v/cgLgU6UdsylQ01P/yZP+Q=","assets/sign.webp":"sha256-k1cSXjTwOd5/lUQ+0XwGAXzRDIXHktOtrzymbKDefUA=","assets/small.webp":"sha256-wLCeEKuMv70cAzxLVNE2yO1CgS67zAdnKRBbGAbWq34=","assets/swim-arowana-depth.png":"sha256-n4ZTRt+0ozxiCe3asF++AKH1IwZ2axgihupuWY/Qzuc=","assets/swim-arowana.png":"sha256-xjoKYdu+yJbKVUzXFomMWFPaAkNEUv7DOrhn42+5xWQ=","assets/swim-bannerfish-depth.png":"sha256-7VBHKCUfzm6Wd/DnJ3JT20q7K9VVqNNAjdgZvWYNhcI=","assets/swim-bannerfish.png":"sha256-4Rs0l5NEXmXqCkI8e+ajgo0tmIRMxX8DVNZgdtEo6ec=","assets/swim-bichir-depth.png":"sha256-ZjSAoU6P2s+Fn2ZEGhB6NdS0Cm/xmxZ3/weSeIsVr50=","assets/swim-bichir.png":"sha256-8Ofhpi3bYxp052yUSy1V/pti3/i8MZx+tzEUY25zgWs=","assets/swim-cardinalfish-depth.png":"sha256-80xCaTFjklCHvcSrUYF5oVK/UlBbxfcI/Pr63pMs5M8=","assets/swim-cardinalfish.png":"sha256-eVSgh7bQx8oxmLWBRu11Ofpj3hiVC4U/wh3AlhjezAg=","assets/swim-carp-depth.png":"sha256-gwbrO9mnNNYfJ8qLaKQw3tnCdZjHXisJwH/QjJJVzP8=","assets/swim-carp.png":"sha256-TV18sNtQuw9DRIMZzw+br+tbcjlzO2exKU62+kv8Ilw=","assets/swim-clown-depth.png":"sha256-MoOaBbY3I/2Chhw7e3TSFRV+xlyIfkdQ2UR3dQz8agc=","assets/swim-clown.png":"sha256-vhpwRo2YOOk+17Mo9NjKSLD/nANs2hcRb/Bno0lQEz8=","assets/swim-discus-depth.png":"sha256-XfZsd46mjP6QPnUpuy56YycLm7BsC0DOhHs0cf9y51k=","assets/swim-discus.png":"sha256-JT81nsgg3a6CHKflFUbDXGo98W14Qn3xfnrf7MzqMdc=","assets/swim-guppy-depth.png":"sha256-5T7jF0xWVGvznXApxrROIKw01Wey5zX9Or9zaam7wYA=","assets/swim-guppy.png":"sha256-80PgrQhLUmbGiDo0mp7tLO47NtnLrUit+H9koQGWuQE=","assets/swim-jelly-depth.png":"sha256-eNwyqfnUrS775Ulh10nqRCBr1mPd4cYpnJ5opx4Zxrw=","assets/swim-jelly.png":"sha256-FKjxoHhjsnCvzxTPElT/ir+0eRx+L1gbiHf4D7olLMo=","assets/swim-overview.png":"sha256-kC5YnroCM+HjBPi8SRasslnML/Zdc4NhCvdgdwfxpiE=","assets/swim-ray-depth.png":"sha256-EeX0Ncn8qaIvVMdERcW2EMB+w1rblsaoivTgNKrsPUk=","assets/swim-ray.png":"sha256-WcubT0sx+N7jqOFaK47wk+rNpXkkJce1uRWVRv0NzPo=","assets/swim-shark-depth.png":"sha256-lMcDEpkEUJgsH5suGNtwEDARWChDZ5eokdQExnSSM50=","assets/swim-shark.png":"sha256-ki8EZ6xOmhO5AqMffW4k1jTH/4aUCPLR9Pm6hQ9kNGs=","assets/swim-tang-depth.png":"sha256-M18kIYNzOus6UxuXzHXkSyK4HJ4/kUp10yfiWRFApoQ=","assets/swim-tang.png":"sha256-vqA1tovAu9anX6tvYzLL3F6GR6LLYEWy9V6lKPYwRqk=","assets/swim-tetra-depth.png":"sha256-eFeb9rpgOuI2dsdXKV/qfNKYi6TqgBr4We5fPJNi0oM=","assets/swim-tetra.png":"sha256-5UBYIcmYiRqf4+cimTFYQWQMGCB+UNkzNc6CshFCXw4=","assets/ui-pixels.png":"sha256-Ti6SpYRghMVJpdLHTskRy91fu3k8fZNhX7Nk7hWy/xc=","assets/walk-reef.png":"sha256-Ahve//alHayjTAJ6k+bKaTcJbRnwfgXgNW/E7qlAJLw=","assets/wall-tile.webp":"sha256-7foOKbfjMPPag0aE/d6UJ2wp6xHqM4RRooSz8uPeXN8=","assets/wall.webp":"sha256-wqhCEHlblTogdSs1JUE/f0VP5X3J6lPuMYx78cFOPZQ=","build-batch.js":"sha256-HBtLcPJFV3jI0a5wWIewiOnxuZ+i9/j1Xr8ukM9E8cw=","build-catalog.css":"sha256-KFQTB9dv3IPEHfDdstcfPePJVfASjSa/hmKEHjzXPxY=","building-art.js":"sha256-KsVMQaykbNdAo/uKWFPAFO+2Nv/u9vEWpEf9Wn9E17o=","care-alerts.js":"sha256-TJWuLm2/u9fpcDYRYF23A/7TQp1ZMy0JOci7jRvyHHo=","care-balance.js":"sha256-xNrj6baISGkrgFW69ee5g0TXlzeY82wiwK5n5p+KT9w=","care-supplies.js":"sha256-Sb3dkkrLraz1NKOuQT64Imb5iTiCi8jiyZa/Pr3f1Ng=","care-ui.js":"sha256-3ShSyoQLC3pMDoVCo72VeU0y+grGJG68l3ymONXq4DI=","commerce.js":"sha256-FNalBoshTQe79/znJGPCvwylaT2LS0gIIqV8xQdk6dc=","commercial-ledger.js":"sha256-YIdr+BMzqTohl2VsKHWMQgJNwr3ZDp7xnTOJrO31weM=","counter-scene.js":"sha256-4u7Pc6eU8UfoKMYchyuy+FSUgCJk59QZKH40KvfIRqc=","detail-status.css":"sha256-66ri+NWQdMAqr+u9+NRsTtj5PSyz9SCIWVdnpk7dA8Y=","director-art.js":"sha256-pPYEGZgmz+Bs8cTruE1XOPaPi8vPwPK8uB3uEQbcelk=","director-audio.js":"sha256-mKrXX/rNVtvCkq6ZJGStCbIL7tPadcnyEO808dbWIQg=","director-service.js":"sha256-yBryHb28XiwWBqaWfmmqHc7iKYck29rwy7FVs2GcKZs=","director-ui-panels.js":"sha256-OywcX9Mg+3FtR9tOsVgEqbz6rwUBMKHvtj7/ghOGU2k=","director-ui.css":"sha256-W/hVuiGvJWnokx3g//dzoaOIg3V/9v2w7llyGRP9c/s=","director-ui.js":"sha256-PvazOkqqPwrCSR8Ef7a1PJTpEBiQlVaBNFD/1635wvw=","display.js":"sha256-ZzeeLlXXZaveyINELZZpx5CHoxKkK/0HLNtakBBXpDs=","economy.js":"sha256-fvNcKQHhVZyFSnueL3Pj9hW9rM31hKlP1rYUBhOz67o=","edge-walls.js":"sha256-KwrluronByPuN47HI0tWhiZZvvJvJC2FUgq1YXAL36c=","entrance-art.js":"sha256-Dryi4QVhec9dmHRekufQsakYYMxaYqqzdsxdk0t7v0U=","fish-forms.js":"sha256-7aDGQnip/C+3yZeevXi9rN1sV/6MSRiAUAceusphYHY=","fish-sheet-layout.js":"sha256-74iJLdcCj52yDhaHrZN/eBhVBxJE3XZ04vJdC1xLRiE=","fish-sheets.js":"sha256-VIxLoe3at/jTORfOGm1asB1dg64ECEvyGGbtsX08IJU=","fish-sprite.js":"sha256-k98FiQc3YeJE+FY03mBFB5fAIb8cGV1ptPWS9w6EKaY=","fish-swim.js":"sha256-bSsIaPpCS2Bfl3opFPkMclatuWJhIfJPFZCgFUD7AQU=","fixture-art.js":"sha256-Cz2rKmnSdJKHKLTVe0B4qUZueysxvNfaLDDDGGl5Zoo=","guide.css":"sha256-bFrFq/eN7YptyjpynySKOVDfwN2Kz4tQVH0gHwZJSbE=","guide.js":"sha256-7UEe4zCnHEVF5GH2YRairskjitAvmrN6t0KoN/kZycM=","harbor-fx.css":"sha256-nLtydHAr9ZzNQcTSdsw+kufA7mii/J3Mk4BlNZmrnXI=","harbor-fx.js":"sha256-OdYx3gywwLDMtFkvphipCMO+gkymh7Dcl0swzsdBQFw=","index.html":"sha256-+ev53fxc6j7pr8dU992aLcbxTViHUB0g+XsJbnvJzYo=","input-space.js":"sha256-U50k3ZAG8kGbfXgOo9cog2GAIFSeEK0qFydpNiv4Wnk=","joint-art.js":"sha256-2r8jsyuXZH7BAyilAFcR2hNBXaIq3yKl4kxjoDvHaks=","joint-livestock.js":"sha256-B+6QW8VBS474u1S/OJyfsjKPEMTjfbnGIloWQTFchhk=","joint-tanks.js":"sha256-usplQVBq7prdCRmgNgysoRN6wpmN97qXCDxow8c7XA4=","kitchen-art.js":"sha256-g1DYlfE9EmU1kTKf5SRUJr75es2TB1xpPVMTvZYQl4w=","kitchen-scene.js":"sha256-rdpLC4KEv1SSYmMNmQNyp+zPNin7U0xmvuRzLg/8cf0=","kitchen.js":"sha256-iakh0I2N9yvClLCflttsLz9IZS5Q+FC0+25F00seXd8=","life-art.js":"sha256-ahnv26cTUeN3L/+htvAk/1wqEqMsNmNLdjxc9OzusbU=","livestock.js":"sha256-St3WXJoaJGuRN6NGVY6DKnPc2KoibCLO+8jjiY6Zw5U=","manifest.webmanifest":"sha256-mhIfZskzmKLBHkmI3FnMh9AHVtcHCH7a1aeD0WfvnvU=","map-tools.css":"sha256-fyEQmFnKSbYmT0MN0ZvLAITXJw2gWWeZWe3kFX4igO8=","map-tools.js":"sha256-PdIZBDhF9OvtCjc/YZ8/W0C7EsI51OxdQk9pR2yXh58=","market-art.js":"sha256-PR7A7pHP/4byADmVrzJ1HNdohpMQKYZwijIJZG2ZfKw=","model.js":"sha256-UaFX6kntrmKvptejRdqxAw81NQIaMmAfC3RcxKi4Pyk=","modes.js":"sha256-kxTJ7myij8RnYZHvDSizhizabvybZzh5Oixz9s4BZ2w=","operations.js":"sha256-tf3izbyW4fQ5HvaWebBjoJ9fD4VgdV9KNdE50a8yyz4=","personnel-ui.css":"sha256-nMlue06kwfMRdk8xtrPQTM7DDaU7Z3UBeVPArtG2SOM=","personnel-ui.js":"sha256-MCbaq8RRPRuZoL5VyWwtyvuMZ6s7mKJvKQDIcgHrm6c=","pwa.js":"sha256-7YTrDfdoJuJM7fKQ2us/JLGoDW7A+Kj9gzEKHETpZRc=","ranking-view.js":"sha256-PzL98gw6SqraKWdbUAjCI+6AU3tMARmOj8g8P9QE5mk=","reception-guests.js":"sha256-b+2BFbk6Hxk5B76AZudbFNkiyA9K8Y6vK0v5IwSVpn8=","reception-scene.js":"sha256-NxymYwXQWVzlLrKgRMZJ94+Y9GFzil9+b9rz6PMQ+uQ=","scene.js":"sha256-0Mrx28GVpJV5RCM/EEsd0R3DZ5yGPgao2m8yXKAuUY0=","service-performance.js":"sha256-67ybDn2E97Fmvy+1m8ZEsW+fdh9Hnn/b0EKiyLhjnrM=","shu-art.js":"sha256-mVhnDUnts5beO6t9+fQoAsv2/uEmD2hUk3g2wVkjpZY=","shu-footprints.js":"sha256-t+OxRnHQxyPKdYDSa/RZcySjn8OE7wATRhdj22ZTGgM=","shu-sheets.js":"sha256-nFEoA+3+1x7BKJou0lfQEmV75uUAUDn7t5zGXtryPpU=","shu.js":"sha256-X3d+KAWQSSGzmbtQRX2s8tVxoogOL01glM76UOuekt0=","simulation.js":"sha256-7C5jgCPVkYyMV40kaYD8pQXrQhXUD68DBlTrsTX0IBs=","species-browser.css":"sha256-fg6atZP/dm5AYiu8+us3W7xEV4Fd7YrOXDja8QiEwEA=","species-browser.js":"sha256-p7ohCb4aza0oaz9Ryf0HntgsGf2zNIBR3Hch6WyERCM=","species-catalog.js":"sha256-HJtfWJq3TmnY/nw3fRUFxuZ4w8J00CswTJBsi7DiEg0=","species-collection.js":"sha256-akdDgyDwppy5Mu180L50dxmp/4dm6d7TE/JVIjXlL24=","staff-art.js":"sha256-4uNhfxaHsRtwF54C/8vrsCXnC2v8DCL5LdlKqD5tOJo=","staff-assignments.js":"sha256-oM/CiB8wSJWFdgWz3Ywbj5mYwj2L+wKIGfKukYm17mg=","staff-conditions.js":"sha256-9GBvCFg4IbPSxsZ52v94CRwJyQt3DqPjtpxUFg28IaQ=","staff-display.js":"sha256-MvY8XJAJZ8qApyjGr2Dhpg/zJhep3GEV9aGjvq0GN/Y=","staff-people.js":"sha256-QXGKhbtGgxaLEJhgZ5w6O0ZPHIV2oGSNLK6uljUtPXw=","staff-relations.js":"sha256-4ce1pqKdaD86P/GhcgyRSUizkmWhY/P88HHwbPwKEIs=","staff-service.js":"sha256-gSSchvm33a7MFfXWUpMIkvpiARTYu86yGMtB58TwRK8=","staff-stations.js":"sha256-UH8qFAYQYduXPHVH2DZPE8B8S3eCO8ZVI9UcpTJyxcM=","staff-status.css":"sha256-KIWAYwvn4ibTm3JNj0WujiFm+FOq2floST1HLujkFNw=","staff-work.js":"sha256-dRs1dL1bwefJtxXjm3VGyMAiyeEwXPbCqnrYpj2eFmk=","stamp-book.css":"sha256-KyqTxz3C5AjhFLHUhyaPIbTm1xys2DaYey3aUSw6jpc=","stamp-book.js":"sha256-3KoILJ0iDw9BOQpvQrJ6O9QKy9HXGXmK9g6UrNku16U=","status-dashboard.css":"sha256-hpuO3d7MyIuiTtH7GXIA46UjZ5rZzPl9lrR5EjGJnGU=","status-dashboard.js":"sha256-EBvHVxir4tdlMV06u2fNUghxTONzg6FakUVqzLitU48=","status-data.js":"sha256-A0N8RxmrTijJOViMK1qrSQC7PtWEh+t36lLrND0VL9o=","style.css":"sha256-fJttlPENBQcuNeLhgLUVPJ8UuMylOiSSVfXhPrKbFtM=","trend-chart.css":"sha256-6B4u+W8umjoghAj+Gtnbo2plvgdltDCH0a1D3giiUZw=","trend-chart.js":"sha256-ADsvSBiRJ8IohoFiJgqezbwj1ph2Q2eeJ93Zv/i8fUg=","venue-growth.js":"sha256-v5bu/MbP+8PndG4IAOaSlvEloVfqlX/unZRqh4/mvZU=","venue-honors.css":"sha256-lGXHGp5HCtvM7XK9u5hPLvWAOjO3gNjV/Nvum2SGX2c=","venue-honors.js":"sha256-/oDxRplPzOOXeGlbiuMj5CtcNZHz/g26/wr0xayiZb0=","venue-pixels.js":"sha256-eDKeD97e3+w8WqILBmaJhkoB3FlX3g1e8VvY3aXXKHc=","venue-ranking.js":"sha256-xeHy0GNwJzdWlNODtiIsqOOZTTITmHgyoBXbyE2qhqw=","version.js":"sha256-aPB9sPXSRBP/i+yigUsRgsDFbTL0vq/9RfYTY9mzz+8=","visitor-age.js":"sha256-e0bXFuMvBWoSrYWR2haXCHtNkz6G2ABex+qJzUOJcuU=","walk-exhibits.js":"sha256-Q7bHH5ghmLAcTjjEnnGa5/dS70Th4OIwADcP8PjEooQ=","walk-reef.js":"sha256-c2c2psWllrINWzI1vPgBEadrgLffsBVJmncz2NdS7sI=","walk-settings.js":"sha256-wUbHGUbJImt2RGksdpyeJsr/UuD/LZTavtgTgNrBjFw=","walk-shu-light.js":"sha256-6Alg1u4MT4KsUB8/Um4wAOpn5HarRt+S9bJaiGTbUcU=","walk-shu.js":"sha256-+JXjVlKZfq+g+bIjOk04R5/mgv8E1OwOqS+KjHD/2vo=","walk-tank-art.js":"sha256-WIhpTmg7uFF5ZP/yTRVorgOZKI7IIHif2Wpk2hmqy1k=","walk.js":"sha256-jowj1arkhKTxjWFoCDsbNYSPtLrQhU28ce1Y5xfagT8=","welcome.css":"sha256-6tHKilKskL5DoAusInXils+MUcpWZt9EGKgxOH75W3w="};
const graphics = [
  'small', 'medium', 'large', 'round', 'plant', 'bench', 'sign', 'lamp',
  'wall', 'door', 'bench-back', 'sign-back', 'wall-tile', 'large-deep'
];
const shell = [
  'index.html', 'style.css', 'app.js', 'model.js', 'simulation.js', 'scene.js',
  'life-art.js', 'walk.js', 'walk-settings.js', 'walk-exhibits.js', 'walk-tank-art.js', 'walk-reef.js', 'display.js', 'input-space.js', 'version.js', 'pwa.js',
  'economy.js', 'operations.js', 'commerce.js', 'commercial-ledger.js', 'fixture-art.js', 'entrance-art.js', 'livestock.js', 'modes.js', 'ambient.js',
  'venue-pixels.js', 'market-art.js', 'amenity-art.js',
  'staff-people.js', 'staff-conditions.js', 'staff-service.js', 'staff-relations.js', 'personnel-ui.js', 'personnel-ui.css',
  'arrival-balance.js', 'venue-growth.js', 'venue-ranking.js', 'ranking-view.js', 'venue-honors.js', 'venue-honors.css', 'trend-chart.js', 'trend-chart.css',
  'status-data.js', 'status-dashboard.js', 'status-dashboard.css', 'staff-status.css', 'detail-status.css',
  'staff-work.js', 'staff-stations.js', 'staff-assignments.js', 'staff-art.js', 'staff-display.js',
  'species-catalog.js', 'species-collection.js', 'species-browser.js', 'species-browser.css',
  'director-service.js', 'guide.js', 'guide.css', 'welcome.css', 'assets/shione-gallery.webp', 'build-catalog.css',
  'stamp-book.js', 'stamp-book.css', 'map-tools.js', 'map-tools.css', 'harbor-fx.js', 'harbor-fx.css', 'admission-pop.js',
  'director-ui.js', 'director-ui.css', 'kitchen.js', 'kitchen-art.js',
  'director-audio.js', 'service-performance.js', 'director-art.js', 'counter-scene.js', 'kitchen-scene.js', 'director-ui-panels.js',
  'visitor-age.js', 'reception-guests.js', 'reception-scene.js',
  'animal-records.js', 'animal-care.js', 'care-balance.js', 'care-supplies.js', 'care-alerts.js', 'care-ui.js',
  'advisor.js', 'shu.js', 'shu-art.js', 'building-art.js', 'edge-walls.js', 'build-batch.js', 'joint-tanks.js', 'joint-art.js', 'joint-livestock.js',
  'walk-shu.js', 'walk-shu-light.js', 'shu-footprints.js', 'shu-sheets.js', ...shuSheetPaths,
  'fish-sprite.js', 'fish-swim.js', 'fish-forms.js', 'fish-sheet-layout.js', 'fish-sheets.js', ...fishSheetPaths,
  'manifest.webmanifest', 'assets/ui-pixels.png', 'assets/icon-192.png', 'assets/icon-512.png',
  'assets/closure-anemonefish.png', 'assets/closure-tang.png', 'assets/closure-angelfish.png', 'assets/walk-reef.png',
  ...graphics.map(name => 'assets/' + name + '.webp')
];
const releaseRequests = new Map(shell.map(path => {
  const url = new URL(path, scope);
  const key = url.href;
  url.searchParams.set('build', BUILD_ID);
  return [key, new Request(url, { cache: 'reload', integrity: releaseIntegrity[path] || '' })];
}));

self.addEventListener('install', event => {
  // Commit the complete offline game as one batch. On failure the old worker keeps serving.
  event.waitUntil((async () => {
    const requestedBuild = new URL(self.location.href).searchParams.get('build');
    if (requestedBuild !== null && requestedBuild !== BUILD_ID) throw new Error('Release mismatch');
    const cache = await caches.open(releaseCache);
    await cache.addAll([...releaseRequests.values()]);
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(cachePrefix) && name !== releaseCache)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

function clientPage(client) {
  if (client?.type !== 'window') return '';
  const url = new URL(client.url);
  url.search = '';
  url.hash = '';
  return url.href;
}

self.addEventListener('message', event => {
  const request = event.data;
  const port = event.ports[0];
  if (request?.type !== 'aquarium-update' || !port) return;

  const reply = status => port.postMessage({ version: APP_VERSION, build: BUILD_ID, status });
  event.waitUntil((async () => {
    if ((request.version != null && request.version !== APP_VERSION) ||
        (request.build != null && request.build !== BUILD_ID)) return reply('different');
    if (request.activate !== true) return reply('current');
    if (clientPage(event.source) !== updateURL ||
        request.version !== APP_VERSION || request.build !== BUILD_ID) return reply('denied');
    if (!self.registration.waiting) return reply('current');

    // A waiting worker has no controlled windows yet. Include the older worker's
    // clients and first-load windows, but only count this game's entry points.
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const playing = windows.some(client => {
      const page = clientPage(client);
      return page === scope.href || page === indexURL;
    });
    if (playing) return reply('busy');
    await self.skipWaiting();
    reply('activating');
  })().catch(() => reply('denied')));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  url.search = '';
  url.hash = '';
  const key = url.href === scope.href ? indexURL : url.href;
  const request = releaseRequests.get(key);
  if (!request) return;
  event.respondWith((async () => {
    const cache = await caches.open(releaseCache);
    return (await cache.match(request.url)) || fetch(request);
  })());
});
