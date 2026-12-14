/**
 * Sessions 31–33 d'«El final infinit» (03/04/2026 – 15/05/2026): els nomorts del camí, el monstre alat
 * dels Caçadors del Ferro i l'arribada a Yrrossa.
 * Resums escrits amb paraules pròpies; el dia in-game, al començament (F2b fora).
 */
import type { SessioSeed } from './tipus';

export const SESSIONS_31_33: readonly SessioSeed[] = [
  {
    number: 31,
    date: '2026-04-03',
    title: 'Nomorts a l\'alba',
    summary:
      "Dia 17 · 20 de Misuthar, any 837. Un grup de nomorts lents, liderat per un ésser àgil de mans afilades, ataca el campament de matinada i agafa Athenea i Altair sense armadura. Moka avisa que són vulnerables a la llum i al foc: es concentren en el líder i cremen els cossos perquè no tornin a aixecar-se. Seguint cap a Zadash, busquen una altra de les creus del mapa de Rivendoll i deixen Parmiggiana i Swati a la vora d'un bosc. Bitsy hi descobreix un monstre alat que ha convertit la clariana en el seu cau de caça. Athenea fa d'esquer, una xarxa improvisada no l'aguanta prou, però entre tots l'abaten. Mentre l'esquarteren, senten unes veus queixant-se que algú els ha pres la recompensa.",
    status: 'played',
    encounters: [
      {
        title: 'L\'atac de matinada',
        type: 'combat',
        description:
          "Nomorts lents i un líder de mans afilades sorprenen el campament. Concentren els cops en el líder i cremen els caiguts, que es desfan en pols.",
        location: null,
        participants: ['parmiggiana', 'swati'],
      },
      {
        title: 'El monstre alat del bosc',
        type: 'combat',
        description:
          "En una clariana plena d'ossos, Athenea fa d'esquer per atreure una criatura alada. La xarxa improvisada no la reté, però l'atac conjunt l'acaba abatent.",
        location: null,
        participants: ['bitsy'],
      },
    ],
  },
  {
    number: 32,
    date: '2026-04-17',
    title: 'Els Caçadors del Ferro',
    summary:
      "Dia 17 · 20 de Misuthar, any 837. Arriben uns mercenaris que es fan dir els Caçadors del Ferro i reclamen el cos del monstre: diuen que la feina era seva. No volen negociar i, quan Kala intenta calmar els ànims amb màgia, els que s'amagaven fora de vista ataquen. L'encanteri funciona sobre el cap i el grup fuig amb el cap de la criatura, però el ranger ha marcat Altair. Decideixen deixar el cap penjat d'un arbre amb un missatge amistós i allunyar-se dels camins, amb Parmiggiana, Swati i els cavalls, fins a una coveta on fer nit. A la primera guàrdia, Kala veu en la foscor el cap de la criatura a terra, al seu costat.",
    status: 'played',
    encounters: [
      {
        title: 'La presa dels Caçadors',
        type: 'combat',
        description:
          "Els Caçadors del Ferro reclamen la presa amb males maneres. L'encanteri de Kala desencadena un atac des de l'ombra; el grup, cansat, fuig amb el cap del monstre.",
        location: null,
        participants: ['cacadors_ferro'],
      },
      {
        title: 'Un cap a la porta de la cova',
        type: 'discovery',
        description:
          "Deixen el cap en un arbre amb un missatge de pau i s'amaguen en una cova. A la nit, el cap apareix a terra, davant de Kala.",
        location: null,
        participants: ['cacadors_ferro', 'parmiggiana', 'swati'],
      },
    ],
  },
  {
    number: 33,
    date: '2026-05-15',
    title: 'Arribada a Yrrossa',
    summary:
      "Dia 18 · 21 de Misuthar, any 837. Els Caçadors no ataquen, i ho prenen com un bon senyal; Viscosín es menja les restes del cap. Seguint el camí principal cap a Zadash arriben a Yrrossa, un poble humil on miren Moka amb respecte. Al Descans del Viatger, Joseph els explica que pateixen atacs de nomorts i que fa catorze dies va desaparèixer una família; Moka fa de monja de Pelor i Altair interroga Gunter, l'únic testimoni. No poden pagar: ja van contractar el bruixot Geraz, que va desaparèixer, i en tenen l'aprenent, Lenin, retingut. Lenin intenta escapar i l'acaben estabornint, però sembla honest. Altair detecta nomorts al nord, on hi ha una creu del mapa. L'endemà, Parmiggiana i Swati es queden a la taverna i el grup troba al bosc una cripta amb un cercle de menhirs; a la posta de sol, sona alguna cosa darrere la porta.",
    status: 'played',
    encounters: [
      {
        title: 'Els veïns d\'Yrrossa',
        type: 'social',
        description:
          "A la taverna, Joseph demana ajuda contra els nomorts i Gunter explica l'atac que va veure. No tenen diners: ja van pagar un bruixot que mai no va tornar.",
        location: 'descans_viatger',
        participants: ['joseph', 'gunter', 'geraz'],
      },
      {
        title: 'L\'aprenent retingut',
        type: 'social',
        description:
          "Lenin porta deu dies vigilat per una veïna que fa ganxet. Intenta fugir i agafar la daga de Moka, i l'acaben estabornint, però sembla que diu la veritat sobre el seu mestre.",
        location: 'yrrossa',
        participants: ['lenin', 'geraz'],
      },
      {
        title: 'La cripta dels menhirs',
        type: 'exploration',
        description:
          "Guiats per Bitsy, troben al nord una cripta amb un cercle de menhirs a la porta. Kala examina la llibreta de Malva, que té una il·lusió i una trampa, i en fer-se fosc sorgeixen sorolls de dins.",
        location: 'cripta_menhirs',
        participants: ['bitsy'],
      },
    ],
  },
];
