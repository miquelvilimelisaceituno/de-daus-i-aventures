/**
 * Sessions 1–10 d'«El final infinit» (19/07/2024 – 20/12/2024).
 * Resums escrits amb paraules pròpies; el dia in-game, al començament (F2b fora).
 */
import type { SessioSeed } from './tipus';

export const SESSIONS_01_10: readonly SessioSeed[] = [
  {
    number: 1,
    date: '2024-07-19',
    title: 'Despertar a la presó',
    summary:
      "Dia 1 · 4 de Misuthar, any 837. Moka somia un desert fosc ple d'armadures buides, on una veu li demana que torni. Es desperta en una cel·la, igual que Malva, Altair i Athenea, i cap dels quatre recorda per què hi és. Enganyen un guàrdia poc espavilat per quedar-se les claus i reben la visita d'una «capitana» vestida de negre que els examina un per un. Quan esclata una batalla a l'entrada, fugen i topen amb la capitana lluitant contra un soldat drow per un dodecaedre que sura sobre un pedestal. Ajuden el drow i la capitana fuig, però abans llança una bola de foc que deixa tres d'ells inconscients.",
    status: 'played',
    encounters: [
      {
        title: 'El somni del desert',
        type: 'discovery',
        description:
          "Moka camina per un desert fosc ple d'armadures i armes rovellades. Una veu cruel li demana que torni als seus braços, i un punt negre amb forma geomètrica l'absorbeix just abans que es desperti.",
        location: null,
        participants: ['veu_desert'],
      },
      {
        title: 'Les claus del guàrdia',
        type: 'social',
        description:
          "Moka i Malva enganyen el guàrdia per robar-li les claus. La capitana passa per les cel·les, els insulta i els observa amb atenció, com si busqués alguna cosa en cadascun.",
        location: 'preso_secreta',
        participants: ['capitana'],
      },
      {
        title: 'La batalla del dodecaedre',
        type: 'combat',
        description:
          "En una sala de càpsules metàl·liques, un soldat drow i la capitana lluiten pel dodecaedre. El grup, amb armes improvisades, es posa al costat del drow; la capitana fuig deixant anar una bola de foc.",
        location: 'preso_secreta',
        participants: ['capitana', 'soldat_drow'],
      },
    ],
  },
  {
    number: 2,
    date: '2024-08-16',
    title: 'Fugida cap a Rivendoll',
    summary:
      "Dia 1 · 4 de Misuthar, any 837. Malva reanima els companys amb la seva música mentre el soldat drow recupera el dodecaedre, els dona les gràcies i desapareix. A l'habitació de la capitana troben les seves armes, pocions, pergamins, un feix de cartes i un diari en blanc que sembla màgic. Fugen per un túnel fins a una cova on hi ha un cuc porpra gegant lligat, i surten a la muntanya al capvespre. Aquella nit Altair i Athenea expliquen que són devas caiguts, antics soldats de Pelor. L'endemà baixen a la vall i arriben a Rivendoll, on Timaeus els acull a l'Ovella Beguda a canvi que ajudin el poble.",
    status: 'played',
    encounters: [
      {
        title: 'El botí de la capitana',
        type: 'discovery',
        description:
          "Al bagul màgic de la capitana hi ha les armes del grup, cinc pocions, tres pergamins i unes cartes. Als cadàvers dels drow troben monedes amb una elfa coronada i un dodecaedre entrellaçat amb el símbol de l'infinit.",
        location: 'preso_secreta',
        participants: ['soldat_drow'],
      },
      {
        title: 'El cuc porpra encadenat',
        type: 'exploration',
        description:
          "Després d'hores de túnel, arriben a una cova amb un cuc porpra gegant, cuirassat i lligat amb cordes. Moka se n'emporta un tros de carn per tastar-la.",
        location: 'cova_cuc',
        participants: [],
      },
      {
        title: "Arribada a l'Ovella Beguda",
        type: 'social',
        description:
          "Timaeus, taverner i alcalde, els ofereix llit i menjar a canvi d'ajudar el poble. Mentre sopen van arribant els vilatans: un nan begut, un vell que escup en veure Malva, una adolescent amb dos nens, una nana gran i, finalment, la petita Catalina, amb els camals molls.",
        location: 'ovella_beguda',
        participants: ['timaeus', 'guerad', 'tiborc', 'ceren', 'miya', 'catalina'],
      },
    ],
  },
  {
    number: 3,
    date: '2024-08-30',
    title: 'Les ovelles perdudes',
    summary:
      "Dia 2 · 5 de Misuthar, any 837. Malva toca una melodia trista per acabar la vetllada. L'endemà acorden la paga amb Timaeus, sense passar pel Gremi d'Aventurers, i li diuen que tots es diuen Laura. El problema són les ovelles: de quaranta en queden trenta, i el poble, ple de gent gran, està dividit entre les famílies Pravin, Atchison i Nikodemos. A casa dels Pravin, Sènia defensa el vell Tiborc. Seguint el rastre per les pastures, al vespre troben unes quantes ovelles i, enmig, una criatura amb roba de pastor que es desperta i els crida.",
    status: 'played',
    encounters: [
      {
        title: "L'encàrrec de Timaeus",
        type: 'social',
        description:
          "Timaeus no es creu del tot que no siguin del Gremi, però accepta pagar-los directament. Els explica les tensions entre les tres famílies del poble.",
        location: 'ovella_beguda',
        participants: ['timaeus'],
      },
      {
        title: 'A casa dels Pravin',
        type: 'social',
        description:
          'Ceren cuida Sènia, que agafa la mà de Moka i parla pels descosits. Demana que no culpin Tiborc: des que els fills van marxar no és el mateix.',
        location: 'rivendoll',
        participants: ['senia', 'ceren'],
      },
      {
        title: 'El rastre de les ovelles',
        type: 'exploration',
        description:
          'Troben petjades de persona i d\'una criatura bípeda amb urpes. Al final del rastre, en una clariana, un kobold dorm entre vuit ovelles.',
        location: 'muntanyes_sirios',
        participants: ['ovino'],
      },
    ],
  },
  {
    number: 4,
    date: '2024-09-14',
    title: 'Ovino i els llops',
    summary:
      "Dia 3 · 6 de Misuthar, any 837. Catalina arriba a temps d'evitar la baralla: el kobold, a qui ella anomena Ovino, cuida les ovelles que s'escapen i aprèn comú amb ella. Ovino parla d'una «bèstia» que es va menjar la seva tribu, i el grup promet derrotar-la si ell deixa les ovelles. De camí a l'amagatall, en un congost, els ataca una manada de llops que salivegen. Cada llop que cau s'aixeca més deformat, amb cadenes fantasmals al coll i murmuris en infernal que Athenea entén: «gana» i «amo».",
    status: 'played',
    encounters: [
      {
        title: 'Ovino, el pastor kobold',
        type: 'social',
        description:
          "Catalina explica com va trobar Ovino i demana ajuda: al poble l'apedregarien i sol no sobreviurà. Es pacta que derrotaran la Bèstia.",
        location: 'muntanyes_sirios',
        participants: ['ovino', 'catalina'],
      },
      {
        title: 'Els llops que no moren',
        type: 'combat',
        description:
          "La manada els ataca en un congost. Moka fa servir un poder que surt de les seves mans embenades i Altair lluita amb una fúria especial, però els llops es tornen a aixecar cada cop més monstruosos.",
        location: 'muntanyes_sirios',
        participants: ['ovino', 'catalina'],
      },
    ],
  },
  {
    number: 5,
    date: '2024-09-27',
    title: "La cova d'Ovino",
    summary:
      "Dia 3 · 6 de Misuthar, any 837. La batalla s'allarga i Athenea, Moka i Malva cauen inconscients, però els llops acaben vençuts; en morir o fugir recuperen la forma de llop normal. Arriben a la cova d'Ovino, antic amagatall de la seva tribu, encara amb les restes de la matança. Veient com Ovino ha defensat Catalina i les ovelles, Altair el nomena cavaller. Ja al Dia 4 (7 de Misuthar, el Dia dels Reptes), durant la guàrdia, Athenea es veu arrossegada pels records incomplets de la seva caiguda.",
    status: 'played',
    encounters: [
      {
        title: 'La fi de la manada',
        type: 'combat',
        description:
          "Amb mig grup a terra, la major part de les ovelles s'escapen i els llops cauen un a un. Els que fugen perden els trets demoníacs.",
        location: 'muntanyes_sirios',
        participants: ['ovino', 'catalina'],
      },
      {
        title: 'Sir Ovino',
        type: 'social',
        description:
          "A la cova de la seva antiga tribu, cansats però contents, Altair nomena Ovino cavaller.",
        location: 'cova_ovino',
        participants: ['ovino', 'catalina'],
      },
      {
        title: "Els records d'Athenea",
        type: 'discovery',
        description:
          "Durant la guàrdia, Athenea reviu fragments de la seva caiguda i un poder ardent li bull a dins. Aconsegueix calmar-se sense que ningú se n'adoni.",
        location: 'cova_ovino',
        participants: [],
      },
    ],
  },
  {
    number: 6,
    date: '2024-10-06',
    title: "La balada d'Ovino",
    summary:
      "Dia 4 · 7 de Misuthar, any 837. Tornen a Rivendoll amb Catalina i les ovelles. Mentre Malva convenç Timaeus de reunir el poble, Moka llegeix les cartes de la presó: un soldat de la Marca explica a les seves mares que els manava una tal capitana «Orintia» i que vigilaven presumptes espies de la Dinastia. El diari en blanc amaga dos encanteris lligats, un d'evocació i un d'il·lusió. Malva presenta Ovino amb una balada; Tiborc protesta fins que Sènia el fa callar, i la vetllada acaba en festa. Sènia augmenta la recompensa i els envia a la ferreria de Miya, on Guerad accepta acompanyar-los. Un carruatge s'acosta al poble.",
    status: 'played',
    encounters: [
      {
        title: 'Les cartes de la presó',
        type: 'discovery',
        description:
          "Una carta d'un soldat jove parla de la capitana «Orintia», d'un teletransport fins a la cova i de presoners que serien espies de la Dinastia. Un Detect Magic revela els dos encanteris del diari.",
        location: 'ovella_beguda',
        participants: [],
      },
      {
        title: "La presentació d'Ovino",
        type: 'social',
        description:
          "Malva canta la història d'Ovino, Altair i Athenea obren la porta i el kobold entra muntat en una cabra. Sènia imposa silenci, escolta tota la història i ofereix 600 peces d'or per acabar amb la Bèstia.",
        location: 'ovella_beguda',
        participants: ['ovino', 'timaeus', 'tiborc', 'senia', 'catalina'],
      },
      {
        title: 'La ferreria de Miya',
        type: 'social',
        description:
          "Miya reforça l'armadura del grup mentre flirteja amb Malva. Desperten Guerad, que accepta acompanyar-los sense gaire convenciment.",
        location: 'rivendoll',
        participants: ['miya', 'guerad'],
      },
    ],
  },
  {
    number: 7,
    date: '2024-11-10',
    title: 'La Bèstia',
    summary:
      "Dia 4 · 7 de Misuthar, any 837. Del carruatge baixen Teo i una semielfa que es presenta com a Kalathra (Kala) i que reconeix Malva com a «Felstar». Abans que Malva pugui preguntar-li res, un udol travessa la vall i la Bèstia surt del bosc amb la manada. Els encanteris de Kala capgiren la batalla. Quan la Bèstia mossega Altair, hi reconeix sang d'àngel i s'hi abraona; a Altair li surten unes ales esquelètiques envoltades de foscor i lluiten en l'aire. Un raig de llum de Moka i un últim atac de Kala la tomben: se senten unes cadenes que es trenquen i els llops tornen a ser normals.",
    status: 'played',
    encounters: [
      {
        title: 'Kala i el nom de Felstar',
        type: 'social',
        description:
          "Teo torna a casa i la seva acompanyant, Kala, saluda Malva amb el nom de Felstar. Malva es queda glaçada.",
        location: 'rivendoll',
        participants: ['teo', 'ceren'],
      },
      {
        title: 'La Bèstia a les portes de Rivendoll',
        type: 'combat',
        description:
          "El poble es tanca a la taverna mentre el grup fa front a la Bèstia i als llops. La Bèstia s'obsessiona amb la sang d'Altair, que desplega unes ales fosques i hi lluita en l'aire fins que Moka i Kala la fan caure.",
        location: 'rivendoll',
        participants: ['bestia'],
      },
    ],
  },
  {
    number: 8,
    date: '2024-11-22',
    title: "Sang d'àngel",
    summary:
      "Dia 4 · 7 de Misuthar, any 837. De la ferida d'Altair brolla un líquid negre que l'engoleix en una esfera de foscor. A dins, una figura alada de rostre lluminós el posa a prova amb tres atacs; Altair la fereix, rebutja la seva ajuda i en surt amb una aura de fúria divina. Guerad decideix entrenar Ovino. Al cau de la Bèstia troben un tresor d'objectes màgics, pocions i pergamins. Llavors el llibre de Kala, avorrit, li treu la disfressa i revela que és drow. Moka entra en pànic i l'ataca amb una daga d'energia malèfica fins que es calma, plena d'ansietat. Altair fa un funeral per les víctimes de la Bèstia i tornen a Rivendoll ja de nit.",
    status: 'played',
    encounters: [
      {
        title: "La prova de l'esfera de foscor",
        type: 'combat',
        description:
          "Enmig d'un mar de flames, un guerrer d'ales blanques ataca Altair tres vegades amb paraules de càstig contra els caiguts. Altair el fereix amb el seu poder diví, rebutja la mà estesa i rep el mandat de volar.",
        location: 'rivendoll',
        participants: ['figura_alada'],
      },
      {
        title: 'El tresor del cau',
        type: 'discovery',
        description:
          "Entre ossos i esgarrapades hi ha un arc, una capa i bufanda, una bossa màgica, un anell, armadures, una ballesta, pocions i diversos pergamins. Kala els identifica; Ovino s'emporta un crani de llop com a trofeu.",
        location: 'cau_bestia',
        participants: ['ovino'],
      },
      {
        title: 'La daga de Moka',
        type: 'social',
        description:
          "Amaranth, a través del llibre, demana més drama i revela el llinatge drow de Kala. Moka crida que l'han trobat, l'ataca amb la daga i, quan es calma, l'amenaça que no se li acosti.",
        location: 'cau_bestia',
        participants: ['amaranth'],
      },
    ],
  },
  {
    number: 9,
    date: '2024-12-06',
    title: 'Una drow a la taverna',
    summary:
      "Dia 4 · 7 de Misuthar, any 837. Moka passa la nit al bosc mentre Malva organitza una festa per fer parlar Kala: ve de Rexxentrum i el llibre li serveix per parlar amb una amiga. Al Dia 5 (8 de Misuthar) Moka torna; després d'un segon interrogatori, fa les paus amb Kala treient-li la ressaca amb un encanteri. Descobreixen que la Felstar de Malva és humana i que la de Kala és idèntica a Malva. Sènia té una conversa llarga amb Moka sobre una ordre de sanadors. Decideixen anar a la Crida a l'Orgull: Timaeus els explica la política de la ciutat i els dona un plànol vell de les Planícies Zemnianes amb tres creus marcades.",
    status: 'played',
    encounters: [
      {
        title: 'Interrogatori amb vi',
        type: 'social',
        description:
          'Malva i el grup emborratxen Kala per esbrinar qui és. Moka acaba cedint i li fa un encanteri per passar la ressaca, a tall de disculpa.',
        location: 'ovella_beguda',
        participants: [],
      },
      {
        title: 'La conversa amb Sènia',
        type: 'social',
        description: "Sènia s'emporta Moka a casa i li parla d'una ordre de sanadors i del seu futur.",
        location: 'rivendoll',
        participants: ['senia'],
      },
      {
        title: 'El plànol de les tres creus',
        type: 'discovery',
        description:
          "Timaeus explica que la Crida és una ciutat nana dividida entre el Starosta Ghuldi Demosk i Úsula Estrellardent. D'un bagul d'objectes oblidats en surt un plànol de les Planícies Zemnianes amb tres creus dibuixades.",
        location: 'ovella_beguda',
        participants: ['timaeus'],
      },
    ],
  },
  {
    number: 10,
    date: '2024-12-20',
    title: 'Sense disfresses',
    summary:
      "Dia 5 · 8 de Misuthar, any 837. Dia de descans a Rivendoll: Moka tasta herbes del bosc, Athenea cuina amb Catalina i Malva aprèn cançons i la història de Grimgolir amb Guerad. A la nit tothom s'obre. Kala explica que Felstar la va reclutar per robar un llibre a Úsula i que la Guàrdia la va capturar. Malva explica que Felstar va ser la seva amant i que va desaparèixer el dia que la taverna on vivia es va cremar. Moka es treu el vel: és una goblin, la Dinastia la persegueix i l'Imperi l'executaria. Athenea parla del seu origen diví, i Altair aclareix que el seu jurament és de venjança, no de justícia. Al Dia 6 (9 de Misuthar) s'acomiaden i marxen amb Teo cap a la Crida; pel camí, un explorador de la Guàrdia de la Corona surt corrents davant seu.",
    status: 'played',
    encounters: [
      {
        title: 'Un dia a Rivendoll',
        type: 'social',
        description:
          "Guerad parla a Malva de Grimgolir, de la Guerra del Moll i d'Aravind Swati. Miya els recomana un encantador de la Crida per a l'armadura d'Altair.",
        location: 'rivendoll',
        participants: ['guerad', 'catalina', 'miya'],
      },
      {
        title: 'Moka es treu el vel',
        type: 'discovery',
        description:
          "Al bosc, Moka mostra que és una goblin gran i espantada. Tothom l'accepta, i en aquell moment ella torna a veure la silueta del somni i sent una veu que li diu «busca'm».",
        location: 'rivendoll',
        participants: ['veu_desert'],
      },
      {
        title: "L'explorador de la Guàrdia",
        type: 'exploration',
        description:
          "Fent una parada pel camí, veuen una figura amb la roba de la Guàrdia de la Corona sortir d'uns matolls i córrer cap a la Crida.",
        location: 'planicies_zemnianes',
        participants: ['teo', 'guardia'],
      },
    ],
  },
];
