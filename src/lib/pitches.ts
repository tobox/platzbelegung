/**
 * Spielfelder für die Karte. Umrisse aus OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL),
 * als Rechteck angenähert; Hälfte 1 = Norden, Hälfte 2 = Süden.
 */
export type LatLng = [number, number];
export interface Pitch {
  key: string;
  short: string;
  /** Name des Platzes in der App (fields.name) */
  field: string;
  name: string;
  surface: "Kunstrasen" | "Rasen" | "Halle";
  /** offizielle Spielstätte im DFBnet / fussball.de */
  dfb: string | null;
  address: string;
  venue: "Weiherhaus" | "Berliner Ring" | "Hallen";
  small: boolean;
  /** Maße in m: gemessene Spielfeldgröße (Linien) oder, ohne sizeMeasured, ungefähre Fläche aus der Karte */
  size: [number, number] | null;
  sizeMeasured?: boolean;
  outline: LatLng[];
  halves: [LatLng[], LatLng[]] | null;
  /** Beschriftung der Hälften, Standard „1 Nord, 2 Süd“ */
  halvesText?: string;
}

export const PITCHES: Pitch[] = [
  {
    "key": "stadion",
    "short": "Stadion",
    "field": "Stadion",
    "name": "Stadion (Rasen)",
    "surface": "Rasen",
    "dfb": "RP Bensheim (Weiherhaus)",
    "address": "Dammstr. 123, 64625 Bensheim",
    "venue": "Weiherhaus",
    "small": false,
    "size": [
      66,
      100
    ],
    "sizeMeasured": true,
    "outline": [
      [
        49.6919713,
        8.6134684
      ],
      [
        49.6920426,
        8.6144656
      ],
      [
        49.6930145,
        8.6142995
      ],
      [
        49.6929432,
        8.6133023
      ]
    ],
    "halves": [
      [
        [
          49.6924573,
          8.6133854
        ],
        [
          49.6925285,
          8.6143826
        ],
        [
          49.6930145,
          8.6142995
        ],
        [
          49.6929432,
          8.6133023
        ]
      ],
      [
        [
          49.6919713,
          8.6134684
        ],
        [
          49.6920426,
          8.6144656
        ],
        [
          49.6925285,
          8.6143826
        ],
        [
          49.6924573,
          8.6133854
        ]
      ]
    ]
  },
  {
    "key": "kr1",
    "short": "KR1",
    "field": "Kunstrasen FC 07 (KR1)",
    "name": "Kunstrasen FC 07 (KR1)",
    "surface": "Kunstrasen",
    "dfb": "KR1 Bensheim (Weiherhaus)",
    "address": "Dammstr. 123, 64625 Bensheim",
    "venue": "Weiherhaus",
    "small": false,
    "size": [
      90,
      60
    ],
    "sizeMeasured": true,
    "outline": [
      [
        49.6929484,
        8.6118687
      ],
      [
        49.6921151,
        8.6120182
      ],
      [
        49.6921806,
        8.6128908
      ],
      [
        49.6930139,
        8.6127413
      ]
    ],
    "halves": [
      [
        [
          49.6929484,
          8.6118687
        ],
        [
          49.6925318,
          8.6119435
        ],
        [
          49.6925972,
          8.612816
        ],
        [
          49.6930139,
          8.6127413
        ]
      ],
      [
        [
          49.6925318,
          8.6119435
        ],
        [
          49.6921151,
          8.6120182
        ],
        [
          49.6921806,
          8.6128908
        ],
        [
          49.6925972,
          8.612816
        ]
      ]
    ]
  },
  {
    "key": "kr2",
    "short": "KR2",
    "field": "Kunstrasen TSV (KR2)",
    "name": "Kunstrasen TSV (KR2)",
    "surface": "Kunstrasen",
    "dfb": "KR2 Bensheim (Weiherhaus)",
    "address": "Saarstr. 56, 64625 Bensheim",
    "venue": "Weiherhaus",
    "small": false,
    "size": [
      90,
      60
    ],
    "sizeMeasured": true,
    "outline": [
      [
        49.6931918,
        8.6118793
      ],
      [
        49.6940282,
        8.6117274
      ],
      [
        49.6939619,
        8.610855
      ],
      [
        49.6931255,
        8.6110069
      ]
    ],
    "halves": [
      [
        [
          49.69361,
          8.6118033
        ],
        [
          49.6940282,
          8.6117274
        ],
        [
          49.6939619,
          8.610855
        ],
        [
          49.6935437,
          8.610931
        ]
      ],
      [
        [
          49.6931918,
          8.6118793
        ],
        [
          49.69361,
          8.6118033
        ],
        [
          49.6935437,
          8.610931
        ],
        [
          49.6931255,
          8.6110069
        ]
      ]
    ]
  },
  {
    "key": "f5kr",
    "short": "KSF TSV",
    "field": "Kleinspielfeld TSV (F5KR)",
    "name": "Kleinspielfeld TSV (F5KR)",
    "surface": "Kunstrasen",
    "dfb": "F5KR Bensheim (Weiherhaus)",
    "address": "Saarstr. 56, 64625 Bensheim",
    "venue": "Weiherhaus",
    "small": true,
    "size": [
      30,
      40
    ],
    "sizeMeasured": true,
    "outline": [
      [
        49.6930787,
        8.6104129
      ],
      [
        49.6931229,
        8.6109072
      ],
      [
        49.6935203,
        8.6108223
      ],
      [
        49.6934761,
        8.610328
      ]
    ],
    "halves": null
  },
  {
    "key": "ksf-fc07",
    "short": "KSF 07",
    "field": "Kleinspielfeld FC07",
    "name": "Kleinspielfeld FC 07",
    "surface": "Kunstrasen",
    "dfb": null,
    "address": "Dammstr. 123, 64625 Bensheim",
    "venue": "Weiherhaus",
    "small": true,
    "size": [
      50,
      28
    ],
    "sizeMeasured": true,
    "outline": [
      [
        49.692521,
        8.6117253
      ],
      [
        49.6929844,
        8.6116483
      ],
      [
        49.6929533,
        8.6112009
      ],
      [
        49.6924899,
        8.6112779
      ]
    ],
    "halves": null
  },
  {
    "key": "uebungswiese",
    "short": "Übungswiese",
    "field": "Übungswiese",
    "name": "Übungswiese",
    "surface": "Rasen",
    "dfb": null,
    "address": "Saarstr. 56, 64625 Bensheim",
    "venue": "Weiherhaus",
    "small": false,
    "size": [
      111,
      131
    ],
    "outline": [
      [
        49.6934704,
        8.6126258
      ],
      [
        49.693781,
        8.614094
      ],
      [
        49.6949029,
        8.6135267
      ],
      [
        49.6945922,
        8.6120585
      ]
    ],
    "halves": [
      [
        [
          49.6940313,
          8.6123422
        ],
        [
          49.6943419,
          8.6138104
        ],
        [
          49.6949029,
          8.6135267
        ],
        [
          49.6945922,
          8.6120585
        ]
      ],
      [
        [
          49.6934704,
          8.6126258
        ],
        [
          49.693781,
          8.614094
        ],
        [
          49.6943419,
          8.6138104
        ],
        [
          49.6940313,
          8.6123422
        ]
      ]
    ]
  },
  {
    "key": "italia",
    "short": "Italia",
    "field": "Kunstrasen Italia",
    "name": "Kunstrasen FC Italia",
    "surface": "Kunstrasen",
    "dfb": "KR Bensheim (Italia)",
    "address": "Berliner Ring 116, 64625 Bensheim",
    "venue": "Berliner Ring",
    "small": false,
    "size": [
      60,
      90
    ],
    "sizeMeasured": true,
    "outline": [
      [
        49.6916065,
        8.6082541
      ],
      [
        49.6918167,
        8.6074248
      ],
      [
        49.6910203,
        8.6069425
      ],
      [
        49.6908101,
        8.6077718
      ]
    ],
    "halves": [
      [
        [
          49.6916065,
          8.6082541
        ],
        [
          49.6918167,
          8.6074248
        ],
        [
          49.6914185,
          8.6071836
        ],
        [
          49.6912083,
          8.6080129
        ]
      ],
      [
        [
          49.6912083,
          8.6080129
        ],
        [
          49.6914185,
          8.6071836
        ],
        [
          49.6910203,
          8.6069425
        ],
        [
          49.6908101,
          8.6077718
        ]
      ]
    ]
  },
  {
    "key": "fsg",
    "short": "FSG",
    "field": "Kunstrasen FSG (Berliner Ring)",
    "name": "Kunstrasen FSG",
    "surface": "Kunstrasen",
    "dfb": "KR Bensheim (Berliner Ring)",
    "address": "Berliner Ring 114, 64625 Bensheim",
    "venue": "Berliner Ring",
    "small": false,
    "size": [
      105,
      68
    ],
    "sizeMeasured": true,
    "outline": [
      [
        49.6904062,
        8.6071657
      ],
      [
        49.689443,
        8.6065884
      ],
      [
        49.6892153,
        8.607496
      ],
      [
        49.6901785,
        8.6080733
      ]
    ],
    "halves": [
      [
        [
          49.6904062,
          8.6071657
        ],
        [
          49.6899246,
          8.606877
        ],
        [
          49.6896969,
          8.6077846
        ],
        [
          49.6901785,
          8.6080733
        ]
      ],
      [
        [
          49.6899246,
          8.606877
        ],
        [
          49.689443,
          8.6065884
        ],
        [
          49.6892153,
          8.607496
        ],
        [
          49.6896969,
          8.6077846
        ]
      ]
    ]
  },
  {
    "key": "fsg_rasen",
    "short": "FSG RP1",
    "field": "Rasen FSG (RP1)",
    "name": "Rasen FSG (RP1)",
    "surface": "Rasen",
    "dfb": "RP1 Bensheim (Berliner Ring)",
    "address": "Berliner Ring 114, 64625 Bensheim",
    "venue": "Berliner Ring",
    "small": false,
    "size": [
      105,
      68
    ],
    "sizeMeasured": true,
    "outline": [
      [
        49.6910639,
        8.6058308
      ],
      [
        49.6908292,
        8.6067683
      ],
      [
        49.6898514,
        8.6061834
      ],
      [
        49.690086,
        8.6052459
      ]
    ],
    "halves": [
      [
        [
          49.6910639,
          8.6058308
        ],
        [
          49.6908292,
          8.6067683
        ],
        [
          49.6903403,
          8.6064759
        ],
        [
          49.6905749,
          8.6055383
        ]
      ],
      [
        [
          49.6905749,
          8.6055383
        ],
        [
          49.6903403,
          8.6064759
        ],
        [
          49.6898514,
          8.6061834
        ],
        [
          49.690086,
          8.6052459
        ]
      ]
    ]
  },
  {
    "key": "fsg_training",
    "short": "FSG TR",
    "field": "Trainingsrasen FSG",
    "name": "Trainingsrasen FSG",
    "surface": "Rasen",
    "dfb": null,
    "address": "Berliner Ring 114, 64625 Bensheim",
    "venue": "Berliner Ring",
    "small": false,
    "size": [
      105,
      55
    ],
    "sizeMeasured": true,
    "outline": [
      [
        49.6900509,
        8.6052299
      ],
      [
        49.6897035,
        8.6065713
      ],
      [
        49.6892251,
        8.6062752
      ],
      [
        49.6895725,
        8.6049338
      ]
    ],
    "halvesText": "1 links, 2 rechts",
    "halves": [
      [[49.6900509, 8.6052299], [49.6898772, 8.6059006], [49.6893988, 8.6056045], [49.6895725, 8.6049338]],
      [[49.6898772, 8.6059006], [49.6897035, 8.6065713], [49.6892251, 8.6062752], [49.6893988, 8.6056045]]
    ]
  }
];
