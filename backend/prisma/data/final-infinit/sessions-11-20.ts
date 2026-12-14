/**
 * Sessions 11–20 d'«El final infinit» (10/01/2025 – 27/06/2025): l'arribada a la Crida a l'Orgull,
 * la biblioteca de la butxaca dimensional, la infiltració a la fortalesa del Starosta i la caiguda d'Aral.
 * Resums escrits amb paraules pròpies; el dia in-game, al començament (F2b fora).
 */
import type { SessioSeed } from './tipus';

export const SESSIONS_11_20: readonly SessioSeed[] = [
  {
    number: 11,
    date: '2025-01-10',
    title: 'El control de la Guàrdia',
    summary:
      "Dia 6 · 9 de Misuthar, any 837. Kala adorm l'explorador de la Guàrdia i el grup li fa creure que s'ha ensopegat; ell corre a avisar el seu capità. Malva demana a Kala que la màgia del llibre li doni aparença humana, però Amaranth avisa que l'encanteri no durarà si no li ofereixen històries. Més endavant els espera el capità Su Manej amb un mag i soldats amagats: busquen una drow implicada en un robatori i, tot i alguna mentida que trontolla, els deixen passar. Arriben de nit a la Crida a l'Orgull, s'acomiaden de Teo i s'allotgen al Cuc Porpra amb una nova coartada: Moka és una pelegrina, Malva i Kala les seves deixebles, i Altair i Athenea la seva escorta. Al Dia 7 (10 de Misuthar) coneixen Parmiggiana i Sandra Savitri, mentre un pregoner culpa la Dinastia dels nens desapareguts i anuncia que Felderwin és atacada.",
    status: 'played',
    encounters: [
      {
        title: 'El control de Su Manej',
        type: 'social',
        description:
          "El capità de la Guàrdia de la Corona interroga el grup al camí, amb un mag al costat i soldats amagats als matolls. Diuen que busquen una drow que ha robat alguna cosa; deixen passar el grup, però no sembla un control qualsevol.",
        location: 'planicies_zemnianes',
        participants: ['su_manej', 'guardia'],
      },
      {
        title: 'Una nit al Cuc Porpra',
        type: 'exploration',
        description:
          "La Crida s'estén per quatre turons, amb la fortalesa del Starosta al nord. Teo se'n va al mercat de l'est i el grup paga massa per una habitació bruta a la taverna on potser va parar Felstar.",
        location: 'cuc_porpra_taverna',
        participants: ['teo'],
      },
      {
        title: 'El Color de la Màgia',
        type: 'social',
        description:
          "A la botiga de colors del turó oest els atén Parmiggiana, un autòmat encantador d'objectes. Troben la propietària, Sandra Savitri, al Gentil-Nan, on entren intimidant el personal, i comencen a negociar compres i millores.",
        location: 'color_magia',
        participants: ['parmiggiana', 'sandra'],
      },
    ],
  },
  {
    number: 12,
    date: '2025-01-24',
    title: 'La biblioteca de la butxaca',
    summary:
      "Dia 7 · 10 de Misuthar, any 837. Malva entra a la botiga reclamant els diners de la taverna i, amb el cop de porta, cau una esfera daurada que s'obre: Altair, Malva i Kala desapareixen i apareixen en una biblioteca sense portes, il·luminada per màgia i plena d'una signatura en forma d'«H». Quan Kala agafa un llibre, un murmuri creixent els comença a fer mal al cap. Els llibres de colors resulten ser mímics que s'han de vèncer i col·locar cadascun al seu faristol. Ho aconsegueixen a cops d'encanteris de son i de força bruta, s'obre un portal cap a un lloc que no veuen i una força els torna a la botiga, ferits i esgotats.",
    status: 'played',
    encounters: [
      {
        title: "L'esfera daurada",
        type: 'discovery',
        description:
          "Una esfera petita amb ranures fines cau d'un prestatge, s'obre en un esclat de llum i s'empassa els tres que eren més a prop.",
        location: 'color_magia',
        participants: ['sandra'],
      },
      {
        title: 'Els mímics dels faristols',
        type: 'combat',
        description:
          "Els llibres de colors s'enganxen als braços de qui els toca i el murmuri de la sala fa cada cop més mal. Cal deixar-los fora de combat i posar-los als faristols del mateix color abans que la migranya els tombi.",
        location: 'biblioteca_dimensional',
        participants: [],
      },
      {
        title: 'El portal de la biblioteca',
        type: 'discovery',
        description:
          "Amb l'últim llibre al seu lloc s'obre un portal a un costat de la sala, però abans que el puguin creuar una força els eleva i els retorna al Color de la Màgia.",
        location: 'biblioteca_dimensional',
        participants: [],
      },
    ],
  },
  {
    number: 13,
    date: '2025-02-07',
    title: 'El tracte del Cuc Porpra',
    summary:
      "Dia 7 · 10 de Misuthar, any 837. Sandra, avergonyida, explica que l'esfera és una butxaca dimensional amb més sales i els proposa un tracte: escortar Parmiggiana fins a Pumat Sol, a Zadash, a canvi d'una bossa de contenció, descomptes i llit a la botiga, perquè ella tanca per tornar a Felderwin. Moka negocia amb astúcia i compren una perla de poder, un anell de protecció i millores per a les armadures. Sandra els diu que Felstar és a les masmorres del Starosta i que potser l'executaran. Al Cuc Porpra, Altair fa callar un miner burleta i Malva es guanya la sala amb el violí, però quan pregunta per la rebel·lió tothom calla. Els rep Aral Rocacaiguda, un nan amb tatuatges dissimulats de la Miríada, que els ofereix diners si li tornen Swati, un gnom fugit als túnels de la seda.",
    status: 'played',
    encounters: [
      {
        title: 'El tracte amb Sandra',
        type: 'social',
        description:
          "Sandra els demana que portin Parmiggiana fins a Pumat Sol, a Zadash, i Moka n'arrenca una bossa de contenció, descomptes i allotjament. També els diu on és Felstar.",
        location: 'color_magia',
        participants: ['sandra', 'parmiggiana', 'pumat_sol'],
      },
      {
        title: 'El violí del Cuc Porpra',
        type: 'social',
        description:
          "Els miners del clan Estrellardent es riuen del grup en nan. Altair els fa callar amb quatre paraules i Malva repeteix la tonada del violinista amb més gràcia, fins que la pregunta per la rebel·lió glaça la taverna.",
        location: 'cuc_porpra_taverna',
        participants: ['clan_estrellardent'],
      },
      {
        title: "L'encàrrec d'Aral",
        type: 'social',
        description:
          "Darrere d'una cortina, Aral Rocacaiguda ofereix ajuda i una recompensa si li porten Swati, un gnom de les profunditats que se li ha escapat pels túnels de la seda. Diu que no coneix Felstar i no vol donar detalls fins que acceptin.",
        location: 'cuc_porpra_taverna',
        participants: ['aral', 'swati', 'miriada'],
      },
    ],
  },
  {
    number: 14,
    date: '2025-02-21',
    title: 'La proposta d\'Úsula',
    summary:
      "Nit 7 · 10 de Misuthar, any 837. Sandra els dona una carta de presentació per a Úsula. Malva i Kala intenten allargar l'encanteri d'Amaranth amb una escena de seducció amb Sandra que acaba en un desastre, i l'aparença humana de les dues desapareix. Al Dia 8 (11 de Misuthar) l'encanteri ha tornat: Amaranth no és fàcil de complaure. Giovanni els porta davant d'Úsula Estrellardent, a una mansió austera per fora i opulenta per dins. Úsula no sap qui és Swati i desconfia d'Aral, però els ofereix un tracte: si recuperen el llibre que la Guàrdia té a la fortalesa del Starosta, tindran accés a les granges subterrànies i una feina més, i cobraran més si descobreixen qui el va robar i per què. Accepten fer la infiltració aquella mateixa nit.",
    status: 'played',
    encounters: [
      {
        title: "L'encanteri d'Amaranth",
        type: 'social',
        description:
          "Per donar a la fada una història que valgui la pena, Malva i Kala improvisen una seducció amb Sandra que no se sosté per enlloc. Malva acaba ofesa, Kala perplexa i les dues sense la seva disfressa.",
        location: 'color_magia',
        participants: ['sandra', 'amaranth'],
      },
      {
        title: 'El tracte del llibre',
        type: 'social',
        description:
          "Úsula ofereix pagar si li tornen el seu llibre de mans del Starosta Ghuldi Demosk, menys si el destrueixen i un extra si descobreixen el lladre. Els promet màscares, roba fosca, un plànol de la fortalesa i una distracció a través d'Aral.",
        location: 'mansio_estrellardent',
        participants: ['usula', 'giovanni', 'ghuldi'],
      },
    ],
  },
  {
    number: 15,
    date: '2025-03-21',
    title: 'Els túnels de la fortalesa nana',
    summary:
      "Dia 8 · 11 de Misuthar, any 837. Giovanni els explica el camí: coves naturals, una antiga fortalesa nana abandonada i una paret tapiada que dona al pis de sota de la presó del Starosta. Els dona roba negra de seda de l'Orgull, una pedra de missatges per activar la distracció i un plànol de la torre; si en tres dies no en saben res, els donaran per morts. Entren a la cova cap a migdia i avancen a poc a poc. Es perden un parell de vegades, però així veuen a temps un cub gelatinós que barra el pas. El vencen, amb les seves cries, i de dins en treuen un martell de guerra i una daga màgics, al costat d'uns ossos de rata massa grossos. Arriben a un llac subterrani amb un mur que arrenca de l'aigua.",
    status: 'played',
    encounters: [
      {
        title: 'Les instruccions de Giovanni',
        type: 'social',
        description:
          "El majordom detalla els soldats, el mag i el capità que hi haurà a la fortalesa, i com fer servir la pedra de missatges per a la distracció: després d'enviar-la, cal esperar com a mínim una hora.",
        location: 'mansio_estrellardent',
        participants: ['giovanni'],
      },
      {
        title: 'El cub gelatinós',
        type: 'combat',
        description:
          "Un cub gelatinós i les seves cries barren el túnel. Dins del cos transparent hi suren un martell de guerra a dues mans i una daga, tots dos màgics.",
        location: 'fortalesa_nana',
        participants: [],
      },
      {
        title: 'El llac del mur',
        type: 'exploration',
        description:
          "La cova s'obre a un llac petit. Una mica més enllà, un mur construït toca l'aigua: és la frontera de la vella fortalesa nana.",
        location: 'fortalesa_nana',
        participants: [],
      },
    ],
  },
  {
    number: 16,
    date: '2025-04-14',
    title: "L'àngel de la cel·la",
    summary:
      "Nit 8 · 11 de Misuthar, any 837. Malva troba un pas sota l'aigua i s'avança sola per parlar amb Felstar abans que ningú. Fa un forat a la paret tapiada i, en una cel·la del pis de sota, troba Ofiur, un àngel caigut demacrat que la confon amb Felstar: li diu que aquesta va fugir fa tres dies mirant unes fulles de paper i que li va deixar un anell. Quan arriba la resta, Moka castiga Malva per haver-los posat en perill i Kala la renya. Ofiur reconeix Altair, el seu antic company d'armes, i els suplica que l'ajudin a recuperar l'espasa que li va prendre un nan; Athenea, en canvi, el desconcerta. Activen la distracció, obren les cel·les a patades i alliberen uns nans borratxos i Miliana, una semielfa pràctica que s'hi uneix a canvi d'una part del botí i mata el guàrdia de la presó amb una daga robada a Altair.",
    status: 'played',
    encounters: [
      {
        title: 'Malva arriba primer',
        type: 'exploration',
        description:
          "Gairebé nua, Malva neda sota el mur, troba una drecera per la fortalesa abandonada i obre un forat a la paret que separa les ruïnes de la presó.",
        location: 'fortalesa_nana',
        participants: [],
      },
      {
        title: 'Ofiur i l\'espasa perduda',
        type: 'social',
        description:
          "L'àngel caigut no sent la veu de Pelor des que un nan li va prendre l'espasa. Reconeix Altair i li demana ajuda, però mira Athenea com si no recordés qui és.",
        location: 'fortalesa_starosta',
        participants: ['ofiur', 'felstar'],
      },
      {
        title: 'Les cel·les obertes',
        type: 'combat',
        description:
          "Per crear confusió obren les cel·les: surten uns nans adormits i borratxos, i Miliana, que accepta ajudar-los i elimina el guàrdia de la presó davant l'horror del grup. Moka el manté amb vida.",
        location: 'fortalesa_starosta',
        participants: ['miliana', 'ofiur', 'guardia'],
      },
    ],
  },
  {
    number: 17,
    date: '2025-05-16',
    title: 'Infiltració a la torre',
    summary:
      "Nit 8 · 11 de Misuthar, any 837. Miliana, Malva i Kala s'avancen: deixen fora de combat el guàrdia del pati, inutilitzen la campana d'alarma i compten els soldats des de les finestres, mentre la resta bloqueja en silenci les portes dels dormitoris. Al menjador atreuen dos guàrdies amb un estrèpit de plats i, amb l'ajuda de Miliana, que ensenya a Kala com s'escanya bé algú, els deixen inconscients; Malva li talla un dit a un i el llança a l'olla, i Moka l'ha d'estabilitzar. Amb un numeret de fantasmes atrauen dos guàrdies més i en treuen una clau. A la torre redueixen el mag mentre dorm i Malva li canvia a Kala l'anell de Felstar per un de nou. Per la finestra veuen tornar els soldats de la distracció. A l'habitació del Starosta, la catifa, les espases i l'armadura cobren vida.",
    status: 'played',
    encounters: [
      {
        title: 'El pati en silenci',
        type: 'exploration',
        description:
          "Miliana neutralitza l'únic guàrdia del pati i l'amaguen entre uns arbustos. Malva i Kala, fent de castellers, desactiven la campana d'alarma.",
        location: 'fortalesa_starosta',
        participants: ['miliana', 'guardia'],
      },
      {
        title: 'Els fantasmes del menjador',
        type: 'combat',
        description:
          "Primer amb un soroll de plats i després amb estovalles, llums que fan pampallugues i gemecs, el grup atrau els guàrdies a una emboscada i els deixa fora de combat.",
        location: 'fortalesa_starosta',
        participants: ['miliana', 'guardia'],
      },
      {
        title: "L'habitació del mag",
        type: 'discovery',
        description:
          "Tapen la boca del mag abans que pugui fer cap encanteri. Malva escorcolla l'habitació i en treu monedes, una poció que sembla que porti foc a dins, un pergamí, un anell senzill i una javelina.",
        location: 'fortalesa_starosta',
        participants: [],
      },
    ],
  },
  {
    number: 18,
    date: '2025-05-30',
    title: 'El llibre de les pàgines arrencades',
    summary:
      "Nit 8 · 11 de Misuthar, any 837. Els objectes encantats de l'habitació del Starosta tomben Malva i Altair, però Moka els aixeca a temps; aprofitant la confusió, Miliana s'acomiada robant diners a Kala. Vencen l'armadura, les espases i la catifa i troben el llibre, un feix de cartes i un uniforme condecorat de la Marca Justiciera. Fugen per una porta lateral mig tapiada abans que el capità Su Manej els atrapi. Al Dia 9 (12 de Misuthar), a l'alba, arriben a casa d'Úsula i intenten saltar la tanca, sense gaire èxit; Giovanni els renya i els tanca en un magatzem, i ells es neguen a donar-li el llibre. És un recull de poemes i rondalles d'abans de l'Imperi de Corvus Ullblau, i li falten unes pàgines: al seu lloc hi ha una carta amb una flor negra. Ofiur recorda a Altair la seva promesa i li diu que no es refiï dels companys, ni d'Athenea.",
    status: 'played',
    encounters: [
      {
        title: "L'armadura del Starosta",
        type: 'combat',
        description:
          "La catifa, les espases penjades i l'armadura polida de l'habitació del Starosta ataquen el grup. Miliana aprofita el caos per marxar amb una part dels diners de Kala.",
        location: 'fortalesa_starosta',
        participants: ['miliana', 'ofiur', 'ghuldi'],
      },
      {
        title: 'La fugida de la fortalesa',
        type: 'exploration',
        description:
          "Amb la Guàrdia tornant de la distracció i els soldats dels dormitoris sortint, el grup escapa per una porta lateral i fa la volta a la ciutat per entrar pel barri ric.",
        location: 'fortalesa_starosta',
        participants: ['su_manej', 'guardia'],
      },
      {
        title: 'La flor negra',
        type: 'discovery',
        description:
          "Al magatzem d'Úsula, Kala devora el llibre de Corvus Ullblau. Hi falten pàgines i hi ha una carta amb una flor negra; Kala sospita que són les fulles que Felstar mirava quan va fugir.",
        location: 'mansio_estrellardent',
        participants: ['giovanni', 'corvus', 'felstar'],
      },
    ],
  },
  {
    number: 19,
    date: '2025-06-13',
    title: 'Aral al magatzem',
    summary:
      "Dia 9 · 12 de Misuthar, any 837. Aral irromp al magatzem amb una colla de sequaços i reclama el llibre. Sap més del que hauria de saber. El grup en treu que va ser ell qui va contractar Felstar per robar-lo, per diners, però no on és ni per què el vol tant. Quan treu l'espasa que va prendre a Ofiur, que diu haver guanyat en una aposta, esclata el combat. Athenea deixa fora de combat el mag i un sequaç, però el grup és superat en nombre i Aral, invisible, tomba Kala. Quan ataquen Moka, la iaia s'enfada i, en un cop combinat amb Altair, destrossa Aral.",
    status: 'played',
    encounters: [
      {
        title: 'Aral reclama el llibre',
        type: 'social',
        description:
          "Aral reconeix que va contractar Felstar per robar el llibre d'Úsula i deixa clar que se l'endurà per les bones o per les dolentes. Llavors ensenya l'espasa d'Ofiur.",
        location: 'mansio_estrellardent',
        participants: ['aral', 'ofiur', 'felstar'],
      },
      {
        title: 'La batalla del magatzem',
        type: 'combat',
        description:
          "Els sequaços d'Aral superen el grup en nombre i ell es fa invisible. Athenea tomba el mag, Kala cau inconscient i, quan Aral ataca Moka, ella i Altair el derroten amb un cop combinat.",
        location: 'mansio_estrellardent',
        participants: ['aral'],
      },
    ],
  },
  {
    number: 20,
    date: '2025-06-27',
    title: 'El contracte de Malva',
    summary:
      "Dia 9 · 12 de Misuthar, any 837. Els sequaços fugen i Moka manté Aral viu però inconscient. Ofiur rep l'espasa promesa i, en agafar-la, una bogeria el porta a atacar Athenea; el redueixen i el porten, amb Aral, a casa d'Úsula. A la nit del Dia 10 (13 de Misuthar), Altair interroga Ofiur a soles amb una poció de la veritat: l'àngel acusa Athenea de la caiguda del cel i amenaça de complir el mandat celestial costi el que costi, i Altair li talla el cap. Al Dia 11 (14 de Misuthar) Aral ho explica tot: Úsula li comprava armes, que fabricava per força Veta Swati, fugit als túnels de la seda, i va saber del llibre per Giovanni, ara desaparegut. Malva li fa signar un pacte que la fa mestressa de la seva veu. Úsula paga la recompensa i els ofereix una nova feina: acabar amb els atacs de les granges de cucs i trobar Swati.",
    status: 'played',
    encounters: [
      {
        title: "La bogeria d'Ofiur",
        type: 'combat',
        description:
          "Només de tocar l'espasa, Ofiur es gira contra Athenea. El grup el redueix i se l'emporta tancat en una caixa, amb Aral dins la bossa de contenció.",
        location: 'mansio_estrellardent',
        participants: ['ofiur', 'aral'],
      },
      {
        title: "L'interrogatori del jardí",
        type: 'social',
        description:
          "Mentre els altres dormen, Altair parla amb Ofiur en una caseta del jardí. L'àngel li diu traïdor a Pelor i culpa Athenea de la caiguda del cel; Altair l'executa i torna, pensatiu, a la seva habitació.",
        location: 'mansio_estrellardent',
        participants: ['ofiur'],
      },
      {
        title: 'Les confessions d\'Aral',
        type: 'discovery',
        description:
          "Aral explica el negoci d'armes amb Úsula, les granades de gas que Swati fabricava a la força i la traïció de Giovanni. Malva li fa signar un pacte, Úsula promet desterrar-lo sense fer-li mal i paga el llibre.",
        location: 'mansio_estrellardent',
        participants: ['aral', 'usula', 'swati', 'giovanni'],
      },
      {
        title: 'Una nova feina a les granges',
        type: 'social',
        description:
          "Úsula ofereix pagar per acabar amb els atacs a les granges de cucs i per trobar Swati, viu o mort, i nomenar-los Honrats del clan Estrellardent. Sobre les pàgines que falten, recorda un poema d'un temple o una cova al sud de Felderwin.",
        location: 'mansio_estrellardent',
        participants: ['usula', 'sandra', 'clan_estrellardent'],
      },
    ],
  },
];
