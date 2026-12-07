const carPhotos = [
  [
    "0.jpg"
  ],
  [
    "1.jpg"
  ],
  [
    "2.jpg"
  ],
  [],
  [
    "4.jpg"
  ],
  [
    "5.jpg"
  ],
  [
    "6.jpg"
  ],
  [
    "7.jpg"
  ],
  [
    "8.jpg"
  ],
  [
    "9.jpg"
  ],
  [
    "10.jpg"
  ],
  [
    "11.jpg"
  ],
  [
    "12.jpg"
  ],
  [
    "13.jpg"
  ],
  [
    "14.jpg"
  ],
  [],
  [
    "16.jpg"
  ],
  [
    "17.jpg"
  ],
  [
    "18.jpg"
  ],
  [
    "19.jpg"
  ],
  [
    "20-0.jpg",
    "20-1.jpg"
  ],
  [
    "21-0.jpg",
    "21-1.jpg"
  ],
  [
    "22-0.jpg",
    "22-1.jpg"
  ],
  [
    "23-0.jpg",
    "23-1.jpg",
    "23-2.jpg"
  ],
  [
    "24-0.jpg",
    "24-1.jpg"
  ],
  [
    "25-0.jpg",
    "25-1.jpg",
    "25-2.jpg"
  ],
  [
    "26-0.jpg",
    "26-1.jpg",
    "26-2.jpg"
  ],
  [
    "27-1.jpg"
  ],
  [
    "28-0.jpg",
    "28-1.jpg"
  ],
  [
    "29-0.jpg",
    "29-1.jpg",
    "29-2.jpg"
  ],
  [
    "30-0.jpg",
    "30-1.jpg",
    "30-2.jpg"
  ],
  [
    "31-0.jpg",
    "31-1.jpg",
    "31-2.jpg"
  ],
  [
    "32-0.jpg",
    "32-1.jpg",
    "32-2.jpg"
  ],
  [
    "33-0.jpg",
    "33-1.jpg"
  ],
  [
    "34-0.jpg",
    "34-1.jpg"
  ],
  [
    "35-0.jpg",
    "35-kf-rear.jpg"
  ],
  [
    "36-0.jpg",
    "bmw520d-0.jpg"
  ],
  [
    "37-0.jpg",
    "37-1.jpg"
  ],
  [
    "38-0.jpg",
    "38-1.jpg",
    "38-2.jpg"
  ],
  [
    "39-0.jpg",
    "39-1.jpg",
    "39-2.jpg"
  ],
  ["pan-front.jpg", "pan-rear.jpg"],
  ["m5-front.jpg", "m5-rear.jpg"],
  ["taycan-front.jpg", "taycan-rear.jpg"],
  ["corvette-front.jpg", "corvette-rear.jpg"],
  ["r8-front.jpg", "r8-rear.jpg"],
  ["gt3-front.jpg", "gt3-rear.jpg"],
 // models-1.0.2
  ["touareg-a.jpg", "touareg-b.jpg"],
  ["xc90-a.jpg", "xc90-b.jpg"],
  ["q7-a.jpg", "q7-b.jpg"],
  ["x5-a.jpg", "x5-b.jpg"],
  ["gle-a.jpg", "gle-b.jpg"],
  ["gx-a.jpg", "gx-b.jpg"],
  ["lc300-a.jpg", "lc300-b.jpg"],
  ["defender-a.jpg", "defender-b.jpg"],
  ["civic-vii-a.jpg", "civic-vii-b.jpg"],
  ["fluence-a.jpg", "fluence-b.jpg"],
  ["lanos-t100-a.jpg", "lanos-t100-b.jpg"],
  ["peugeot-206-0.jpg", "peugeot-206-1.jpg"],
  ["astra-h-0.jpg", "astra-h-4.jpg"],
  ["db11-2.jpg", "db11-5.jpg"],
  ["urus-8.jpg", "urus-4.jpg"],
  ["tiguan2-0.jpg", "tiguan2-1.jpg"],
  ["x7-0.jpg", "x7-1.jpg"],
  ["captur-4.jpg", "captur-6.jpg"],
  ["honda-civic-x-0.jpg", "honda-civic-x-3.jpg"],
  ["tesla3-2.jpg", "tesla3-1.jpg"],
  ["auditq8-2.jpg", "auditq8-3.jpg"],
  ["amgparis-1.jpg", "amgparis-2.jpg"],
  ["i20-6.jpg", "i20-7.jpg"],
  ["fabia2-2.jpg", "fabia2-5.jpg"],
  ["roomster-0.jpg", "roomsteralt-1.jpg"],
  ["yeti-3.jpg", "yeti-4.jpg"],
  ["pradoalt-2.jpg", "pradoalt-3.jpg"],
  ["gv80-5.jpg", "gv80-6.jpg"],
  ["portofino-0.jpg", "portofino-5.jpg"],
  ["mcalt-3.jpg", "mcalt-4.jpg"],
  ["talisman-1.jpg", "talisman-0.jpg"],
  ["hrv-4.jpg", "honda-hrv-1.jpg"],
  ["prius-0.jpg", "prius-1.jpg"],
  ["chr-0.jpg", "chr-2.jpg"],
  ["i8-0.jpg", "i8-1.jpg"],
  ["lc500h-2.jpg", "lc500h-1.jpg"],
  ["rsq8-2.jpg", "rsq8-3.jpg"],
  ["sandero1-6.jpg", "sandero1-4.jpg"],
  ["polo-iv-2.jpg", "polo-iv-1.jpg"],
  ["citroen-c1-0.jpg", "citroen-c1-1.jpg"],
  ["celerio-0.jpg", "celerio-2.jpg"],
  ["sandero-0.jpg", "sandero-1.jpg"],
  ["qashqai-4.jpg", "qashqai-5.jpg"],
  ["fabia3more-0.jpg", "fabia3more-1.jpg"],
  ["c4cactus-0.jpg", "c4cactus-2.jpg"],
  ["citroen-c3-3.jpg", "citroen-c3-4.jpg"],
  ["civictourer-0.jpg", "civictourer-3.jpg"],
  ["dokker-2.jpg", "dokker-4.jpg"],
  ["lodgy-0.jpg", "lodgy-2.jpg"],
  ["pulsar-0.jpg", "pulsar-4.jpg"],
  ["ignis-0.jpg", "ignis-4.jpg"],
  ["rio-yb-3.jpg", "rio-yb-2.jpg"],
  ["kuga-2.jpg", "kuga-5.jpg"],
  ["soul-ev-0.jpg", "soul-ev-1.jpg"],
  ["zoe-0.jpg", "zoe-2.jpg"],
  ["scenic-0.jpg", "scenic-3.jpg"],
  ["espace-0.jpg", "espace-2.jpg"],
  ["ds5-0.jpg", "ds5-2.jpg"],
  ["508rxh-2.jpg", "508rxh-3.jpg"],
  ["superbmore-0.jpg", "superbmore-5.jpg"],
  ["scross-4.jpg", "scross-0.jpg"],
  ["rav4-0.jpg", "rav4-1.jpg"],
  ["sportage-ql-1.jpg", "sportage-ql-2.jpg"],
  ["kodiaq-0.jpg", "kodiaq-3.jpg"],
  ["audiq5-1.jpg", "audiq5-3.jpg"],
  ["audirs3-0.jpg", "audirs3-2.jpg"],
  ["panamerad-0.jpg", "panamerad-1.jpg"],
  ["bmwm2-1.jpg", "bmwm2-0.jpg"],
  ["caymans-0.jpg", "caymans-1.jpg"],
  ["sclass-0.jpg", "sclass-1.jpg"],
  ["bmwm4gts-2.jpg", "bmwm4gts-3.jpg"],
  ["amg-gtr-0.jpg", "amg-gtr-3.jpg"],
  ["r8spyder-0.jpg", "r8spyder-2.jpg"],
  ["gtr-nismo-1.jpg", "gtr-nismo-4.jpg"],
  ["huracan-7.jpg", "huracan-6.jpg"],
  ["corsac-10.jpg", "corsac-15.jpg"],
  ["spark-10.jpg", "spark-12.jpg"],
  ["bmwx3-13.jpg", "bmwx3-14.jpg"],
  ["jagfpace-6.jpg", "jagfpace-7.jpg"],
  ["lexuses-5.jpg", "lexuses-6.jpg"],
  ["macan2-8.jpg", "macan2-1.jpg"],
  ["boxster-1.jpg", "boxster-12.jpg"],
  ["bmwm3-3.jpg", "bmwm3-5.jpg"],
  ["clio2p2-9.jpg", "clio2p2-10.jpg"],
  ["peugeot307a-20.jpg", "peugeot307a-3.jpg"],
  ["punto2-14.jpg", "punto2-16.jpg"],
  ["symbol-11.jpg", "symbol-8.jpg"],
  ["swift-12.jpg", "swift-16.jpg"],
  ["ftypemate-1.jpg", "ftype300-21.jpg"],
  ["vaz2101-b0.jpg", "vaz2101-b1.jpg"],
  ["vaz2103-b0.jpg", "vaz2103-b1.jpg"],
  ["vaz2108-b2.jpg", "vaz2108-b3.jpg"],
  ["vaz2115-b0.jpg", "vaz2115-b1.jpg"],
  ["gaz31029-b0.jpg", "gaz31029-b1.jpg"],
  ["gaz24-b0.jpg", "gaz24-b1.jpg"],
  ["focus3-b0.jpg", "focus3-b1.jpg"],
  ["pug308t9-b2.jpg", "pug308t9-b3.jpg"],
  ["alfa-tonale-4.jpg", "alfa-tonale-8.jpg"],
  ["ferrariff-7.jpg", "ferrariff-8.jpg"],
  ["rollsdawn-9.jpg", "rollsdawn-11.jpg"],
  ["tavria-b0.jpg", "tavria-b1.jpg"],
  ["citc4two-b0.jpg", "citc4two-b1.jpg"],
  ["c3pic-b0.jpg", "c3pic-b1.jpg"],
  ["c4pic-b2.jpg", "c4pic-b3.jpg"],
  ["vaz2105-b7.jpg", "vaz2105-b8.jpg"],
  ["peugeot405-b4.jpg", "peugeot405-b5.jpg"],
  ["r21-b0.jpg", "r21-b3.jpg"],
  ["passatb7-b0.jpg", "passatb7-b1.jpg"],
  ["hondajazz3-b0.jpg", "hondajazz3-b1.jpg"],
  ["mazda3bp-2.jpg", "mazda3bp-6.jpg"],
  ["tempra-b2.jpg", "tempra-b3.jpg"],
  ["seatcordoba-b2.jpg", "seatcordoba-b3.jpg"],
  ["scorpio-b0.jpg", "scorpio-b1.jpg"],
  ["mazdacx7-b2.jpg", "mazdacx7-b3.jpg"],
  ["kiavenga-b0.jpg", "kiavenga-b1.jpg"],
  ["opelmokka-b10.jpg", "opelmokka-b11.jpg"],
  ["fiat500l-b0.jpg", "fiat500l-b1.jpg"],
  ["hondacrv3-b0.jpg", "hondacrv3-b1.jpg"],
  ["fusion-b0.jpg", "fusion-b1.jpg"],
  ["panda-b2.jpg", "panda-b3.jpg"],
  ["doblo-b2.jpg", "doblo-b3.jpg"],
  ["bmwe87-b0.jpg", "bmwe87-b1.jpg"],
  ["bmwe90-b0.jpg", "bmwe90-b1.jpg"],
  ["a3eightv-b0.jpg", "a3eightv-b1.jpg"],
  ["mitsuasx-b0.jpg", "mitsuasx-b1.jpg"],
  ["citroc2-b2.jpg", "citroc2-b3.jpg"],
  ["peugeot207-b2.jpg", "peugeot207-b3.jpg"],
  ["peugeot406-b0.jpg", "peugeot406-b1.jpg"],
  ["micraK12-b0.jpg", "micraK12-b1.jpg"],
  ["subaruxv-b0.jpg", "subaruxv-b1.jpg"],
  ["pug3008ii-b10.jpg", "pug3008ii-b11.jpg"],
  ["pug508ii-b0.jpg", "pug508ii-b1.jpg"],
  ["lacetti-b2.jpg", "lacetti-b3.jpg"],
  ["getz-b0.jpg", "getz-b1.jpg"],
  ["kaiP-b2.jpg", "kaiP-b3.jpg"],
  ["swiftignis-b0.jpg", "swiftignis-b1.jpg"],
  ["ibiza6l-b0.jpg", "ibiza6l-b1.jpg"],
  ["kiaev6-b10.jpg", "kiaev6-b11.jpg"],
  ["ioniq5-b10.jpg", "ioniq5-b11.jpg"],
  ["citc5air-b2.jpg", "citc5air-b3.jpg"],
  ["hykona-b2.jpg", "hykona-b3.jpg"],
  ["golf5-b0.jpg", "golf5-b1.jpg"],
  ["c5two-b0.jpg", "c5two-b1.jpg"],
  ["rmegan2-b2.jpg", "rmegan2-b3.jpg"],
  ["rmegan3-b2.jpg", "rmegan3-b3.jpg"],
  ["volvos40-b2.jpg", "volvos40-b3.jpg"],
  ["kalina-b1.jpg", "kalina-b0.jpg"],
  ["teslamy-b0.jpg", "teslamy-b1.jpg"],
  ["volvoxc40-b2.jpg", "volvoxc40-b3.jpg"],
  ["kia-stinger-b2.jpg", "kia-stinger-b3.jpg"],
  ["mbenqe-b1.jpg", "mbenqe-b2.jpg"],
  ["bmwz4g29-b0.jpg", "bmwz4g29-b1.jpg"],
  ["bmwm4g82-b0.jpg", "bmwm4g82-b5.jpg"],
  ["vwid4-b0.jpg", "vwid4-b1.jpg"],
  ["vwidbuzz-b0.jpg", "vwidbuzz-b1.jpg"],
  ["focus1-b2.jpg", "focus1-b3.jpg"],
  ["mazda6gg-b2.jpg", "mazda6gg-b3.jpg"],
  ["mazda6gh-b2.jpg", "mazda6gh-b3.jpg"],
  ["ceedd-b0.jpg", "ceedd-b1.jpg"],
  ["i30fd-b2.jpg", "i30fd-b3.jpg"],
  ["bmwm3g80-b2.jpg", "bmwm3g80-b3.jpg"],
  ["bmwiX-b0.jpg", "bmwiX-b1.jpg"],
  ["audieTronGT-b2.jpg", "audieTronGT-b3.jpg"],
  ["audiS7-b0.jpg", "audiS7-b1.jpg"],
  ["auSq5FY-b2.jpg", "auSq5FY-b3.jpg"],
  ["pug5008ii-b0.jpg", "pug5008ii-b1.jpg"],
  ["note-e11-front.jpg", "note-e11-rear.jpg"],
  ["vwjetta5-b2.jpg", "vwjetta5-b3.jpg"],
  ["skodaenyaq-b2.jpg", "skodaenyaq-b3.jpg"],
  ["jeepwl-b0.jpg", "jeepwl-b1.jpg"],
  ["kiaev9-b1.jpg", "kiaev9-b2.jpg"],
  ["merccle-b6.jpg", "merccle-b7.jpg"],
  ["merc230-b2.jpg", "merc230-b3.jpg"],
  ["fordmustangdark-b0.jpg", "fordmustangdark-b1.jpg"],
  ["audirs4b9-b0.jpg", "audirs4b9-b1.jpg"],
  ["genesisg90-b0.jpg", "genesisg90-b1.jpg"],
  ["lexusrcf-b0.jpg", "lexusrcf-b1.jpg"],
  ["aveot300-b2.jpg", "aveot300-b3.jpg"],
  ["bmw3g20-b4.jpg", "bmw3g20-b5.jpg"],
  ["mbw206-b4.jpg", "mbw206-b5.jpg"],
  ["ioniq6-b5.jpg", "ioniq6-b6.jpg"],
  ["rangevelar-b4.jpg", "rangevelar-b5.jpg"],
  ["lexusrcf-b2.jpg", "lexusrcf-b4.jpg"],
  ["ioniq6-b2.jpg", "ioniq6-b3.jpg"],
  ["astonvantage-b10.jpg", "astonvantage-b11.jpg"],
  ["astondbs-b0.jpg", "astondbs-b1.jpg"],
  ["astondbx-b0.jpg", "astondbx-b1.jpg"],
  ["astonvanquish-b0.jpg", "astonvanquish-b1.jpg"],
  ["bent-cont-gt-b4.jpg", "bent-cont-gt-b5.jpg"],
  ["bent-cont-gt2-b2.jpg", "bent-cont-gt2-b3.jpg"],
  ["ferrari488-b0.jpg", "ferrari488-b1.jpg"],
  ["porscheGT4-b0.jpg", "porscheGT4-b1.jpg"],
  ["bentayga-b2.jpg", "bentayga-b3.jpg"],
  ["merccle-b0.jpg", "merccle-b1.jpg"],
  ["bent-mul-b0.jpg", "bent-mul-b1.jpg"],
  ["ferrari458-b0.jpg", "ferrari458-b1.jpg"],
  ["ferraricalt-b2.jpg", "ferraricalt-b3.jpg"],
  ["slavuta-b0.jpg", "slavuta-b4.jpg"],
  ["r9-b3.jpg", "r9-b10.jpg"],
  ["golf3-b8.jpg", "golf3-b9.jpg"],
  ["hyundaiexcel-b0.jpg", "hyundaiexcel-b1.jpg"],
  ["fiestaV-b4.jpg", "fiestaV-b5.jpg"],
  ["lancer9-b2.jpg", "lancer9-b3.jpg"],
  ["elanhd-b0.jpg", "elanhd-b1.jpg"],
  ["colt-b4.jpg", "colt-b5.jpg"],
  ["chevycruze-b0.jpg", "chevycruze-b1.jpg"],
  ["astraJ-b4.jpg", "astraJ-b5.jpg"],
  ["passatb5-b0.jpg", "passatb5-b1.jpg"],
  ["granta-b0.jpg", "granta-b1.jpg"],
  ["dusterone-b4.jpg", "dusterone-b5.jpg"],
  ["subaruimpreza3-b0.jpg", "subaruimpreza3-b1.jpg"],
  ["twg3-b0.jpg", "twg3-b1.jpg"],
  ["kiaseltos-b7.jpg", "kiaseltos-b9.jpg"],
  ["mbx247-b2.jpg", "mbx247-b3.jpg"],
  ["mbh247-b0.jpg", "mbh247-b1.jpg"],
  ["volvos90-b0.jpg", "volvos90-b1.jpg"],
  ["volvov60-b0.jpg", "volvov60-b1.jpg"],
  ["alfastelvio-b0.jpg", "alfastelvio-b1.jpg"],
  ["mustang6-b0.jpg", "mustang6-b1.jpg"],
  ["bmw4g22-b0.jpg", "bmw4g22-b1.jpg"],
  ["mbx254-b2.jpg", "mbx254-b3.jpg"],
  ["aurstt-b2.jpg", "aurstt-b3.jpg"],
  ["audirs6c8-b0.jpg", "audirs6c8-b1.jpg"],
  ["audirs7c8-b0.jpg", "audirs7c8-b1.jpg"],
  ["lexuslx600-b0.jpg", "lexuslx600-b1.jpg"],
  ["ferrarif8-b2.jpg", "ferrarif8-b3.jpg"],
  ["ferrarif12-b0.jpg", "ferrarif12-b1.jpg"],
  ["ferrariroma-b0.jpg", "ferrariroma-b1.jpg"],
  ["ferrarigtc4-b2.jpg", "ferrarigtc4-b4.jpg"],
  ["lambogallardo-b0.jpg", "lambogallardo-b1.jpg"],
  ["mclaren570-b0.jpg", "mclaren570-b1.jpg"],
  ["mclaren720-b0.jpg", "mclaren720-b1.jpg"],
  ["mclarenGT-b0.jpg", "mclarenGT-b1.jpg"],
  ["rollswraith-b2.jpg", "rollswraith-b3.jpg"],
  ["rollsghost-b0.jpg", "rollsghost-b1.jpg"],
  ["maser-gran-b0.jpg", "maser-gran-b1.jpg"],
  ["maser-trofeo-b2.jpg", "maser-trofeo-b4.jpg"],
  ["zaz965-b2.jpg", "zaz965-b3.jpg"],
  ["moskvich2140-b0.jpg", "moskvich2140-b1.jpg"],
  ["moskvich408-b5.jpg", "moskvich408-b4.jpg"],
  ["gaz2410-b0.jpg", "gaz2410-b1.jpg"],
  ["lada2102r-b0.jpg", "lada2102r-b1.jpg"],
  ["lz-niva1-b2.jpg", "lz-niva1-b3.jpg"],
  ["volvo340-b1.jpg", "volvo340-b0.jpg"],
  ["volvo440-b2.jpg", "volvo440-b3.jpg"],
  ["volvo740-b0.jpg", "volvo740-b1.jpg"],
  ["audic3-b4.jpg", "audic3-b11.jpg"],
  ["vwjettamk2-b2.jpg", "vwjettamk2-b3.jpg"],
  ["opelkadett-b0.jpg", "opelkadett-b1.jpg"],
  ["opelomegab-b2.jpg", "opelomegab-b3.jpg"],
  ["daewoowinst-b0.jpg", "daewoowinst-b1.jpg"],
  ["renaultscenic2-b2.jpg", "renaultscenic2-b3.jpg"],
  ["renaultscenic3-b0.jpg", "renaultscenic3-b1.jpg"],
  ["chevorlando-b1.jpg", "chevorlando-b2.jpg"],
  ["peugeot407-b0.jpg", "peugeot407-b1.jpg"],
  ["peugeot607-b2.jpg", "peugeot607-b3.jpg"],
  ["peugeot107-b0.jpg", "peugeot107-b1.jpg"],
  ["citc4airc-b2.jpg", "citc4airc-b3.jpg"],
  ["hyundaii30gd-b4.jpg", "hyundaii30gd-b5.jpg"],
  ["hyundaii10ia-b2.jpg", "hyundaii10ia-b3.jpg"],
  ["hyundaii40-b0.jpg", "hyundaii40-b1.jpg"],
  ["hondastream-b0.jpg", "hondastream-b1.jpg"],
  ["mazdacx60-b0.jpg", "mazdacx60-b1.jpg"],
  ["vw-id5-b6.jpg", "vw-id5-b7.jpg"],
  ["vw-id7-b8.jpg", "vw-id7-b9.jpg"],
  ["cupraformentor-b2.jpg", "cupraformentor-b3.jpg"],
  ["cupraborn-b0.jpg", "cupraborn-b1.jpg"],
  ["landroverdiscosport-b2.jpg", "landroverdiscosport-b3.jpg"],
  ["range-evoqueL551-b2.jpg", "range-evoqueL551-b3.jpg"],
  ["renaultkardian-b0.jpg", "renaultkardian-b1.jpg"],
  ["daciajogger-b0.jpg", "daciajogger-b1.jpg"],
  ["skodakamiq-b3.jpg", "skodakamiq-b4.jpg"],
  ["skodascalab-b0.jpg", "skodascalab-b1.jpg"],
  ["mg-mg4-b4.jpg", "mg-mg4-b5.jpg"],
  ["ferrari812-b2.jpg", "ferrari812-b3.jpg"],
  ["ferrari599-b0.jpg", "ferrari599-b1.jpg"],
  ["mazdacx80-b1.jpg", "mazdacx80-b2.jpg"],
  ["aston-db12-b0.jpg", "aston-db12-b1.jpg"],
  ["aston-virage11-b6.jpg", "aston-virage11-b9.jpg"],
  ["lambohuracansto-b0.jpg", "lambohuracansto-b1.jpg"],
  ["ferrari612-b2.jpg", "ferrari612-b3.jpg"],
  ["ferrari360-b0.jpg", "ferrari360-b1.jpg"],
  ["bydsealU-b0.jpg", "bydsealU-b4.jpg"],
  ["byddolphin-b0.jpg", "byddolphin-b1.jpg"],
  ["geelycoolray-b2.jpg", "geelycoolray-b3.jpg"],
  ["cherytiggo4-b0.jpg", "cherytiggo4-b1.jpg"],
  ["havaljolion-b0.jpg", "havaljolion-b1.jpg"],
  ["aston-dbsold-b3.jpg", "aston-dbsold-b0.jpg"],
  ["ferrari550-b8.jpg", "ferrari550-b9.jpg"],
  ["fordmondeo2-b9.jpg", "fordmondeo2-5.jpg"],
  ["mitsucarisma-b2.jpg", "mitsucarisma-b3.jpg"],
  ["lexusrxal30-2.jpg", "lexusrxal30-7.jpg"],
  ["yangwangu8-0.jpg", "yangwangu8-2.jpg"],
  ["mbeqesuv-b2.jpg", "mbeqesuv-b3.jpg"],
  ["mbglc-coupe-b2.jpg", "mbglc-coupe-b3.jpg"],
  ["bmwx5f15-b0.jpg", "bmwx5f15-b1.jpg"],
  ["bmw8g15-b0.jpg", "bmw8g15-b1.jpg"],
  ["seatleon1-b2.jpg", "seatleon1-b3.jpg"],
  ["hondafreed-b0.jpg", "hondafreed-b1.jpg"],
  ["chevcaptivac100-b0.jpg", "chevcaptivac100-b1.jpg"],
  ["mbglec167-b10.jpg", "mbglec167-b11.jpg"],
  ["cadillacesc-b0.jpg", "cadillacesc-b1.jpg"],
  ["cadillacct5-b0.jpg", "cadillacct5-b1.jpg"],
  ["chevytahoet1-b0.jpg", "chevytahoet1-b1.jpg"],
  ["lincolnnavi-b2.jpg", "lincolnnavi-b3.jpg"],
  ["fordexploreru625-b0.jpg", "fordexploreru625-b1.jpg"],
  ["bmwi5g60-b8.jpg", "bmwi5g60-b9.jpg"],
  ["bmwi7g70-b3.jpg", "bmwi7g70-b4.jpg"],
  ["kia-k5dl3-b2.jpg", "kia-k5dl3-b3.jpg"],
  ["kia-soulsk-b0.jpg", "kia-soulsk-b1.jpg"],
  ["hyundaivant-b2.jpg", "hyundaivant-b3.jpg"],
  ["hyundaitucsonTL-b0.jpg", "hyundaitucsonTL-b1.jpg"],
  ["hyundaielancn7-b2.jpg", "hyundaielancn7-b3.jpg"],
  ["nissanjukef16-b0.jpg", "nissanjukef16-b1.jpg"],
  ["nissannotee12-b2.jpg", "nissannotee12-b3.jpg"],
  ["nissannotee13-b0.jpg", "nissannotee13-b1.jpg"],
  ["nissanleafz1-b0.jpg", "nissanleafz1-b1.jpg"],
  ["bmwxm-b2.jpg", "bmwxm-b3.jpg"],
  ["toyotarav4xa50-0.jpg", "toyotarav4xa50-1.jpg"],
  ["dodgechargerld-b3.jpg", "dodgechargerld-5.jpg"],
  ["mbeqssuv-b2.jpg", "mbeqssuv-b3.jpg"],
  ["lag1-z0.jpg", "lag1-z1.jpg"],
  ["lag2-z0.jpg", "lag2-z1.jpg"],
  ["civic6-z0.jpg", "civic6-z1.jpg"],
  ["hrv1-z0.jpg", "hrv1-z1.jpg"],
  ["almera15-z0.jpg", "almera15-z1.jpg"],
  ["star1-z0.jpg", "star1-z1.jpg"],
  ["p306-z0.jpg", "p306-z1.jpg"],
  ["cxp-z0.jpg", "cxp-z1.jpg"],
  ["kang1-z0.jpg", "kang1-z1.jpg"],
  ["marea-z0.jpg", "marea-z1.jpg"],
  ["brava-z0.jpg", "brava-z1.jpg"],
  ["stilo-z0.jpg", "stilo-z1.jpg"],
  ["agila-z0.jpg", "agila-z1.jpg"],
  ["mon3-z0.jpg", "mon3-z1.jpg"],
  ["gal2-z0.jpg", "gal2-z1.jpg"],
  ["smax1-z0.jpg", "smax1-z1.jpg"],
  ["zaf2-z0.jpg", "zaf2-z1.jpg"],
  ["sant1-z0.jpg", "sant1-z1.jpg"],
  ["magent1-z0.jpg", "magent1-z1.jpg"],
  ["mazda2de2-z0.jpg", "mazda2de2-z1.jpg"],
  ["clio3-z0.jpg", "clio3-z1.jpg"],
  ["e46-z0.jpg", "e46-z1.jpg"],
  ["bmax-z0.jpg", "bmax-z1.jpg"],
  ["kuga2-z0.jpg", "kuga2-z1.jpg"],
  ["citigo-z0.jpg", "citigo-z1.jpg"],
  ["rapid-z0.jpg", "rapid-z1.jpg"],
  ["ds3-z0.jpg", "ds3-z1.jpg"],
  ["ds4-z0.jpg", "ds4-z1.jpg"],
  ["e84-z0.jpg", "e84-z1.jpg"],
  ["hyundaiacchc-b2.jpg", "hyundaiacchc-b3.jpg"],
  ["hyundaii20bc3-b1.jpg", "hyundaii20bc3-b0.jpg"],
  ["aston-rapide-b3.jpg", "aston-rapide-b2.jpg"],
  ["dodgehornet-b0.jpg", "dodgehornet-b1.jpg"]
];

const extraCarPhotos = {
  "0": [
    "alt-n0-0.jpg",
    "alt-n0-1.jpg"
  ],
  "1": [
    "alt-n1-1.jpg",
    "alt-n1-2.jpg"
  ],
  "2": [
    "alt-n2-1.jpg"
  ],
  "3": [
    "alt-n3-0.jpg",
    "alt-n3-1.jpg"
  ],
  "4": [
    "alt-n4-1.jpg",
    "alt-n4-3.jpg"
  ],
  "5": [
    "alt-n5-0.jpg"
  ],
  "6": [
    "alt-n6-1.jpg",
    "alt-n6-3.jpg"
  ],
  "7": [
    "alt-n7-0.jpg",
    "alt-n7-2.jpg"
  ],
  "8": [
    "alt-n8-3.jpg"
  ],
  "10": [
    "alt-n10-0.jpg",
    "alt-n10-2.jpg"
  ],
  "11": [
    "alt-n11-3.jpg"
  ],
  "15": [
    "alt-n15-0.jpg",
    "alt-n15-3.jpg"
  ],
  "16": [
    "alt-n16-2.jpg"
  ],
  "18": [
    "alt-n18-3.jpg"
  ],
  "12": [
    "alt-z12-0.jpg"
  ],
  "13": [
    "alt-z13-0.jpg",
    "alt-z13-1.jpg"
  ],
  "17": [
    "alt-z17-2.jpg"
  ],
  "19": [
    "alt-z19-1.jpg",
    "alt-z19-2.jpg"
  ],
  "22": [
    "alt-m22-1.jpg"
  ],
  "25": [
    "alt-m25-1.jpg"
  ],
  "27": [
    "alt-m27-3.jpg"
  ],
  "28": [
    "alt-m28-1.jpg"
  ],
  "32": [
    "alt-m32-0.jpg"
  ],
  "37": [
    "alt-m37-0.jpg",
    "alt-m37-2.jpg"
  ],
  "9": [
    "alt-n9-3.jpg",
    "alt-n9-4.jpg"
  ],
  "14": [
    "alt-z14-0.jpg"
  ]
};

if (typeof module !== 'undefined' && module.exports) module.exports = {carPhotos, extraCarPhotos};
