const APP_VERSION = '0.4.31';
const BUILD_ID = 'f9f768eb8869';
const shuSheetPaths = ["assets/shu-map.png","assets/shu-walk-00.png","assets/shu-walk-01.png","assets/shu-walk-02.png","assets/shu-walk-03.png","assets/shu-walk-04.png","assets/shu-walk-05.png","assets/shu-walk-06.png","assets/shu-walk-07.png","assets/shu-walk-08.png","assets/shu-walk-09.png","assets/shu-walk-10.png","assets/shu-walk-11.png","assets/shu-walk-12.png","assets/shu-walk-13.png","assets/shu-walk-14.png","assets/shu-walk-15.png","assets/shu-close-00.png","assets/shu-close-01.png","assets/shu-close-02.png","assets/shu-close-03.png","assets/shu-close-04.png","assets/shu-close-05.png","assets/shu-close-06.png","assets/shu-close-07.png","assets/shu-close-08.png","assets/shu-close-09.png","assets/shu-close-10.png","assets/shu-close-11.png","assets/shu-close-12.png","assets/shu-close-13.png","assets/shu-close-14.png","assets/shu-close-15.png"];
const fishSheetPaths = ["assets/swim-overview.png","assets/swim-tang.png","assets/swim-tang-depth.png","assets/swim-clown.png","assets/swim-clown-depth.png","assets/swim-ray.png","assets/swim-ray-depth.png","assets/swim-shark.png","assets/swim-shark-depth.png","assets/swim-jelly.png","assets/swim-jelly-depth.png","assets/swim-carp.png","assets/swim-carp-depth.png","assets/swim-tetra.png","assets/swim-tetra-depth.png","assets/swim-arowana.png","assets/swim-arowana-depth.png","assets/swim-discus.png","assets/swim-discus-depth.png","assets/swim-guppy.png","assets/swim-guppy-depth.png","assets/swim-bichir.png","assets/swim-bichir-depth.png","assets/swim-bannerfish.png","assets/swim-bannerfish-depth.png","assets/swim-cardinalfish.png","assets/swim-cardinalfish-depth.png"];

const scope = new URL(self.registration.scope);
const cachePrefix = 'shuu-aquarium-game:pages:' + scope.pathname + ':';
const releaseCache = cachePrefix + APP_VERSION + ':' + BUILD_ID;
const indexURL = new URL('index.html', scope).href;
const updateURL = new URL('update.html', scope).href;
// The Pages build supplies SRI strings for the exact files in this release.
const releaseIntegrity = {"admission-pop.js":"sha256-vV+L/NkjUBTFdvlxeIwmqm58RB/NO70XbZPWNJe1Iew=","advisor.js":"sha256-VaOB2mMTgcDIhjJPOfaQM8dE6Zffy+tHcAG5+BqTsJ4=","ambient.js":"sha256-E2Z9RKL6TEqxohG5H3+cgsQZfQ/B4eVUD/Qt/Z2ZN7s=","amenity-art.js":"sha256-zXXnGrQ1OCnvp4/awlm+ztxj+BJ6GUY4DBASAsPqEDE=","animal-care.js":"sha256-50gETam3p3FufhMkzkdUEqJRy3s0cX00JsUWaRpXN7U=","animal-records.js":"sha256-LHWrwbKVNltvl8AsexSdN6eXaVzu2Ies6/Hm2uI71pU=","app.js":"sha256-gbyplVIbaWmd2zmc0nzhplKdhE6FHHy2bXF8UFxlZsI=","arrival-balance.js":"sha256-kpIoOiAqtZ95dTyYKAQWrzZ97YGLWvEgnKP/b1kSibM=","assets/bench-back.webp":"sha256-+tlpQVKbKhTou5U6K/+5B6mgRlrFAfCqgyPcqtL74KM=","assets/bench.webp":"sha256-FUO7uFUzG0D5HtBqc/o9cJd2zTRfP3T0JgCQEB7XQHc=","assets/closure-anemonefish.png":"sha256-8rSnjv9+01GI0Cu2WEEbMJiLCWtf+v3nrfdad67rqcg=","assets/closure-angelfish.png":"sha256-rXhscf/99Gyvo6IIHfwW9dXlPYxfhAr5Psesrl6Lzqo=","assets/closure-tang.png":"sha256-qNH0dJ76grSm3rKf3OIYCWJlZ/Exmxr1V4bZjni9RVU=","assets/door.webp":"sha256-ABGwa0w07SZ0Finq+LN87JTWheI25g7fo+575aPYIIE=","assets/icon-192.png":"sha256-8ybC4VRh6kSOa7clDyNEOwQRkO+IcxeL50AFHLKjEZ8=","assets/icon-512.png":"sha256-x/TEscfpf/1sO2kFKAxO//wl8XoryDmoWcg0UjwH1eM=","assets/kitchen-griddle.webp":"sha256-Gm7PmNumlqrUYuLwK3uf9NQNRpffWChRazIQ/Wm8NKA=","assets/kitchen-pantry.webp":"sha256-7Ndu3usqYLETP1arhL2D6Y3Z8qW6b52nFTADI4JKHLs=","assets/kitchen-plated.webp":"sha256-AKrt9V/GwfjOj73aFHby42aYVIGq9Gr/DFlo4oZjiYM=","assets/kitchen-prep.webp":"sha256-qsuBJELcfDuVZHvhDOe8loN1HQEM32cawILX3sHJ2nE=","assets/lamp.webp":"sha256-ZYK523s6/yc1Baob189K2P5fl9RKL2zBwhRq+drDtmc=","assets/large-deep.webp":"sha256-vlzc58pyHapLaNsPpgHcXZL750LPiww4GoONuZewB+8=","assets/large.webp":"sha256-NV2aFDkh27zzLqQxWsLKHlyH5CLYLV20FxyZV00VnHQ=","assets/medium.webp":"sha256-1LaTFzkErNU5DUvHcwNODY+TxSFCXg9HlaqF2AxSjEo=","assets/plant.webp":"sha256-ELKNPmg24W2P3YHT/P/CLG0HhwyyW+mp/30SxPiRIkk=","assets/round.webp":"sha256-QJXK0cIl46aHpEnX1aJ3HMtGav0U6GrCZ5JHwUzECQo=","assets/shione-gallery.webp":"sha256-EbsFgNL6CLwUyc7fVinrnrM9V0GKUlNirJg7oZf7vuk=","assets/shu-close-00.png":"sha256-P/9UYzmG6JjVCNFawogWF/4RwNHoOvkRHE9kiFamfLo=","assets/shu-close-01.png":"sha256-m27te1M5Krgk99YHbLXmjB1tMGFOLuuOpNbzE4ZQLl4=","assets/shu-close-02.png":"sha256-TfmGIzDTfs5qe9NvreD2WlEiIwwZ7kuGtR1exetD124=","assets/shu-close-03.png":"sha256-KmPFZq3oVsp+T4hifsqG/US5sq8LTNcRwpFgVty0INY=","assets/shu-close-04.png":"sha256-POMwfAX/fdT4zg3rUtAkFQfVbKLOj8biLrjXOgnNY6A=","assets/shu-close-05.png":"sha256-y4hYP1szNFAhesMFgvd2mxcjzy1J7AFMW4/1fMCHDF8=","assets/shu-close-06.png":"sha256-TGzddZnOoQDoCBhovhbyH6cFMjTVPLuoFPqoWYzKKPQ=","assets/shu-close-07.png":"sha256-/MA+dOp1fxwycs5SF4OC0nKGJNYGIwrVWivn6GwyWCc=","assets/shu-close-08.png":"sha256-5Hj+Kfs4gJE8w6Odzkhz76RQLS3K/MCu8cIh0aVhnE4=","assets/shu-close-09.png":"sha256-x47ORoDIRhSifUVWHscIpyZ2pkWzVXeJocg6P64pISc=","assets/shu-close-10.png":"sha256-4KGp0ujGy3t0cFCLhyymxKOGayslVtVOCV5QAondEjQ=","assets/shu-close-11.png":"sha256-cs+0O9MoX6iIzdYGrxQ24QmMxuybO8nqaKxIdq7vjPA=","assets/shu-close-12.png":"sha256-bDahyvx1ak6eVGL6wI/tWhgwIWQ0I4QNdeO73RCfsnc=","assets/shu-close-13.png":"sha256-6g3LuTETZxOLxHtbWCDakQvzgyUVUAnrmtRrLWqT/+k=","assets/shu-close-14.png":"sha256-KyTu4zK2k84b6TYvK44GNkIAkNBgi4roPsDHkB0087A=","assets/shu-close-15.png":"sha256-enZEbZRw7BTl6t+wnVAZAOdPtWev3KJM/BFGx/WKgHE=","assets/shu-map.png":"sha256-E7aMt1VLkHDQDOnk+TIJr8AqC7X56yWdf7YiSMNHVvc=","assets/shu-walk-00.png":"sha256-v2vDnvWfHbKWzLSi2k+ybTAygwcu8ucFnMQRA6MVQyY=","assets/shu-walk-01.png":"sha256-6+pklOxfr1NQNDyxKxgjoFzTYRm8ouhU9RDSiJDtWk4=","assets/shu-walk-02.png":"sha256-xwZkWVUaE+EXo2MgAL4delJwOGk0O1k4mn2frNnJCL8=","assets/shu-walk-03.png":"sha256-AvPMSehfZceZpP9aVa4U8gr+4wQx/LFrECZRyjPPzb8=","assets/shu-walk-04.png":"sha256-yAToPcV73M81svJKKZswijkMCRT8sY6eOfeqRahEZp8=","assets/shu-walk-05.png":"sha256-jVnXMPcnqSFUlqIi0RtYHHL4dGqjU1eFcG5qNiAQOi0=","assets/shu-walk-06.png":"sha256-Vq91rS1Sc+JVOe51SNHbIfS1FLiOQcgl72l5s1JEH+w=","assets/shu-walk-07.png":"sha256-WEQiCxHkz0lu2smiQhEjz/soQxeKGuirVHWkaMTHIpk=","assets/shu-walk-08.png":"sha256-3ktUavl1SDvCpciXyuYI9vxyLHsMQ37GQ5/4xLKrq8I=","assets/shu-walk-09.png":"sha256-AFYmj1Fxoid7GlZQjnpyNy6skh9nJhLOrtJlKWXXLt0=","assets/shu-walk-10.png":"sha256-3tijPfzzwwVXP8jwcuZDyiWrQNUZ8C1eIvqEuQkjbhM=","assets/shu-walk-11.png":"sha256-vUw+RdN54BUNTM9TGf2FrpXufBIY+X2pjezV/fewRs8=","assets/shu-walk-12.png":"sha256-IPH2+EXY2sYhgttMUAk66oh72dqyOa5nb0VwcDAfxMA=","assets/shu-walk-13.png":"sha256-989byiwTHr1WURow5LhZx5nxpSy5en1YZxyG5Eb6g1s=","assets/shu-walk-14.png":"sha256-TQFp4sIYejaQvUw17RLkqRebjx2fGyCzWth9d70yYtk=","assets/shu-walk-15.png":"sha256-OcHLpLmSa8+KJOps5mhCOLFm2ntP+59R0dX+5Adt/Sc=","assets/sign-back.webp":"sha256-MWKZTMjWlQMvNLpWPQ35v/cgLgU6UdsylQ01P/yZP+Q=","assets/sign.webp":"sha256-k1cSXjTwOd5/lUQ+0XwGAXzRDIXHktOtrzymbKDefUA=","assets/small.webp":"sha256-wLCeEKuMv70cAzxLVNE2yO1CgS67zAdnKRBbGAbWq34=","assets/swim-arowana-depth.png":"sha256-riqu/62Ch22glSeIGiCPxh5sD3n1IZ2AzIcB37T2pVs=","assets/swim-arowana.png":"sha256-Me4vaCjx88PJy/pkwj3s8PEz53lXzrB4txdtGKrob5E=","assets/swim-bannerfish-depth.png":"sha256-zd3Z/Hx7ZR4kOSVptB8/yOUqpE1lApCy/zTzrOx2iH8=","assets/swim-bannerfish.png":"sha256-qz+0e7ehFMNW1QW2l+i7Tz40vYzkwieEWxuylgVb2Q0=","assets/swim-bichir-depth.png":"sha256-sz6bzcuFE68LcXRFZrMYqoYjE0ilNR3hzycK1x7RA5o=","assets/swim-bichir.png":"sha256-Dwl79tLgt5it917dj/h+fCGcfS+uvW84NFco1T855FE=","assets/swim-cardinalfish-depth.png":"sha256-D9Mes/oyHbzHeB0attzTYKin9z1bGEU5xEvr9RNi0Gw=","assets/swim-cardinalfish.png":"sha256-p28bceK7f9eTiKnx6+T00K6WNITOWXUB2bZVejdZ1Pg=","assets/swim-carp-depth.png":"sha256-S5OaLFPppdeJu2bKH6R4NV+9Mvw6Xeruz+SUQcRc8dY=","assets/swim-carp.png":"sha256-K8OENS+oPRTPbNUqcNtxm5bMS0v283pA5VgrgudxaRg=","assets/swim-clown-depth.png":"sha256-OvU9n/Ei2tZqFHJkW0orFx64GZl0Nxa0IbB2yY6XLX8=","assets/swim-clown.png":"sha256-9I9sKeli2h+DbjBcmpNcjCl4HvH5Yqf4zwcJwnECR+U=","assets/swim-discus-depth.png":"sha256-xTz0TdkwWdgDj1iEFvueyYmY/K3AtM6mlxDtdi9sr/0=","assets/swim-discus.png":"sha256-Hg80N/OLPVInpZdtYgaHrIbw+3MYeQN4zA2+W6ArdBQ=","assets/swim-guppy-depth.png":"sha256-Bj4Hj1coinLT2JapS+EkKSzmGni+u5OXxFTRfzT47FE=","assets/swim-guppy.png":"sha256-oOH1cxbikQ1prz5fUDFW3lJb0FzcwhQYokM+O9pqpKw=","assets/swim-jelly-depth.png":"sha256-QUsvTrRTrtKwRP9r/cbuG3S3d1vPNmCpcv4o2l8DnKk=","assets/swim-jelly.png":"sha256-ptRXhDu7IbJMtn/sfnu8+gSc/UF8/wxTditTdn+LM08=","assets/swim-overview.png":"sha256-Ek6+shl68EjoVNwfvRQk+VeZrOz04jUt3vkFvAi8/qg=","assets/swim-ray-depth.png":"sha256-I0smXYFOy0/j7H5bYP8QVfkOIrlLSZZHYMT45w72ZO4=","assets/swim-ray.png":"sha256-q8vI+LGb9VSNfKbhDsJmPmQuJ+grdnAqch2WIZTbtE8=","assets/swim-shark-depth.png":"sha256-uFfFtRQPhLTL787gIcIbNkYi7Rc8hMeMVGIp71CowkM=","assets/swim-shark.png":"sha256-s/lWYRHPHlnaKBewd4+CYaCT6yuu3rDe57T78bOP1+I=","assets/swim-tang-depth.png":"sha256-qNWyVRw8MMQWHkFldlEh+dyxUaiv1pFiZN0HkNDcgC4=","assets/swim-tang.png":"sha256-FU9+ZPXjZS2utaUtL7fXgdEG2CvBdIZu++31//3+iYw=","assets/swim-tetra-depth.png":"sha256-nNJ0dy39YxHMCvq0iKESBnaMscH1Zt+YOQ+++xtQSRk=","assets/swim-tetra.png":"sha256-qVBhmYGt0CWyLXkbYBWw8WHiMwaIiNoj3NfZTxj0ZjE=","assets/ui-pixels.png":"sha256-Ti6SpYRghMVJpdLHTskRy91fu3k8fZNhX7Nk7hWy/xc=","assets/walk-reef.png":"sha256-Ahve//alHayjTAJ6k+bKaTcJbRnwfgXgNW/E7qlAJLw=","assets/wall-tile.webp":"sha256-7foOKbfjMPPag0aE/d6UJ2wp6xHqM4RRooSz8uPeXN8=","assets/wall.webp":"sha256-wqhCEHlblTogdSs1JUE/f0VP5X3J6lPuMYx78cFOPZQ=","build-batch.js":"sha256-HBtLcPJFV3jI0a5wWIewiOnxuZ+i9/j1Xr8ukM9E8cw=","build-catalog.css":"sha256-KFQTB9dv3IPEHfDdstcfPePJVfASjSa/hmKEHjzXPxY=","building-art.js":"sha256-t3dwWX1yHn8BqN2ZYTEV326lsDyvmRK5/TVQW9Ssz3Q=","care-alerts.js":"sha256-TJWuLm2/u9fpcDYRYF23A/7TQp1ZMy0JOci7jRvyHHo=","care-balance.js":"sha256-xNrj6baISGkrgFW69ee5g0TXlzeY82wiwK5n5p+KT9w=","care-supplies.js":"sha256-Sb3dkkrLraz1NKOuQT64Imb5iTiCi8jiyZa/Pr3f1Ng=","care-ui.js":"sha256-3ShSyoQLC3pMDoVCo72VeU0y+grGJG68l3ymONXq4DI=","commerce.js":"sha256-kHk/uPJPFEdEbxVpd8rf4tr5uW4e8I7NbwKblwBRwOg=","commercial-ledger.js":"sha256-YIdr+BMzqTohl2VsKHWMQgJNwr3ZDp7xnTOJrO31weM=","counter-scene.js":"sha256-4u7Pc6eU8UfoKMYchyuy+FSUgCJk59QZKH40KvfIRqc=","detail-status.css":"sha256-66ri+NWQdMAqr+u9+NRsTtj5PSyz9SCIWVdnpk7dA8Y=","director-art.js":"sha256-pPYEGZgmz+Bs8cTruE1XOPaPi8vPwPK8uB3uEQbcelk=","director-audio.js":"sha256-Xds8efx9r+1KYk6hvkzw/AnZnDG3hNx3XvmLIjxOqf4=","director-service.js":"sha256-paxcT3EMduuB8WfbLV6DeyITUHwVGe82uynBgepLwZs=","director-ui-panels.js":"sha256-2TIMq3XPLhtYn7v45uG7lAgYffMalIzxZN6TpdFGxu8=","director-ui.css":"sha256-28P6If3mDxWhC7y6Jr4Th+9s0aNkmePsdmblnxft37c=","director-ui.js":"sha256-EkZE6R5O83la/GKKBOX4tqx807Zib2o4/Ocn9uEOZLM=","display.js":"sha256-ZzeeLlXXZaveyINELZZpx5CHoxKkK/0HLNtakBBXpDs=","economy.js":"sha256-fvNcKQHhVZyFSnueL3Pj9hW9rM31hKlP1rYUBhOz67o=","edge-walls.js":"sha256-KwrluronByPuN47HI0tWhiZZvvJvJC2FUgq1YXAL36c=","entrance-art.js":"sha256-Dryi4QVhec9dmHRekufQsakYYMxaYqqzdsxdk0t7v0U=","finishes.js":"sha256-yN+UosIjBOsFrSseG/d8ImQO8JVJyTdHD3Sx8VZ00bA=","fish-forms.js":"sha256-7aDGQnip/C+3yZeevXi9rN1sV/6MSRiAUAceusphYHY=","fish-sheet-layout.js":"sha256-VrKIJQlWh1478DqovBK2g0RDU27mhO+Ez8lWChF5ry0=","fish-sheets.js":"sha256-VIxLoe3at/jTORfOGm1asB1dg64ECEvyGGbtsX08IJU=","fish-sprite.js":"sha256-CNYAeEU0eU4O9r6UJoBUXmj8QdsZh2aIliW/fqq8JSA=","fish-swim.js":"sha256-v6A+P64f/XBT1We0C6Ikz8s/N8VBx7snd0jsoMV9WnY=","fixture-art.js":"sha256-Cz2rKmnSdJKHKLTVe0B4qUZueysxvNfaLDDDGGl5Zoo=","garden.js":"sha256-Dxzos1ewaFI16YLV4eJfhNLpc+s+TO5neqVXg0Ut/o0=","guide.css":"sha256-bFrFq/eN7YptyjpynySKOVDfwN2Kz4tQVH0gHwZJSbE=","guide.js":"sha256-7UEe4zCnHEVF5GH2YRairskjitAvmrN6t0KoN/kZycM=","harbor-fx.css":"sha256-nLtydHAr9ZzNQcTSdsw+kufA7mii/J3Mk4BlNZmrnXI=","harbor-fx.js":"sha256-OdYx3gywwLDMtFkvphipCMO+gkymh7Dcl0swzsdBQFw=","index.html":"sha256-1XfTEa22Oiie7vSkMMYMWc5l01Y1XMxpkA878puZ/bY=","inlay.js":"sha256-NJRNYXSm+XxljjDfaNmofPexuQeV5QS9IqIxP/LZ/F0=","input-space.js":"sha256-U50k3ZAG8kGbfXgOo9cog2GAIFSeEK0qFydpNiv4Wnk=","joint-art.js":"sha256-2r8jsyuXZH7BAyilAFcR2hNBXaIq3yKl4kxjoDvHaks=","joint-livestock.js":"sha256-B+6QW8VBS474u1S/OJyfsjKPEMTjfbnGIloWQTFchhk=","joint-tanks.js":"sha256-usplQVBq7prdCRmgNgysoRN6wpmN97qXCDxow8c7XA4=","kitchen-art.js":"sha256-g1DYlfE9EmU1kTKf5SRUJr75es2TB1xpPVMTvZYQl4w=","kitchen-food.js":"sha256-MzV9HLhyqMOuJ85m6NRDaERkki7NJd/ERU2/MixhfrA=","kitchen-plates.js":"sha256-gKhbCyFcIURIOwpt7ulJN8zx1DZXq1sHaJwLiQCVECQ=","kitchen-scene.js":"sha256-kbRhgh3OuxA9wUld+HtuohJp7yhqPUfYI2ApU4zgWaw=","kitchen.js":"sha256-LEXUFgHc+9KFzpB7LJnYoAjZN+SBfHlnlqgTl7y/1FM=","life-art.js":"sha256-ahnv26cTUeN3L/+htvAk/1wqEqMsNmNLdjxc9OzusbU=","livestock.js":"sha256-St3WXJoaJGuRN6NGVY6DKnPc2KoibCLO+8jjiY6Zw5U=","manifest.webmanifest":"sha256-mhIfZskzmKLBHkmI3FnMh9AHVtcHCH7a1aeD0WfvnvU=","map-tools.css":"sha256-fyEQmFnKSbYmT0MN0ZvLAITXJw2gWWeZWe3kFX4igO8=","map-tools.js":"sha256-PdIZBDhF9OvtCjc/YZ8/W0C7EsI51OxdQk9pR2yXh58=","market-art.js":"sha256-PR7A7pHP/4byADmVrzJ1HNdohpMQKYZwijIJZG2ZfKw=","model.js":"sha256-4UGfiGlF6E2Ih6Iadg5s4dqUPbWUh2KbVZHqKWAqIxI=","modes.js":"sha256-kxTJ7myij8RnYZHvDSizhizabvybZzh5Oixz9s4BZ2w=","operations.js":"sha256-tf3izbyW4fQ5HvaWebBjoJ9fD4VgdV9KNdE50a8yyz4=","personnel-ui.css":"sha256-nMlue06kwfMRdk8xtrPQTM7DDaU7Z3UBeVPArtG2SOM=","personnel-ui.js":"sha256-MCbaq8RRPRuZoL5VyWwtyvuMZ6s7mKJvKQDIcgHrm6c=","porthole.js":"sha256-HCP7CyQJL6eIDqmbS8fCiNh51OQOuTrtcy5wH+YjpTM=","pwa.js":"sha256-7YTrDfdoJuJM7fKQ2us/JLGoDW7A+Kj9gzEKHETpZRc=","ranking-view.js":"sha256-PzL98gw6SqraKWdbUAjCI+6AU3tMARmOj8g8P9QE5mk=","reception-guests.js":"sha256-b+2BFbk6Hxk5B76AZudbFNkiyA9K8Y6vK0v5IwSVpn8=","reception-scene.js":"sha256-NxymYwXQWVzlLrKgRMZJ94+Y9GFzil9+b9rz6PMQ+uQ=","scene.js":"sha256-zrHPvhpFuqWa1I01WhCXI0EVwQBN02HS3x3xb2fyVU0=","service-performance.js":"sha256-67ybDn2E97Fmvy+1m8ZEsW+fdh9Hnn/b0EKiyLhjnrM=","shu-art.js":"sha256-PmF+PbwcC7ek5NsU4itJvG/miucMJY3qcDgG/LVPNrE=","shu-footprints.js":"sha256-qqJUrM0Qu4olgN2A+cZdtEU8Xs1yFjMsosIwO4PS9Lw=","shu-sheets.js":"sha256-RtvkLn/fFfqsh5n4uVtG3mRoEpYxwp1YnNrWhL67lu4=","shu.js":"sha256-8xq9JdrMGzIDCPhhLo2nJUk3HBzB2STGMSFEJIIuaUM=","simulation.js":"sha256-2hWH24i5QO+xAmgn2rBMDzmmSxTyfktHBPLXO2ewqxM=","species-browser.css":"sha256-fg6atZP/dm5AYiu8+us3W7xEV4Fd7YrOXDja8QiEwEA=","species-browser.js":"sha256-p7ohCb4aza0oaz9Ryf0HntgsGf2zNIBR3Hch6WyERCM=","species-catalog.js":"sha256-HJtfWJq3TmnY/nw3fRUFxuZ4w8J00CswTJBsi7DiEg0=","species-collection.js":"sha256-akdDgyDwppy5Mu180L50dxmp/4dm6d7TE/JVIjXlL24=","staff-art.js":"sha256-4uNhfxaHsRtwF54C/8vrsCXnC2v8DCL5LdlKqD5tOJo=","staff-assignments.js":"sha256-oM/CiB8wSJWFdgWz3Ywbj5mYwj2L+wKIGfKukYm17mg=","staff-conditions.js":"sha256-9GBvCFg4IbPSxsZ52v94CRwJyQt3DqPjtpxUFg28IaQ=","staff-display.js":"sha256-MvY8XJAJZ8qApyjGr2Dhpg/zJhep3GEV9aGjvq0GN/Y=","staff-people.js":"sha256-QXGKhbtGgxaLEJhgZ5w6O0ZPHIV2oGSNLK6uljUtPXw=","staff-relations.js":"sha256-4ce1pqKdaD86P/GhcgyRSUizkmWhY/P88HHwbPwKEIs=","staff-service.js":"sha256-gSSchvm33a7MFfXWUpMIkvpiARTYu86yGMtB58TwRK8=","staff-stations.js":"sha256-UH8qFAYQYduXPHVH2DZPE8B8S3eCO8ZVI9UcpTJyxcM=","staff-status.css":"sha256-KIWAYwvn4ibTm3JNj0WujiFm+FOq2floST1HLujkFNw=","staff-work.js":"sha256-dRs1dL1bwefJtxXjm3VGyMAiyeEwXPbCqnrYpj2eFmk=","stamp-book.css":"sha256-KyqTxz3C5AjhFLHUhyaPIbTm1xys2DaYey3aUSw6jpc=","stamp-book.js":"sha256-3KoILJ0iDw9BOQpvQrJ6O9QKy9HXGXmK9g6UrNku16U=","status-dashboard.css":"sha256-hpuO3d7MyIuiTtH7GXIA46UjZ5rZzPl9lrR5EjGJnGU=","status-dashboard.js":"sha256-EBvHVxir4tdlMV06u2fNUghxTONzg6FakUVqzLitU48=","status-data.js":"sha256-A0N8RxmrTijJOViMK1qrSQC7PtWEh+t36lLrND0VL9o=","studio.css":"sha256-QN92koRLI/5itJkZKcpDwJLDa5KquUVHH1dQvNxNOWw=","studio.js":"sha256-Jj+f4uO7ozR8am3QRLJtBQeq8pfNEC7W7HMt77ByQO0=","style.css":"sha256-fJttlPENBQcuNeLhgLUVPJ8UuMylOiSSVfXhPrKbFtM=","trend-chart.css":"sha256-6B4u+W8umjoghAj+Gtnbo2plvgdltDCH0a1D3giiUZw=","trend-chart.js":"sha256-ADsvSBiRJ8IohoFiJgqezbwj1ph2Q2eeJ93Zv/i8fUg=","venue-growth.js":"sha256-v5bu/MbP+8PndG4IAOaSlvEloVfqlX/unZRqh4/mvZU=","venue-honors.css":"sha256-lGXHGp5HCtvM7XK9u5hPLvWAOjO3gNjV/Nvum2SGX2c=","venue-honors.js":"sha256-/oDxRplPzOOXeGlbiuMj5CtcNZHz/g26/wr0xayiZb0=","venue-pixels.js":"sha256-eDKeD97e3+w8WqILBmaJhkoB3FlX3g1e8VvY3aXXKHc=","venue-ranking.js":"sha256-xeHy0GNwJzdWlNODtiIsqOOZTTITmHgyoBXbyE2qhqw=","version.js":"sha256-fCB/QnmeGg8S8MON2peYald2WYsytdeQwvTqCP9Weaw=","visitor-age.js":"sha256-e0bXFuMvBWoSrYWR2haXCHtNkz6G2ABex+qJzUOJcuU=","walk-exhibits.js":"sha256-zLKG/+nyv0sF69CBbW6k29hI+WTGcNv5ZtMf26czwoI=","walk-reef.js":"sha256-c2c2psWllrINWzI1vPgBEadrgLffsBVJmncz2NdS7sI=","walk-settings.js":"sha256-wUbHGUbJImt2RGksdpyeJsr/UuD/LZTavtgTgNrBjFw=","walk-shu-light.js":"sha256-6Alg1u4MT4KsUB8/Um4wAOpn5HarRt+S9bJaiGTbUcU=","walk-shu.js":"sha256-nXvK0es1MDrwD4f62w4mdstsUPr3/ME6j64QHT8271I=","walk-tank-art.js":"sha256-WIhpTmg7uFF5ZP/yTRVorgOZKI7IIHif2Wpk2hmqy1k=","walk.js":"sha256-mUnmZkLU7+ymjAs40j3GjVDaDI3RLQ3ujLGzgHSKxQM=","welcome.css":"sha256-6tHKilKskL5DoAusInXils+MUcpWZt9EGKgxOH75W3w="};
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
  'director-ui.js', 'director-ui.css', 'kitchen.js', 'kitchen-art.js', 'kitchen-plates.js', 'kitchen-food.js',
  'assets/kitchen-pantry.webp', 'assets/kitchen-griddle.webp', 'assets/kitchen-plated.webp', 'assets/kitchen-prep.webp',
  'director-audio.js', 'service-performance.js', 'director-art.js', 'counter-scene.js', 'kitchen-scene.js', 'director-ui-panels.js',
  'visitor-age.js', 'reception-guests.js', 'reception-scene.js',
  'animal-records.js', 'animal-care.js', 'care-balance.js', 'care-supplies.js', 'care-alerts.js', 'care-ui.js',
  'advisor.js', 'shu.js', 'shu-art.js', 'building-art.js', 'inlay.js', 'garden.js', 'porthole.js', 'finishes.js', 'studio.js', 'studio.css', 'edge-walls.js', 'build-batch.js', 'joint-tanks.js', 'joint-art.js', 'joint-livestock.js',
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
