/**
 * Compendi d'«El final infinit»: PNJ, llocs i faccions, amb descripcions pròpies.
 * Els personatges jugadors (Moka, Malva, Altair, Athenea i Kala) no són entitats:
 * surten als resums. Secretes (🔒): la capitana, el soldat drow, la veu del desert,
 * la capella del Sotobscur i les dues faccions goblin. La resta, revelades.
 */
import type { EntitatSeed } from './tipus';

export const ENTITATS = {
  // ─── PNJ · Rivendoll ───────────────────────────────────────────────
  timaeus: {
    type: 'npc',
    name: 'Timaeus Leonas',
    description:
      "Taverner de l'Ovella Beguda i alcalde de Rivendoll. Alt, panxut, amb una cama de fusta i unes patilles que s'uneixen al bigoti. Acollidor, però més murri del que sembla: ni el millor carterista li pren l'arracada.",
    image: null,
    secret: false,
  },
  catalina: {
    type: 'npc',
    name: 'Catalina',
    description:
      "Nena de deu anys que ajuda a la taverna de Rivendoll. Va descobrir Ovino cuidant les ovelles perdudes, li ensenya a parlar comú i el defensa davant de tothom.",
    image: null,
    secret: false,
  },
  ovino: {
    type: 'npc',
    name: 'Ovino',
    description:
      "Kobold nerviós que parla dracònic i té devoció per les ovelles. És l'únic supervivent de la seva tribu, devorada per la Bèstia. Després de la batalla, Altair el va nomenar cavaller i el poble l'acceptà com un veí més.",
    image: 'ovino.jpg',
    secret: false,
  },
  guerad: {
    type: 'npc',
    name: 'Guerad Atchison',
    description:
      "Nan vell de Rivendoll, flautista desafinat i bevedor. Va ser un guerrer reconegut de Grimgolir; ara ensenya a lluitar a Ovino i coneix les cançons i la història de la seva terra.",
    image: null,
    secret: false,
  },
  miya: {
    type: 'npc',
    name: 'Miya Atchison',
    description:
      "Germana de Guerad i ferrera, sense títol oficial, de Rivendoll. Va reforçar les armadures del grup i té una debilitat per Malva.",
    image: null,
    secret: false,
  },
  tiborc: {
    type: 'npc',
    name: 'Tiborc Pravin',
    description:
      "Vell pastor de Rivendoll, malhumorat i molt orgullós de l'Imperi. Té els tres fills a l'exèrcit i no amaga el menyspreu pels tiefling.",
    image: null,
    secret: false,
  },
  senia: {
    type: 'npc',
    name: 'Sènia Pravin',
    description:
      "Anciana cega i malalta, però l'autoritat moral de Rivendoll. Va fer callar Tiborc perquè el poble acceptés Ovino i va parlar amb Moka d'una ordre de sanadors.",
    image: null,
    secret: false,
  },
  ceren: {
    type: 'npc',
    name: 'Ceren Nikodemos',
    description: 'Noia tímida de tretze anys que cuida Sènia i els seus dos germans petits.',
    image: null,
    secret: false,
  },
  teo: {
    type: 'npc',
    name: 'Teo Nikodemos',
    description:
      "Germà gran de Ceren. Porta la llana i la llet de Rivendoll a vendre a la Crida a l'Orgull, i hi va portar el grup amb el carro.",
    image: null,
    secret: false,
  },

  // ─── PNJ · La presó i els somnis ───────────────────────────────────
  capitana: {
    type: 'npc',
    name: 'Capitana «Orintia»',
    description:
      "Dona vestida de negre, amb uns ulls blau clar cruels i cicatrius fines que li pugen des dels dits. Manava la presó secreta on es van despertar els protagonistes sense tenir cap càrrec militar. Domina la màgia i va fugir després de llançar una bola de foc.",
    image: null,
    secret: true,
  },
  soldat_drow: {
    type: 'npc',
    name: 'El soldat drow del dodecaedre',
    description:
      "Elf fosc amb armadura quitinosa i un casc que li tapa la cara. Va assaltar la presó per endur-se un dodecaedre que surava sobre un pedestal; amb l'ajuda del grup va vèncer la capitana, va donar les gràcies i va desaparèixer.",
    image: 'soldat-drow.jpg',
    secret: true,
  },
  veu_desert: {
    type: 'npc',
    name: 'La veu del desert',
    description:
      "Una silueta femenina amb els cabells al vent que apareix als somnis de Moka, en un desert fosc ple d'armadures buides. Li xiuxiueja que torni amb ella.",
    image: null,
    secret: true,
  },

  // ─── PNJ · Monstres i visions ──────────────────────────────────────
  bestia: {
    type: 'npc',
    name: 'La Bèstia',
    description:
      "Llop gegantí i deformat, amb una mandíbula que es desencaixa i ales membranoses, que comandava una manada de llops demoníacs encadenats. En mossegar Altair va reconèixer el gust de la sang d'àngel.",
    image: 'bestia.jpg',
    secret: false,
  },
  figura_alada: {
    type: 'npc',
    name: 'La figura alada de la visió',
    description:
      "Guerrer d'armadura daurada i ales blanques, amb el rostre fet de llum, que va posar a prova Altair dins de l'esfera de foscor. Li va anunciar que el seu destí es revelaria al final del camí de la venjança.",
    image: null,
    secret: false,
  },
  solitari: {
    type: 'npc',
    name: 'El Solitari',
    description:
      "Criatura del Sotobscur amb arpons en lloc de braços, consumida per una tristesa profunda. Desitja companyia, però fa mal a tothom qui s'hi acosta. En morir es va desfer en un toll de líquid negre.",
    image: 'solitari.jpg',
    secret: false,
  },
  remi_mochi: {
    type: 'npc',
    name: 'Remi i Mochi',
    description:
      "Les dues rates mascota de Swati, convertides en una monstruositat de dos caps i quatre braços que carregava un dipòsit de gas verd. Comandaven milers de rates mutants.",
    image: null,
    secret: false,
  },
  vampira: {
    type: 'npc',
    name: 'La vampira de la cripta',
    description:
      "Dama elegant de somriure punxegut que aixecava nomorts a la cripta dels menhirs amb un dit necròtic. Moka la va rematar amb una estaca al seu taüt.",
    image: 'vampira.jpg',
    secret: false,
  },
  halfling_posseit: {
    type: 'npc',
    name: 'El halfling posseït',
    description:
      "Halfling encorbat, amb urpes i els ulls injectats de sang, que va atacar el grup pel camí. Per un instant va semblar tornar en si; Athenea el va calcinar sense voler.",
    image: null,
    secret: false,
  },

  // ─── PNJ · Fades ───────────────────────────────────────────────────
  amaranth: {
    type: 'npc',
    name: 'Amaranth',
    description:
      "Fada capritxosa que parla amb Kala a través del seu llibre. Li concedeix màgia d'il·lusió a canvi d'històries i de drama, i quan s'avorreix fa bromes pesades.",
    image: null,
    secret: false,
  },
  bitsy: {
    type: 'npc',
    name: 'Bitsy',
    description:
      "Aranyeta peluda de sis ulls, servent d'Amaranth, que acompanya Kala. Kala pot veure i sentir a través d'ella, però mentrestant es queda cega i sorda.",
    image: 'bitsy.jpg',
    secret: false,
  },

  // ─── PNJ · La Crida a l'Orgull ─────────────────────────────────────
  usula: {
    type: 'npc',
    name: 'Úsula Estrellardent',
    description:
      "Líder del clan Estrellardent i de la facció de la Crida que dubta de l'Imperi. Rica, astuta i protectora de la seva gent; va contractar els Desposseïts per recuperar el seu llibre i netejar les granges.",
    image: null,
    secret: false,
  },
  giovanni: {
    type: 'npc',
    name: 'Giovanni',
    description:
      "Majordom d'Úsula. Va guiar el grup fins a la fortalesa del Starosta, però era ell qui havia explicat a Aral l'existència del llibre prohibit. Va desaparèixer quan es va descobrir.",
    image: null,
    secret: false,
  },
  ghuldi: {
    type: 'npc',
    name: 'Ghuldi Demosk',
    description:
      "Starosta de la Crida: el governador imperial, humà, jove i ambiciós. Mana la Guàrdia de la Corona i el braç judicial de l'Imperi a la ciutat.",
    image: null,
    secret: false,
  },
  su_manej: {
    type: 'npc',
    name: 'Su Manej',
    description:
      'Capità de la Guàrdia de la Corona a la Crida, robust i segur de si mateix. Buscava una drow implicada en un robatori.',
    image: null,
    secret: false,
  },
  sandra: {
    type: 'npc',
    name: 'Sandra Savitri',
    description:
      "Halfling gran i espavilada, propietària del Color de la Màgia. Va tancar la botiga per tornar a Felderwin, la seva terra, assetjada pels goblins.",
    image: null,
    secret: false,
  },
  parmiggiana: {
    type: 'npc',
    name: 'Parmiggiana',
    description:
      "Autòmat de ceràmica i metall, encantadora d'objectes màgics del Color de la Màgia. Viatja amb el grup cap a Zadash i es pot camuflar amb un encanteri, tot i que menjar no se li dona gaire bé.",
    image: 'parmiggiana.jpg',
    secret: false,
  },
  aral: {
    type: 'npc',
    name: 'Aral Rocacaiguda',
    description:
      "Nan de mala fila, amb el tatuatge dissimulat de la Miríada. Obligava Swati a fabricar armes i va contractar Felstar per robar el llibre d'Úsula. Va acabar desterrat de la Crida.",
    image: 'aral.jpg',
    secret: false,
  },
  swati: {
    type: 'npc',
    name: 'Veta Swati',
    description:
      "Gnom de les profunditats, alquimista i enginyer de renom. Aral el va obligar a fabricar granades de gas; el grup el va rescatar del Sotobscur i ara els acompanya, amb la idea de retrobar la seva família a Grimgolir.",
    image: null,
    secret: false,
  },
  felstar: {
    type: 'npc',
    name: 'Felstar',
    description:
      "Lladre humana, antiga amant de Malva. Va robar el llibre d'Úsula per encàrrec d'Aral, en va arrencar unes pàgines i es va escapar de la presó del Starosta. Per a Kala, és idèntica a Malva.",
    image: null,
    secret: false,
  },
  ofiur: {
    type: 'npc',
    name: 'Ofiur',
    description:
      "Àngel caigut, antic company d'armes d'Altair, que havia perdut la veu de Pelor des que li van prendre l'espasa. Obsessionat amb la culpa d'Athenea, va morir a mans d'Altair.",
    image: null,
    secret: false,
  },
  miliana: {
    type: 'npc',
    name: 'Miliana',
    description:
      "Semielfa criminal i molt pràctica, alliberada de la presó del Starosta. Va ajudar en la infiltració i va fugir enmig de la batalla amb una part dels diners de Kala.",
    image: 'miliana.jpg',
    secret: false,
  },
  simonides: {
    type: 'npc',
    name: 'Simonides «Limonè»',
    description:
      "Nan amargat del Cuc Porpra que, després d'un concert improvisat de Malva, es va convertir en el seu fan i representant.",
    image: null,
    secret: false,
  },
  viscosin: {
    type: 'npc',
    name: 'Viscosín',
    description:
      'Cuc de seda de la Crida, amb ulls i una gran cella, que va mossegar Malva. Ara viu sota el barret groc de Moka.',
    image: 'viscosin.jpg',
    secret: false,
  },

  // ─── PNJ · El camí cap a Zadash ────────────────────────────────────
  feige: {
    type: 'npc',
    name: 'Feige',
    description:
      'Druida del bosc del cap de gegant, sempre amb un ocellet a l\'espatlla. Forma part dels guardians del bosc i va guiar el grup fins al camí.',
    image: null,
    secret: false,
  },
  joseph: {
    type: 'npc',
    name: 'Joseph',
    description: "Representant dels veïns d'Yrrossa, que van demanar ajuda contra els nomorts.",
    image: null,
    secret: false,
  },
  gunter: {
    type: 'npc',
    name: 'Gunter',
    description: "L'únic veí d'Yrrossa que va veure l'atac dels nomorts.",
    image: null,
    secret: false,
  },
  geraz: {
    type: 'npc',
    name: 'Geraz',
    description:
      "Bruixot que Yrrossa va contractar contra els nomorts. Va acabar lligat a l'estàtua de la cripta; antipàtic, però va pagar la recompensa.",
    image: null,
    secret: false,
  },
  lenin: {
    type: 'npc',
    name: 'Lenin',
    description: "Aprenent de Geraz, retingut pels veïns d'Yrrossa mentre el seu mestre no tornava.",
    image: null,
    secret: false,
  },
  bogoljub: {
    type: 'npc',
    name: 'Bogoljub Essil',
    description:
      "Comerciant encantador de Porto Damali i cuiner d'una carbonara excel·lent. Va adormir el grup i se'n va endur el botí en nom de la Miríada.",
    image: null,
    secret: false,
  },
  gloria: {
    type: 'npc',
    name: 'Glòria',
    description: 'Propietària dels Mapes de la Glòria, a la Cruïlla Ambre. Patriota i altiva.',
    image: 'gloria.jpg',
    secret: false,
  },
  david: {
    type: 'npc',
    name: 'David «Loh Green»',
    description:
      "Lladre de la Cruïlla Ambre que roba als comerciants que s'aprofiten dels viatgers i reparteix el botí entre els nens pobres.",
    image: null,
    secret: false,
  },
  polixena: {
    type: 'npc',
    name: 'Polixena',
    description: 'Àvia que viu en una caseta del camí i avisa dels raptes que la gent atribueix a la Dinastia.',
    image: null,
    secret: false,
  },
  esperits_chalsis: {
    type: 'npc',
    name: 'Els esperits de la família Chalsis',
    description:
      'Els fantasmes d\'una parella i tres nens, morts en una emboscada a la seva granja. Només Athenea els pot veure i sentir.',
    image: null,
    secret: false,
  },

  // ─── PNJ · Només citats ────────────────────────────────────────────
  pumat_sol: {
    type: 'npc',
    name: 'Pumat Sol',
    description: "Especialista en encantaments d'equipament de Zadash, a qui Sandra envia Parmiggiana.",
    image: null,
    secret: false,
  },
  aravind_swati: {
    type: 'npc',
    name: 'Aravind Swati',
    description:
      "Antic responsable de l'extracció de minerals de Grimgolir. Guerad va recomanar al grup que hi parlés si mai passaven per la ciutat.",
    image: null,
    secret: false,
  },
  corvus: {
    type: 'npc',
    name: 'Corvus Ullblau',
    description:
      "Comissari de la Biblioteca de l'Ànima de Cobalt i autor del recull de poemes i rondalles d'abans de l'Imperi que guardava Úsula.",
    image: null,
    secret: false,
  },

  // ─── Llocs ─────────────────────────────────────────────────────────
  muntanyes_sirios: {
    type: 'location',
    name: 'Muntanyes Sirios',
    description:
      "Serralada on hi ha Rivendoll i la presó secreta. Un port de muntanya porta, després de dies de viatge, fins a la Concòrdia de Clovis.",
    image: null,
    secret: false,
  },
  planicies_zemnianes: {
    type: 'location',
    name: 'Planícies Zemnianes',
    description: "Les grans planes de l'Imperi on transcorre la campanya, entre la Crida, Yrrossa i Zadash.",
    image: 'planicies-zemnianes.jpg',
    secret: false,
  },
  preso_secreta: {
    type: 'location',
    name: 'La presó secreta',
    description:
      "Cova amagada a les muntanyes on l'Imperi tenia els protagonistes tancats. Té una sala amb càpsules metàl·liques i un pedestal on surava el dodecaedre.",
    image: null,
    secret: false,
  },
  cova_cuc: {
    type: 'location',
    name: 'La cova del cuc porpra',
    description:
      "Caverna on desemboca el túnel de fugida de la presó, amb un cuc porpra gegant d'armadura quitinosa, lligat amb cintes i cordes.",
    image: 'cuc-porpra.jpg',
    secret: false,
  },
  rivendoll: {
    type: 'location',
    name: 'Rivendoll',
    description:
      "Poblet de pastors a les faldes de les Muntanyes Sirios. Gairebé tots els joves han marxat a l'exèrcit i hi queden sobretot gent gran i nens.",
    image: null,
    secret: false,
  },
  ovella_beguda: {
    type: 'location',
    name: "L'Ovella Beguda",
    description: 'La taverna de Rivendoll, de Timaeus Leonas. És el cor del poble i el lloc on es fan les festes.',
    image: 'ovella-beguda.jpg',
    secret: false,
  },
  cova_ovino: {
    type: 'location',
    name: "La cova d'Ovino",
    description: "Antic amagatall de la tribu kobold d'Ovino, on encara queden les restes de la matança de la Bèstia.",
    image: null,
    secret: false,
  },
  cau_bestia: {
    type: 'location',
    name: 'El cau de la Bèstia',
    description:
      'Cova poc profunda, plena d\'esgarrapades i ossos, on la Bèstia guardava un petit tresor d\'objectes màgics.',
    image: 'cau-bestia.jpg',
    secret: false,
  },
  crida: {
    type: 'location',
    name: "La Crida a l'Orgull",
    description:
      "Ciutat de nans dels turons repartida en quatre turons i famosa per la seda de l'Orgull. Forma part de l'Imperi des de fa més de quatre-cents anys, però una part de la ciutat ja en dubta.",
    image: 'crida.jpg',
    secret: false,
  },
  cuc_porpra_taverna: {
    type: 'location',
    name: 'El Cuc Porpra',
    description: 'Taverna de mala mort al turó est de la Crida, plena de miners del clan Estrellardent.',
    image: 'cuc-porpra-taverna.jpg',
    secret: false,
  },
  gentil_nan: {
    type: 'location',
    name: 'El Gentil-Nan',
    description: "Taverna refinada de la Crida, on la gent benestant no deixa entrar qualsevol.",
    image: null,
    secret: false,
  },
  color_magia: {
    type: 'location',
    name: 'El Color de la Màgia',
    description:
      "Botiga d'objectes màgics al turó oest de la Crida, pintada de mil colors, de Sandra Savitri.",
    image: null,
    secret: false,
  },
  biblioteca_dimensional: {
    type: 'location',
    name: 'La biblioteca de la butxaca dimensional',
    description:
      "Sala plena de llibres dins d'una esfera daurada del Color de la Màgia, amb quatre faristols de colors i una lletra «H» que es repeteix. Els llibres de colors són mímics.",
    image: 'biblioteca.jpg',
    secret: false,
  },
  mansio_estrellardent: {
    type: 'location',
    name: 'La mansió Estrellardent',
    description: "La casa d'Úsula, al barri ric de la Crida: austera per fora i opulenta per dins.",
    image: null,
    secret: false,
  },
  fortalesa_starosta: {
    type: 'location',
    name: 'La fortalesa del Starosta',
    description:
      'Fortalesa del turó nord de la Crida, caserna de la Guàrdia de la Corona i presó de la ciutat.',
    image: null,
    secret: false,
  },
  fortalesa_nana: {
    type: 'location',
    name: 'Els túnels de la fortalesa nana',
    description:
      "Coves naturals i una antiga fortalesa nana abandonada que porten, per sota de terra, fins a la presó del Starosta.",
    image: 'tunels-fortalesa-nana.jpg',
    secret: false,
  },
  granges_cucs: {
    type: 'location',
    name: 'Les granges de cucs de seda',
    description:
      "Galeries subterrànies de la Crida on els nans crien els cucs que fan la seda de l'Orgull, a les fosques i amb llanternes de cuques de llum.",
    image: null,
    secret: false,
  },
  cau_solitari: {
    type: 'location',
    name: 'El cau del Solitari',
    description: 'Cova del Sotobscur, per sota de les granges, on vivia el Solitari.',
    image: null,
    secret: false,
  },
  capella_sotobscur: {
    type: 'location',
    name: 'La capella del Sotobscur',
    description:
      "Ermita excavada a la roca, amb un monòlit d'ivori del qual surten tres braços. Està dedicada a un Déu Traïdor i reclama sang a qui porta la daga de Moka.",
    image: 'capella.jpg',
    secret: true,
  },
  cau_swati: {
    type: 'location',
    name: 'El cau de Swati',
    description:
      'Caverna del Sotobscur, amb pilars naturals i reforços rudimentaris, on Swati experimentava envoltat de rates mutants.',
    image: null,
    secret: false,
  },
  cap_gegant: {
    type: 'location',
    name: 'El cap de gegant',
    description:
      "Cap de pedra enorme enmig d'una clariana plena de cràters, que canta rimes en idioma gegant. A dins hi ha un parc infantil màgic amb sales temàtiques.",
    image: null,
    secret: false,
  },
  yrrossa: {
    type: 'location',
    name: 'Yrrossa',
    description: "Poble humil del centre de l'Imperi, assetjat pels nomorts d'una cripta propera.",
    image: null,
    secret: false,
  },
  descans_viatger: {
    type: 'location',
    name: 'El Descans del Viatger',
    description: "La taverna d'Yrrossa.",
    image: null,
    secret: false,
  },
  cripta_menhirs: {
    type: 'location',
    name: 'La cripta dels menhirs',
    description:
      "Cripta en un bosc al nord d'Yrrossa, amb un cercle de menhirs davant de la porta. Era el cau d'una vampira.",
    image: 'cripta.jpg',
    secret: false,
  },
  cruilla_ambre: {
    type: 'location',
    name: 'La Cruïlla Ambre',
    description:
      "Ciutat de mercat a l'entrada d'un pont, plena de botigues i de guàrdies que busquen espies de la Dinastia.",
    image: null,
    secret: false,
  },
  mapes_gloria: {
    type: 'location',
    name: 'Els Mapes de la Glòria',
    description: 'Botiga de mapes de la Cruïlla Ambre.',
    image: null,
    secret: false,
  },
  penya_peritons: {
    type: 'location',
    name: 'El penya-segat dels peritons',
    description: 'Paret de roca altíssima plena de nius de peritons.',
    image: 'peritons.jpg',
    secret: false,
  },
  granja_chalsis: {
    type: 'location',
    name: 'La granja Chalsis',
    description:
      'Granja al final d\'un camí, amb un gran roure envoltat de llums blavoses i cinc cossos clavats en piques.',
    image: 'granja-chalsis.jpg',
    secret: false,
  },
  zadash: {
    type: 'location',
    name: 'Zadash',
    description: "Ciutat del sud de l'Imperi i destí del viatge del grup.",
    image: null,
    secret: false,
  },
  grimgolir: {
    type: 'location',
    name: 'Grimgolir',
    description:
      "Ciutat nana a les portes de la Dinastia Kryn, rica en or i metalls, que l'Imperi intenta annexionar per la via diplomàtica després de fracassar per la força.",
    image: 'grimgolir.jpg',
    secret: false,
  },

  // ─── Faccions ──────────────────────────────────────────────────────
  imperi: {
    type: 'faction',
    name: "L'Imperi de Dwendal",
    description:
      "L'imperi que governa les Planícies Zemnianes des de Rexxentrum. Expansionista, i desconfiat dels tiefling des de la Guerra del Moll.",
    image: null,
    secret: false,
  },
  dinastia: {
    type: 'faction',
    name: 'La Dinastia Kryn',
    description:
      "La gran rival de l'Imperi, a l'est. Els pregoners imperials li atribueixen raptes de nens i espies infiltrats.",
    image: null,
    secret: false,
  },
  concordia: {
    type: 'faction',
    name: 'La Concòrdia de Clovis',
    description: "Territori de la costa, més enllà de les Muntanyes Sirios, fora del domini de l'Imperi.",
    image: null,
    secret: false,
  },
  guardia: {
    type: 'faction',
    name: 'La Guàrdia de la Corona',
    description: "La força imperial de cada ciutat, sota les ordres del Starosta: vigila, jutja i empresona.",
    image: null,
    secret: false,
  },
  marca: {
    type: 'faction',
    name: 'La Marca Justiciera',
    description: "La branca militar de l'Imperi, on s'allisten molts joves de pobles com Rivendoll.",
    image: null,
    secret: false,
  },
  clan_estrellardent: {
    type: 'faction',
    name: 'El clan Estrellardent',
    description:
      "Clan nan de la Crida, pioner de la seda de l'Orgull, amb una estrella envoltada de flames com a símbol. Va nomenar els Desposseïts «Honrats del clan».",
    image: null,
    secret: false,
  },
  miriada: {
    type: 'faction',
    name: 'La Miríada',
    description:
      "Organització criminal que va ser la més poderosa del continent. L'Imperi la va donar per desmantellada, però continua activa.",
    image: null,
    secret: false,
  },
  cacadors_ferro: {
    type: 'faction',
    name: 'Els Caçadors del Ferro',
    description: 'Colla de mercenaris bel·ligerants que caçaven el mateix monstre alat que el grup.',
    image: null,
    secret: false,
  },
  guardians_bosc: {
    type: 'faction',
    name: 'Els guardians del bosc',
    description: 'Grup de druides i savis que cuiden el bosc del cap de gegant i no accepten forasters a la seva vila.',
    image: null,
    secret: false,
  },
  tribu_goblin: {
    type: 'faction',
    name: 'La tribu goblin de Moka',
    description:
      "Tribu goblinoide de l'est de l'Imperi on va viure Moka i d'on va fugir. Si la trobessin, la matarien.",
    image: null,
    secret: true,
  },
  goblins_chalsis: {
    type: 'faction',
    name: 'Els goblins de la granja Chalsis',
    description: 'Goblins que han massacrat la família Chalsis i esperen emboscats a la casa i al graner.',
    image: null,
    secret: true,
  },
} as const satisfies Record<string, EntitatSeed>;

export type ClauEntitat = keyof typeof ENTITATS;

/** Claus de les entitats de tipus `location` (l'únic que pot ser el lloc d'un encontre). */
export type ClauLloc = {
  [K in ClauEntitat]: (typeof ENTITATS)[K]['type'] extends 'location' ? K : never;
}[ClauEntitat];

/** Claus de PNJ i faccions (els únics que poden ser participants). */
export type ClauParticipant = Exclude<ClauEntitat, ClauLloc>;
