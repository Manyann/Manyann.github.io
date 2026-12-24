import { AtlasState } from './atlas.models';

// Cartes et fiches initiales validées par le MJ.
export const ATLAS_INITIAL: AtlasState = {
  "version": 1,
  "capitalMapsVersion": 2,
  "capitalArtVersion": 1,
  "mapVisibilityVersion": 1,
  "cityAliases": {
    "Qualasar": "Qualasar",
    "Thalassyr": "Thalassyr",
    "Tazuun": "Tazuun",
    "Zha’Rim": "Zha’rim",
    "Karavel": "Karavel",
    "Keshara": "Keshara",
    "Azmira": "Azmira",
    "Ormeval": "Ormeval",
    "Althera": "Althera",
    "Beldhir": "Belthir",
    "Dolgium": "Dolgrum",
    "Eryndil": "Eryndiel",
    "Illyrial": "Illyrial",
    "Thaldrûn": "Thaldrùn",
    "Havre Noir": "Havre Noir",
    "Hurleflot": "Hurleflot",
    "Kaelith": "Kaelith",
    "Ruk’Gar": "Ruk’gar",
    "Rukthar": "Rukthar",
    "Zargoth": "Zargoth",
    "Nazgrom": "Nazgrom",
    "Erya": "Erya",
    "Alven": "Alven",
    "Calporin": "Caldorin",
    "Ymirith": "Ymirith",
    "Thaldris": "Thaldris",
    "Ferrak-Dûm": "Ferrak-Dûm",
    "Kazelyr": "Kazelyr"
  },
  "installedCityMaps": [
    "city-dahrasha",
    "city-qualasar",
    "city-thalassyr",
    "city-tazuun",
    "city-zha-rim",
    "city-karavel",
    "city-keshara",
    "city-azmira",
    "city-ormeval",
    "city-althera",
    "city-belthir",
    "city-dolgrum",
    "city-eryndiel",
    "city-illyrial",
    "city-thaldrun",
    "city-havre-noir",
    "city-hurleflot",
    "city-kaelith",
    "city-ruk-gar",
    "city-rukthar",
    "city-zargoth",
    "city-nazgrom",
    "city-erya",
    "city-alven",
    "city-caldorin",
    "city-ymirith",
    "city-thaldris",
    "city-ferrak-dum",
    "city-kazelyr"
  ],
  "maps": {
    "city-dahrasha": {
      "name": "Dahrasha",
      "image": "assets/dahrasha.png",
      "places": [
        {
          "name": "Entrée de la pyramide",
          "x": 0.4375,
          "y": 0.845703125,
          "w": 0.11979166666666667,
          "h": 0.1435546875,
          "type": "Accès",
          "child": null,
          "id": "p0",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [],
          "hideLink": false
        },
        {
          "name": "Marché couvert",
          "x": 0.59375,
          "y": 0.515625,
          "w": 0.16145833333333334,
          "h": 0.1494140625,
          "type": "Marché",
          "child": null,
          "id": "p1",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [],
          "hideLink": false
        },
        {
          "name": "Auberge",
          "x": 0.7727864583333334,
          "y": 0.5849609375,
          "w": 0.13932291666666666,
          "h": 0.1513671875,
          "type": "Auberge",
          "child": null,
          "id": "p2",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [],
          "hideLink": false
        },
        {
          "name": "Ateliers",
          "x": 0.3216145833333333,
          "y": 0.5703125,
          "w": 0.15494791666666666,
          "h": 0.15234375,
          "type": "Artisanat",
          "child": null,
          "id": "p3",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [],
          "hideLink": false
        },
        {
          "name": "Citerne",
          "x": 0.3704427083333333,
          "y": 0.4267578125,
          "w": 0.10807291666666667,
          "h": 0.1142578125,
          "type": "Point d’eau",
          "child": null,
          "id": "p4",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [],
          "hideLink": false
        },
        {
          "name": "Sanctuaire",
          "x": 0.5572916666666666,
          "y": 0.2421875,
          "w": 0.10807291666666667,
          "h": 0.1298828125,
          "type": "Sanctuaire",
          "child": null,
          "id": "p5",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [],
          "hideLink": false
        },
        {
          "name": "Quartier résidentiel",
          "x": 0.7044270833333334,
          "y": 0.3759765625,
          "w": 0.14973958333333334,
          "h": 0.12109375,
          "type": "Quartier",
          "child": null,
          "id": "p6",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [],
          "hideLink": false
        },
        {
          "name": "Accès aux sous-sols",
          "x": 0.7779947916666666,
          "y": 0.7412109375,
          "w": 0.08072916666666667,
          "h": 0.1083984375,
          "type": "Accès",
          "child": null,
          "id": "p7",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [],
          "hideLink": false
        }
      ]
    },
    "capital-aran-loriel": {
      "name": "Aran’Loriel",
      "image": "assets/capital-aran-loriel-v13.webp",
      "places": []
    },
    "capital-rhamu": {
      "name": "Rhamu",
      "image": "assets/capital-rhamu-v13.webp",
      "places": []
    },
    "capital-gorundal": {
      "name": "Gorundal",
      "image": "assets/capital-gorundal-v13.webp",
      "places": []
    },
    "capital-eirheim": {
      "name": "Eirheim",
      "image": "assets/capital-eirheim-v13.webp",
      "places": []
    },
    "capital-thok-raal": {
      "name": "Thok’Raal",
      "image": "assets/capital-thok-raal-v13.webp",
      "places": []
    },
    "capital-frostholm": {
      "name": "Frostholm",
      "image": "assets/capital-frostholm-v13.webp",
      "places": []
    },
    "capital-karyushin": {
      "name": "Karyushin",
      "image": "assets/capital-karyushin-v13.webp",
      "places": []
    },
    "capital-valdrakar": {
      "name": "Valdrakar",
      "image": "assets/capital-valdrakar-v13.webp",
      "places": []
    },
    "city-qualasar": {
      "name": "Qualasar",
      "image": "assets/city-qualasar.webp",
      "places": []
    },
    "city-thalassyr": {
      "name": "Thalassyr",
      "image": "assets/city-thalassyr.webp",
      "places": []
    },
    "city-tazuun": {
      "name": "Tazuun",
      "image": "assets/city-tazuun.webp",
      "places": []
    },
    "city-zha-rim": {
      "name": "Zha’rim",
      "image": "assets/city-zha-rim.webp",
      "places": []
    },
    "city-karavel": {
      "name": "Karavel",
      "image": "assets/city-karavel.webp",
      "places": []
    },
    "city-keshara": {
      "name": "Keshara",
      "image": "assets/city-keshara.webp",
      "places": []
    },
    "city-azmira": {
      "name": "Azmira",
      "image": "assets/city-azmira.webp",
      "places": []
    },
    "city-ormeval": {
      "name": "Ormeval",
      "image": "assets/city-ormeval.webp",
      "places": []
    },
    "city-althera": {
      "name": "Althera",
      "image": "assets/city-althera.webp",
      "places": []
    },
    "city-belthir": {
      "name": "Belthir",
      "image": "assets/city-belthir.webp",
      "places": []
    },
    "city-dolgrum": {
      "name": "Dolgrum",
      "image": "assets/city-dolgrum.webp",
      "places": []
    },
    "city-eryndiel": {
      "name": "Eryndiel",
      "image": "assets/city-eryndiel.webp",
      "places": []
    },
    "city-illyrial": {
      "name": "Illyrial",
      "image": "assets/city-illyrial.webp",
      "places": []
    },
    "city-thaldrun": {
      "name": "Thaldrùn",
      "image": "assets/city-thaldrun.webp",
      "places": []
    },
    "city-havre-noir": {
      "name": "Havre Noir",
      "image": "assets/city-havre-noir.webp",
      "places": []
    },
    "city-hurleflot": {
      "name": "Hurleflot",
      "image": "assets/city-hurleflot.webp",
      "places": []
    },
    "city-kaelith": {
      "name": "Kaelith",
      "image": "assets/city-kaelith.webp",
      "places": []
    },
    "city-ruk-gar": {
      "name": "Ruk’gar",
      "image": "assets/city-ruk-gar.webp",
      "places": []
    },
    "city-rukthar": {
      "name": "Rukthar",
      "image": "assets/city-rukthar.webp",
      "places": []
    },
    "city-zargoth": {
      "name": "Zargoth",
      "image": "assets/city-zargoth.webp",
      "places": []
    },
    "city-nazgrom": {
      "name": "Nazgrom",
      "image": "assets/city-nazgrom.webp",
      "places": []
    },
    "city-erya": {
      "name": "Erya",
      "image": "assets/city-erya.webp",
      "places": []
    },
    "city-alven": {
      "name": "Alven",
      "image": "assets/city-alven.webp",
      "places": []
    },
    "city-caldorin": {
      "name": "Caldorin",
      "image": "assets/city-caldorin.webp",
      "places": []
    },
    "city-ymirith": {
      "name": "Ymirith",
      "image": "assets/city-ymirith.webp",
      "places": []
    },
    "city-thaldris": {
      "name": "Thaldris",
      "image": "assets/city-thaldris.webp",
      "places": []
    },
    "city-ferrak-dum": {
      "name": "Ferrak-Dûm",
      "image": "assets/city-ferrak-dum.webp",
      "places": []
    },
    "city-kazelyr": {
      "name": "Kazelyr",
      "image": "assets/city-kazelyr.webp",
      "places": []
    },
    "world": {
      "name": "Carte du monde",
      "image": "assets/world.webp",
      "places": [
        {
          "name": "Karyushin",
          "x": 0.16777777777777778,
          "y": 0.0824074074074074,
          "w": 0.08055555555555556,
          "h": 0.07962962962962963,
          "child": "capital-karyushin",
          "type": "Capitale Samuraï",
          "id": "p0",
          "hidden": false,
          "description": "La capitale Samuraï présente une architecture d’inspiration japonaise, dominée par le palais du Shogun.",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Capitale"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Kaelith",
          "x": 0.39111111111111113,
          "y": 0.09537037037037037,
          "w": 0.04888888888888889,
          "h": 0.06018518518518518,
          "child": "city-kaelith",
          "type": "Grande ville des forgeurs de runes",
          "id": "p1",
          "hidden": false,
          "description": "Antique bastion consacré à la forge et à la forge de runes.",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Grande ville des forgeurs de runes"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Thok’Raal",
          "x": 0.6166666666666667,
          "y": 0.13240740740740742,
          "w": 0.07222222222222222,
          "h": 0.06296296296296296,
          "child": "capital-thok-raal",
          "type": "Capitale des clans orques",
          "id": "p2",
          "hidden": false,
          "description": "La capitale des clans orques est marquée par ses grandes forges de guerre.",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Capitale"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Zargoth",
          "x": 0.6683333333333333,
          "y": 0.12314814814814815,
          "w": 0.03666666666666667,
          "h": 0.041666666666666664,
          "child": "city-zargoth",
          "type": "Petite ville orque",
          "id": "p3",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Petite ville orque"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Ruk’gar",
          "x": 0.6694444444444444,
          "y": 0.17685185185185184,
          "w": 0.05555555555555555,
          "h": 0.06481481481481481,
          "child": "city-ruk-gar",
          "type": "Grande ville orque",
          "id": "p4",
          "hidden": false,
          "description": "Ville circulaire construite autour d’une montagne.",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Grande ville orque"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Rukthar",
          "x": 0.5816666666666667,
          "y": 0.18518518518518517,
          "w": 0.03888888888888889,
          "h": 0.044444444444444446,
          "child": "city-rukthar",
          "type": "Petite ville orque",
          "id": "p5",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Petite ville orque"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Nazgrom",
          "x": 0.6594444444444445,
          "y": 0.28703703703703703,
          "w": 0.041666666666666664,
          "h": 0.04259259259259259,
          "child": "city-nazgrom",
          "type": "Petite ville orque",
          "id": "p6",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Petite ville orque"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Erya",
          "x": 0.7533333333333333,
          "y": 0.29814814814814816,
          "w": 0.034444444444444444,
          "h": 0.04351851851851852,
          "child": "city-erya",
          "type": "Hameau humain",
          "id": "p7",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Hameau humain"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Ymirith",
          "x": 0.7861111111111111,
          "y": 0.025925925925925925,
          "w": 0.042222222222222223,
          "h": 0.053703703703703705,
          "child": "city-ymirith",
          "type": "Grande ville des glaces",
          "id": "p8",
          "hidden": false,
          "description": "Ville presque au sommet de la montagne, dotée d’un immense palais de glace.",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Grande ville des glaces"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Kazelyr",
          "x": 0.8122222222222222,
          "y": 0.1037037037037037,
          "w": 0.04611111111111111,
          "h": 0.05555555555555555,
          "child": "city-kazelyr",
          "type": "Grande mine",
          "id": "p9",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Grande mine"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Thaldris",
          "x": 0.9222222222222223,
          "y": 0.06851851851851852,
          "w": 0.044444444444444446,
          "h": 0.04351851851851852,
          "child": "city-thaldris",
          "type": "Petite ville humaine",
          "id": "p10",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Petite ville humaine"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Ferrak-Dûm",
          "x": 0.8788888888888889,
          "y": 0.1712962962962963,
          "w": 0.04888888888888889,
          "h": 0.04814814814814815,
          "child": "city-ferrak-dum",
          "type": "Ville moyenne des nains des glaces",
          "id": "p11",
          "hidden": false,
          "description": "Ville souterraine à l’intérieur d’une grotte glacée.",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Ville moyenne des nains des glaces"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Frostholm",
          "x": 0.9394444444444444,
          "y": 0.1925925925925926,
          "w": 0.07222222222222222,
          "h": 0.06759259259259259,
          "child": "capital-frostholm",
          "type": "Capitale de la toundra",
          "id": "p12",
          "hidden": false,
          "description": "La capitale enneigée de la toundra est dominée par la forteresse du Pic de Givre.",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Capitale"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Hurleflot",
          "x": 0.22055555555555556,
          "y": 0.2722222222222222,
          "w": 0.041666666666666664,
          "h": 0.04814814814814815,
          "child": "city-hurleflot",
          "type": "Grande ville humaine",
          "id": "p13",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Grande ville humaine"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Thaldrùn",
          "x": 0.05444444444444444,
          "y": 0.37037037037037035,
          "w": 0.057777777777777775,
          "h": 0.06944444444444445,
          "child": "city-thaldrun",
          "type": "Grande ville naine",
          "id": "p14",
          "hidden": false,
          "description": "Cité construite à flanc de montagne.",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Grande ville naine"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Illyrial",
          "x": 0.17277777777777778,
          "y": 0.38796296296296295,
          "w": 0.04777777777777778,
          "h": 0.05185185185185185,
          "child": "city-illyrial",
          "type": "Forteresse antique",
          "id": "p15",
          "hidden": false,
          "description": "Forteresse moyenne en ruines dans la jungle, d’inspiration aztèque.",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Forteresse antique"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Aran’Loriel",
          "x": 0.11833333333333333,
          "y": 0.45092592592592595,
          "w": 0.065,
          "h": 0.06666666666666667,
          "child": "capital-aran-loriel",
          "type": "Capitale elfique",
          "id": "p16",
          "hidden": false,
          "description": "La capitale elfique s’organise autour du grand Arbre-Monde.",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Capitale"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Eryndiel",
          "x": 0.1738888888888889,
          "y": 0.49722222222222223,
          "w": 0.05555555555555555,
          "h": 0.06296296296296296,
          "child": "city-eryndiel",
          "type": "Grande ville elfique",
          "id": "p17",
          "hidden": false,
          "description": "Cité organisée autour d’un grand temple.",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Grande ville elfique"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Ormeval",
          "x": 0.23055555555555557,
          "y": 0.5935185185185186,
          "w": 0.03888888888888889,
          "h": 0.05185185185185185,
          "child": "city-ormeval",
          "type": "Grande ville humaine",
          "id": "p18",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Grande ville humaine"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Arathor",
          "x": 0.36,
          "y": 0.5564814814814815,
          "w": 0.06833333333333333,
          "h": 0.09259259259259259,
          "child": "city",
          "type": "Capitale humaine · Ville portuaire",
          "id": "p19",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [
            {
              "label": "Royaume",
              "value": "Royaume humain"
            },
            {
              "label": "Type",
              "value": "Capitale"
            },
            {
              "label": "Population",
              "value": "Non renseignée"
            },
            {
              "label": "Dirigeant",
              "value": "Non renseigné"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Havre Noir",
          "x": 0.4722222222222222,
          "y": 0.48703703703703705,
          "w": 0.06,
          "h": 0.08611111111111111,
          "child": "city-havre-noir",
          "type": "Grande ville pirate",
          "id": "p20",
          "hidden": false,
          "description": "Repaire de pirates et plaque tournante du marché noir mondial, dominée par la demeure du Roi des Pirates.",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Grande ville pirate"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Octavalis",
          "x": 0.5611111111111111,
          "y": 0.6046296296296296,
          "w": 0.07222222222222222,
          "h": 0.08518518518518518,
          "child": "octavalis",
          "type": "Île · Capitale des Aventuriers",
          "id": "p21",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Île"
            },
            {
              "label": "Capitale",
              "value": "Octavalis"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Gorundal",
          "x": 0.7305555555555555,
          "y": 0.4444444444444444,
          "w": 0.075,
          "h": 0.08333333333333333,
          "child": "capital-gorundal",
          "type": "Capitale naine",
          "id": "p22",
          "hidden": false,
          "description": "La capitale naine est bâtie sous la montagne, autour de ses grandes forges.",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Capitale"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Alven",
          "x": 0.8372222222222222,
          "y": 0.4740740740740741,
          "w": 0.03666666666666667,
          "h": 0.03981481481481482,
          "child": "city-alven",
          "type": "Petite ville humaine",
          "id": "p23",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Petite ville humaine"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Eirheim",
          "x": 0.9322222222222222,
          "y": 0.5638888888888889,
          "w": 0.08055555555555556,
          "h": 0.14814814814814814,
          "child": "capital-eirheim",
          "type": "Capitale des Valkyries",
          "id": "p24",
          "hidden": false,
          "description": "La capitale des Valkyries s’élève autour du Palais Céleste.",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Capitale"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Caldorin",
          "x": 0.7133333333333334,
          "y": 0.6657407407407407,
          "w": 0.03944444444444444,
          "h": 0.058333333333333334,
          "child": "city-caldorin",
          "type": "Ville moyenne humaine",
          "id": "p25",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Ville moyenne humaine"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Althera",
          "x": 0.36777777777777776,
          "y": 0.7111111111111111,
          "w": 0.04055555555555555,
          "h": 0.05092592592592592,
          "child": "city-althera",
          "type": "Petite ville humaine",
          "id": "p26",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Petite ville humaine"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Dolgrum",
          "x": 0.4066666666666667,
          "y": 0.7925925925925926,
          "w": 0.06388888888888888,
          "h": 0.06296296296296296,
          "child": "city-dolgrum",
          "type": "Ville moyenne naine",
          "id": "p27",
          "hidden": false,
          "description": "Ville située à l’intérieur de la montagne.",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Ville moyenne naine"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Belthir",
          "x": 0.49,
          "y": 0.7833333333333333,
          "w": 0.04,
          "h": 0.04537037037037037,
          "child": "city-belthir",
          "type": "Village côtier humain",
          "id": "p28",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Village côtier humain"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Dahrasha",
          "x": 0.1361111111111111,
          "y": 0.7305555555555555,
          "w": 0.06277777777777778,
          "h": 0.07777777777777778,
          "child": "city-dahrasha",
          "type": "Grande ville du désert",
          "id": "p29",
          "hidden": false,
          "description": "Grande ville du désert bâtie à l’intérieur d’une immense pyramide ancienne.",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Grande ville"
            },
            {
              "label": "Environnement",
              "value": "Désert"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Keshara",
          "x": 0.20722222222222222,
          "y": 0.7268518518518519,
          "w": 0.03888888888888889,
          "h": 0.046296296296296294,
          "child": "city-keshara",
          "type": "Petite ville du désert",
          "id": "p30",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Petite ville du désert"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Azmira",
          "x": 0.16555555555555557,
          "y": 0.7796296296296297,
          "w": 0.03388888888888889,
          "h": 0.041666666666666664,
          "child": "city-azmira",
          "type": "Forteresse antique",
          "id": "p31",
          "hidden": false,
          "description": "Petite forteresse antique isolée au milieu des dunes.",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Forteresse antique"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Rhamu",
          "x": 0.21722222222222223,
          "y": 0.7796296296296297,
          "w": 0.06222222222222222,
          "h": 0.06018518518518518,
          "child": "capital-rhamu",
          "type": "Capitale commerciale des Hommes du Sable",
          "id": "p32",
          "hidden": false,
          "description": "La capitale commerciale des Hommes du Sable abrite le Grand Bazar.",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Capitale"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Karavel",
          "x": 0.2911111111111111,
          "y": 0.7888888888888889,
          "w": 0.03833333333333333,
          "h": 0.040740740740740744,
          "child": "city-karavel",
          "type": "Ville moyenne du désert",
          "id": "p33",
          "hidden": false,
          "description": "Ville spécialisée dans le commerce.",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Ville moyenne du désert"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Tazuun",
          "x": 0.23222222222222222,
          "y": 0.8555555555555555,
          "w": 0.03777777777777778,
          "h": 0.03888888888888889,
          "child": "city-tazuun",
          "type": "Hameau du désert",
          "id": "p34",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Hameau du désert"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Zha’rim",
          "x": 0.31833333333333336,
          "y": 0.8731481481481481,
          "w": 0.03722222222222222,
          "h": 0.040740740740740744,
          "child": "city-zha-rim",
          "type": "Grande ville du désert",
          "id": "p35",
          "hidden": false,
          "description": "À l’entrée orientale de la région désertique.",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Grande ville du désert"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Qualasar",
          "x": 0.15555555555555556,
          "y": 0.9083333333333333,
          "w": 0.04555555555555556,
          "h": 0.05185185185185185,
          "child": "city-qualasar",
          "type": "Petite ville d’aventuriers",
          "id": "p36",
          "hidden": false,
          "description": "Un gouffre immense entouré d’une petite ville d’aventuriers, avec un chemin circulaire descendant vers un donjon invisible depuis la surface.",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Petite ville d’aventuriers"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Thalassyr",
          "x": 0.04,
          "y": 0.9444444444444444,
          "w": 0.04833333333333333,
          "h": 0.07685185185185185,
          "child": "city-thalassyr",
          "type": "Cité antique flottante",
          "id": "p37",
          "hidden": false,
          "description": "Une immense cité antique flottante, à dominante dorée, avec un accès sous l’eau.",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Cité antique flottante"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Valdrakar",
          "x": 0.9255555555555556,
          "y": 0.8537037037037037,
          "w": 0.07222222222222222,
          "h": 0.07407407407407407,
          "child": "capital-valdrakar",
          "type": "Capitale de l’île volcanique",
          "id": "p38",
          "hidden": false,
          "description": "La capitale de l’île volcanique s’étend entre le volcan, les coulées de lave et les forges du magma.",
          "secret": "",
          "facts": [
            {
              "label": "Type",
              "value": "Capitale"
            }
          ],
          "hideLink": false
        }
      ]
    },
    "city": {
      "name": "Arathor",
      "image": "assets/arathor-v13.webp",
      "places": [
        {
          "name": "Grand Temple de l’Absolu",
          "x": 0.51953125,
          "y": 0.3203125,
          "w": 0.2994791666666667,
          "h": 0.322265625,
          "child": "temple",
          "type": "Ordre de l’Absolu",
          "id": "p0",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [
            {
              "label": "Ville",
              "value": "Arathor"
            },
            {
              "label": "Organisation",
              "value": "Ordre de l’Absolu"
            },
            {
              "label": "Plans",
              "value": "4 niveaux"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Palais royal",
          "x": 0.15755208333333334,
          "y": 0.248046875,
          "w": 0.22005208333333334,
          "h": 0.2685546875,
          "child": null,
          "type": "Bâtiment",
          "id": "p1",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [
            {
              "label": "Ville",
              "value": "Arathor"
            },
            {
              "label": "Type",
              "value": "Bâtiment"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Quartier des forges",
          "x": 0.8463541666666666,
          "y": 0.416015625,
          "w": 0.15364583333333334,
          "h": 0.224609375,
          "child": null,
          "type": "Quartier",
          "id": "p2",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [
            {
              "label": "Ville",
              "value": "Arathor"
            },
            {
              "label": "Type",
              "value": "Quartier"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Grand marché",
          "x": 0.703125,
          "y": 0.6279296875,
          "w": 0.16927083333333334,
          "h": 0.1611328125,
          "child": null,
          "type": "Marché",
          "id": "p3",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [
            {
              "label": "Ville",
              "value": "Arathor"
            },
            {
              "label": "Type",
              "value": "Marché"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Cimetière",
          "x": 0.1875,
          "y": 0.6328125,
          "w": 0.13020833333333334,
          "h": 0.166015625,
          "child": null,
          "type": "Lieu",
          "id": "p4",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [
            {
              "label": "Ville",
              "value": "Arathor"
            },
            {
              "label": "Type",
              "value": "Lieu"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Chantier naval",
          "x": 0.36328125,
          "y": 0.1630859375,
          "w": 0.15625,
          "h": 0.1220703125,
          "child": null,
          "type": "Bâtiment",
          "id": "p5",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [
            {
              "label": "Ville",
              "value": "Arathor"
            },
            {
              "label": "Type",
              "value": "Bâtiment"
            }
          ],
          "hideLink": false
        },
        {
          "name": "Port marchand",
          "x": 0.7389322916666666,
          "y": 0.1787109375,
          "w": 0.2604166666666667,
          "h": 0.1513671875,
          "child": null,
          "type": "Port",
          "id": "p6",
          "hidden": false,
          "description": "",
          "secret": "",
          "facts": [
            {
              "label": "Ville",
              "value": "Arathor"
            },
            {
              "label": "Type",
              "value": "Port"
            }
          ],
          "hideLink": false
        }
      ]
    },
    "octavalis": {
      "name": "Île d’Octavalis",
      "image": "assets/octavalis-v13.webp",
      "places": [
        {
          "name": "Octavalis — Capitale des Aventuriers",
          "x": 0.22786458333333334,
          "y": 0.658203125,
          "w": 0.1953125,
          "h": 0.205078125,
          "child": "capital-octavalis",
          "type": "Capitale des Aventuriers",
          "id": "p0",
          "hidden": false,
          "description": "Capitale octogonale composée de huit quartiers distincts, dirigée par les Grands Conseillers.",
          "secret": "",
          "facts": [
            {
              "label": "Gouvernance",
              "value": "Grands Conseillers"
            },
            {
              "label": "Siège",
              "value": "Chambre du Conseil"
            },
            {
              "label": "Quartiers",
              "value": "Commerce, Résidentiel, Culturel, Militaire, Scientifique, Religieux, Aventuriers et Politique"
            }
          ],
          "hideLink": false
        }
      ]
    },
    "capital-octavalis": {
      "name": "Octavalis — Capitale des Aventuriers",
      "image": "assets/capital-octavalis-v13.webp",
      "places": []
    },
    "temple": {
      "name": "Grand Temple de l’Absolu",
      "image": "assets/rdc.png",
      "levelName": "Rez-de-chaussée",
      "levels": [
        "temple-etage",
        "temple-sous-sol",
        "temple-crypte"
      ],
      "places": []
    },
    "temple-etage": {
      "name": "Premier étage",
      "image": "assets/etage.png",
      "places": []
    },
    "temple-sous-sol": {
      "name": "Sous-sol",
      "image": "assets/sous-sol.png",
      "places": []
    },
    "temple-crypte": {
      "name": "Crypte",
      "hidden": true,
      "image": "assets/crypte.png",
      "places": []
    }
  },
  "party": null,
  "trip": null,
  "terrain": {
    "cells": [],
    "costs": []
  }
};
