/**
 * Sessions 21–30 d'«El final infinit» (11/07/2025 – 20/03/2026): la baixada al Sotobscur per sota de
 * les granges de cucs, el rescat de Veta Swati, el títol d'Honrats del clan Estrellardent i el camí cap
 * al cap de gegant, on Malva desapareix.
 * Resums escrits amb paraules pròpies; el dia in-game, al començament (F2b fora).
 */
import type { SessioSeed } from './tipus';

export const SESSIONS_21_30: readonly SessioSeed[] = [
  {
    number: 21,
    date: '2025-07-11',
    title: 'El pla d\'Úsula',
    summary:
      "Dia 12 · 15 de Misuthar, any 837. Úsula vol atreure Giovanni amb un parany i Malva, gràcies al pacte amb Aral, n'adopta la veu i fins i tot l'aparença per enviar-li un missatge: tornarà d'aquí a un parell de dies. Després Úsula guia el grup a les galeries de les granges de cucs i els explica com el seu avi va portar ous de cuc porpra del Sotobscur i va fer de la seda la riquesa de la Crida. Moka vol un cuc per criar; Malva n'intenta robar un, el cuc la mossega i un encanteri mal llançat acaba encantant Moka i Athenea. Al final, Úsula els ensenya el forat per on van entrar els atacants: un núvol de gas tòxic, treballadors i cucs desapareguts, i rates que no paren d'aparèixer.",
    status: 'played',
    encounters: [
      {
        title: 'La veu d\'Aral',
        type: 'social',
        description:
          "Malva fa servir el poder del pacte per prendre la veu d'Aral i enviar un missatge a Giovanni fent-se passar per ell. Giovanni s'empassa l'esquer i promet tornar.",
        location: 'mansio_estrellardent',
        participants: ['usula', 'aral', 'giovanni'],
      },
      {
        title: 'La història de la seda',
        type: 'discovery',
        description:
          "Baixant per un corredor en espiral, Úsula explica que el seu avi va enganyar una reina cuc per endur-se'n els ous, i com el clan va pactar amb l'Imperi: protecció militar a canvi de la seda.",
        location: 'granges_cucs',
        participants: ['usula', 'clan_estrellardent'],
      },
      {
        title: 'El cuc que mossega',
        type: 'social',
        description:
          "Moka demana un cuc per criar i Úsula li promet si compleixen la missió. Malva en vol robar un, el cuc la mossega i un encís mal llançat deixa Moka i Athenea encantades per una estona.",
        location: 'granges_cucs',
        participants: ['usula'],
      },
      {
        title: 'El forat de l\'atac',
        type: 'discovery',
        description:
          "Un forat vigilat porta a la granja atacada: un núvol de gas va impedir el pas als guàrdies i, quan es va dissipar, no hi quedaven ni treballadors ni cucs. Els guàrdies es queixen de les rates.",
        location: 'granges_cucs',
        participants: ['usula'],
      },
    ],
  },
  {
    number: 22,
    date: '2025-08-08',
    title: 'El plor del Sotobscur',
    summary:
      "Dia 12 · 15 de Misuthar, any 837. Kala recorda un somni: una biblioteca com la de l'acadèmia, un llibre amb les seves inicials i la cara d'Amaranth, que li pregunta si vol seguir sola o amb el grup. Kala tria el grup i Amaranth li regala una de les seves servents, una aranyeta de sis ulls que anomena Bitsy. Ja dins dels túnels, Kala explora a través dels sentits de Bitsy mentre Altair la carrega. A la primera bifurcació troben una figura que plora desconsolada: és una criatura que desitja companyia però fa mal a tothom qui s'hi acosta. El combat va malament fins que Athenea comença a brillar amb una llum radiant que deixa el monstre sense defenses.",
    status: 'played',
    encounters: [
      {
        title: 'Una servent per a Kala',
        type: 'discovery',
        description:
          "En somnis, Amaranth parla amb Kala sobre els dos camins que té davant i li deixa una de les seves servents: una aranyeta peluda de sis ulls que es diu Bitsy.",
        location: null,
        participants: ['amaranth', 'bitsy'],
      },
      {
        title: 'El monstre que plora',
        type: 'combat',
        description:
          "La criatura ataca amb arpons en lloc de braços i amb prou feines rep mal. Una llum radiant que surt d'Athenea li treu la protecció, i Malva la deixa a terra rebolcant-se de riure.",
        location: 'cau_solitari',
        participants: ['solitari', 'bitsy'],
      },
    ],
  },
  {
    number: 23,
    date: '2025-08-22',
    title: 'Les notes de Swati',
    summary:
      "Dia 12 · 15 de Misuthar, any 837. La criatura cau amb un últim plor i es desfà en un toll negre; Moka reviu Malva amb un encanteri que omple la cova de llumetes i flors, i s'endú una mostra del líquid. Al niu troben monedes, les escriptures esborrades d'una torre i una motxilla amb un penjoll amb la cara d'un infant gnom i una llibreta d'alquímia en sotacomú: és de Veta Swati. Un camí secret es fa massa estret i el deixen; per l'altre camí travessen un núvol de gas verd amb pocions de resistència i fan nit en un racó segur. Moka i Kala estudien la llibreta i pensen un llenguatge de signes per entendre's quan Kala mira a través de Bitsy.",
    status: 'played',
    encounters: [
      {
        title: 'La fi del Solitari',
        type: 'combat',
        description:
          "Amb uns quants cops més, la criatura es desintegra. Moka cura tothom amb una màgia plena de flors i esperits petits, i toca el toll negre amb les seves venes fosques.",
        location: 'cau_solitari',
        participants: ['solitari'],
      },
      {
        title: 'La motxilla perduda',
        type: 'discovery',
        description:
          "Entre les restes troben un penjoll amb un infant gnom («ens veurem aviat»), unes ulleres trencades i una llibreta de fórmules en sotacomú que Kala identifica com la de Veta Swati.",
        location: 'cau_solitari',
        participants: ['swati'],
      },
      {
        title: 'El túnel del gas verd',
        type: 'exploration',
        description:
          "Un túnel enfonsat amaga un pas secret que es va estrenyent fins que han d'arrossegar-se, i tornen enrere. Per l'altre camí travessen un gas verinós amb pocions de resistència i troben on dormir.",
        location: null,
        participants: ['bitsy'],
      },
    ],
  },
  {
    number: 24,
    date: '2025-09-05',
    title: 'El Déu Traïdor',
    summary:
      "Dia 13 · 16 de Misuthar, any 837. En un encreuament de quatre túnels, rates gegants mutades i eixams de rates ataquen el grup. Després la daga de Moka l'arrossega cap a un dels camins, fins a una ermita excavada a la roca amb un monòlit d'ivori. Els altres hi veuen una pedra amb tres branques; Moka hi veu uns braços que es retorcen per abraçar-la i sap que demana una ofrena de sang, però s'hi resisteix i fuig. Kala recorda que aquestes capelles són dels Déus Traïdors, i Altair hi troba petjades de peus grans. Fora del túnel, Moka explica que va formar part d'una tribu goblinoide de l'est, que la matarien si la veiessin i que ha fet coses terribles lligades a la daga. Decideixen evitar les zones dels atacs goblins.",
    status: 'played',
    encounters: [
      {
        title: 'Les rates de l\'encreuament',
        type: 'combat',
        description:
          "Dues rates gegants mutades i dos eixams de rates violentes els surten al pas. Les vencen sense gaire esforç, però perden Bitsy un altre cop.",
        location: null,
        participants: ['bitsy'],
      },
      {
        title: 'El monòlit d\'ivori',
        type: 'discovery',
        description:
          "Una capella amagada guarda un monòlit que, només als ulls de Moka, es retorça i li reclama una ofrena de sang. Kala la relaciona amb els Déus Traïdors i Altair hi troba rastres d'una criatura.",
        location: 'capella_sotobscur',
        participants: [],
      },
      {
        title: 'La confessió de Moka',
        type: 'social',
        description:
          "Moka, en plena crisi, parla per primer cop del seu passat en una tribu goblinoide i de la daga. El grup la recolza i decideix allunyar-se de les terres on ataquen els goblins.",
        location: null,
        participants: ['tribu_goblin'],
      },
    ],
  },
  {
    number: 25,
    date: '2025-09-20',
    title: 'Mochi i Remi',
    summary:
      "Dia 13 · 16 de Misuthar, any 837. Pel túnel de l'esquerra, Malva desactiva una trampa de granades de gas com les de Swati i se les queda. Dues rates mutants amb armes i armadures robades els ataquen; les vencen i en fan pinxos. Una trampa improvisada els esclata a la cara. Al final arriben a una caverna on Swati experimenta i parla sol amb dos noms, Mochi i Remi. Kala hi vol parlar, però el grup l'adorm amb un encanteri: just aleshores, del fons de la cova surt una rata monstruosa de dos caps i quatre braços amb un dipòsit de gas verd, mentre milers de rates s'hi van aplegant. Athenea li fa un nus a la mànega i n'inutilitza l'arma.",
    status: 'played',
    encounters: [
      {
        title: 'Les granades de la trampa',
        type: 'exploration',
        description:
          "Malva detecta i desmunta una trampa de granades de gas i se les queda. Més endavant, la trampa que intenten muntar ells mateixos els esclata a la cara.",
        location: null,
        participants: [],
      },
      {
        title: 'Rates amb armadura',
        type: 'combat',
        description:
          "Dues rates mutants armades amb espases, destrals i armadures adaptades. Són fortes però fràgils, i el grup se'n queda les armes.",
        location: null,
        participants: [],
      },
      {
        title: 'L\'alquimista i el seu monstre',
        type: 'combat',
        description:
          "Adormen Swati i desperten Remi i Mochi: una rata gegant de dos caps amb una mànega de gas. Mentre arriben milers de rates, Athenea fa un nus a la mànega.",
        location: 'cau_swati',
        participants: ['swati', 'remi_mochi'],
      },
    ],
  },
  {
    number: 26,
    date: '2025-10-17',
    title: 'L\'aranya mecànica',
    summary:
      "Dia 13 · 16 de Misuthar, any 837. El combat continua entre estalagmites. Mentre uns contenen les rates, els altres ho donen tot contra la bèstia: Altair cau i Moka el reviu, i un raig d'energia porpra de Kala, des d'una roca alta, fa esclatar els dos caps de la criatura. Aleshores apareixen dues rates més dalt d'una màquina que imita una aranya gegant. Kala viu un instant entre estrelles que converteix un atac fallit en un cop perfecte, però l'aranya la deixa a terra. Athenea salta dalt de la màquina, en fa caure el conductor, n'aprèn el funcionament i tot el grup fuig cap a la sortida amb Swati adormit.",
    status: 'played',
    encounters: [
      {
        title: 'La caiguda de Remi i Mochi',
        type: 'combat',
        description:
          "Les rates no paren d'arribar. Kala atrau les mirades i llança un raig porpra que fa esclatar els dos caps del monstre i ho omple tot de vísceres liles.",
        location: 'cau_swati',
        participants: ['remi_mochi'],
      },
      {
        title: 'L\'aranya de les rates',
        type: 'combat',
        description:
          "Dues rates pilotant una aranya mecànica tomben Kala. Athenea s'enfila a la màquina, en treu el conductor i la fa servir perquè tothom escapi, amb Swati.",
        location: 'cau_swati',
        participants: ['swati'],
      },
    ],
  },
  {
    number: 27,
    date: '2025-10-31',
    title: 'Els Desposseïts',
    summary:
      "Dia 13 · 16 de Misuthar, any 837. De tornada a la mansió, Malva allibera Aral del pacte i li torna la veu; Úsula el desterra de la Crida. El seu anell nou brilla des d'aleshores. Al Dia 14 (17 de Misuthar) Parmiggiana els espera disfressada amb un encanteri: Sandra ja se n'ha anat i ella vol sortir de la Crida. A Swati costa fer-lo tornar en si, fins que Moka, Athenea i els objectes de la motxilla el calmen: Aral el va capturar quan intentava fugir cap a la Costa de la Concòrdia, Felstar el va animar a escapar, i Remi i Mochi eren les seves rates mascota. Úsula els paga trenta mil peces d'or, els fa Honrats del clan Estrellardent i el grup pren un nom: els Desposseïts. Moka rep el cuc promès, que anomena Viscosín.",
    status: 'played',
    encounters: [
      {
        title: 'La veu tornada',
        type: 'social',
        description:
          "Després d'espantar-lo una mica, Malva desfà el pacte i torna la veu a Aral. Úsula el deixa anar, desterrat de la Crida per sempre.",
        location: 'mansio_estrellardent',
        participants: ['aral', 'usula'],
      },
      {
        title: 'Parmiggiana disfressada',
        type: 'social',
        description:
          "A l'esmorzar, una noia idèntica a Athenea resulta ser Parmiggiana amb un encanteri. Sandra ja ha marxat i l'autòmat sembla il·lusionat de veure món.",
        location: 'mansio_estrellardent',
        participants: ['parmiggiana', 'usula'],
      },
      {
        title: 'La memòria de Swati',
        type: 'discovery',
        description:
          "Ja calmat, Swati explica que Aral el feia fabricar armes, que Felstar el va empènyer a fugir i que Remi i Mochi eren les dues úniques rates que van sobreviure als experiments.",
        location: 'mansio_estrellardent',
        participants: ['swati'],
      },
      {
        title: 'Honrats del clan Estrellardent',
        type: 'social',
        description:
          "Úsula paga la recompensa i els dona un anell amb el segell del clan, que portarà Altair. El grup es presenta com els Desposseïts i Moka s'endú el cuc que va mossegar Malva.",
        location: 'mansio_estrellardent',
        participants: ['usula', 'clan_estrellardent', 'viscosin'],
      },
    ],
  },
  {
    number: 28,
    date: '2025-11-14',
    title: 'El concert del Cuc Porpra',
    summary:
      "Dia 14 · 17 de Misuthar, any 837. Ferida perquè el grup no vol sortir, Malva se'n va sola al Cuc Porpra. Hi coneix Simonides, un nan amargat, i acaba fent un concert amb quatre il·lusions d'ella mateixa que deixa la taverna embadalida; Simonides se'n fa fan i ella el nomena el seu representant. Mentrestant, els altres demanen a Swati que llegeixi les escriptures de la torre (no pot), que expliqui a Moka la fórmula del seu verí i que arregli l'aranya mecànica: no sap fer-ho, però en podria construir una de nova a Huperdook, on va estudiar, i també una ovella mecànica. Amaranth el converteix en drow per diversió abans de tornar-li l'aspecte. Úsula els parla dels arxius de Rexentrum i de la Concòrdia, ofereixen a Swati acompanyar-lo i, de nit, Moka somia que la seva tribu la té lligada.",
    status: 'played',
    encounters: [
      {
        title: 'Les quatre Malves',
        type: 'social',
        description:
          "Malva convoca quatre il·lusions d'ella mateixa i fa un concert que deixa la taverna sense alè. Simonides li demana un autògraf i es converteix en el seu representant.",
        location: 'cuc_porpra_taverna',
        participants: ['simonides'],
      },
      {
        title: 'Encàrrecs per a Swati',
        type: 'social',
        description:
          "Swati no pot reparar l'aranya, però en farà una de nova i una ovella mecànica a Huperdook. Amaranth el transforma en drow una estona, per a desesperació seva.",
        location: 'mansio_estrellardent',
        participants: ['swati', 'amaranth'],
      },
      {
        title: 'El mapa marcat',
        type: 'discovery',
        description:
          "Sopant, estudien el mapa amb creus que van trobar i decideixen el camí. Úsula els recomana els arxius de Rexentrum o de la Costa de la Concòrdia per a les escriptures.",
        location: 'mansio_estrellardent',
        participants: ['usula', 'swati'],
      },
    ],
  },
  {
    number: 29,
    date: '2025-11-28',
    title: 'El cap de gegant',
    summary:
      "Dia 15 · 18 de Misuthar, any 837. Els Desposseïts surten de la Crida amb capes del clan, quatre cavalls i un carro, cap a la creu més al nord del mapa trobat a Rivendoll. El terreny fred i muntanyós els alenteix i fan nit abans de travessar un riu; Moka sent que els vigilen i Altair detecta una presència nomorta cap a Yrrossa. Al Dia 16 (19 de Misuthar) troben al bosc una clariana plena de cràters amb un cap de pedra enorme que fa explosions de fum blau i canturreja en gegant. Amb l'ajuda de Swati entenen que és una cançó infantil, la canten i el cap obre la boca: a dins hi ha un parc infantil amb sales temàtiques.",
    status: 'played',
    encounters: [
      {
        title: 'Cap a la creu del nord',
        type: 'exploration',
        description:
          "Amb cavalls i carro nous, el grup travessa terres fredes i muntanyoses. A la nit, Moka sent que els observen i Altair nota nomorts en direcció a Yrrossa.",
        location: null,
        participants: ['parmiggiana', 'swati'],
      },
      {
        title: 'Les rimes del gegant',
        type: 'exploration',
        description:
          "Un cap de pedra enmig de cràters treu fum blau corrosiu i diu paraules en gegant. Swati hi reconeix rimes infantils; cantant-les, el cap obre la boca.",
        location: 'cap_gegant',
        participants: ['swati', 'parmiggiana'],
      },
      {
        title: 'Un parc dins del cap',
        type: 'discovery',
        description:
          "Dins del cap hi ha un parc infantil màgic amb sales temàtiques. Visiten «El bosc dels elfs» sense endinsar-s'hi gaire.",
        location: 'cap_gegant',
        participants: [],
      },
    ],
  },
  {
    number: 30,
    date: '2026-03-20',
    title: 'La desaparició de Malva',
    summary:
      "Dia 16 · 19 de Misuthar, any 837. Dins del parc, Malva repeteix el nom de Felstar i juga amb l'anell; de cop marxa sense dir res. La persegueixen fins al carro i, quan intenta treure's l'anell, un pentagrama de flames l'envolta i unes mans gegants l'arrosseguen sota terra. Només queda gespa cremada i la seva bossa, amb la llibreta màgica de la presó. Apareix Feige, un druida dels guardians del bosc, que els agraeix que hagin aturat les explosions i parla de nomorts a la zona. Tornen al parc i troben un drac de peluix que no es pot ferir. Els savis no els deixen dormir a la seva vila, així que Feige els acompanya fins a la vora del bosc. Acampen camí de Zadash i, a l'última guàrdia, Moka avisa: nomorts.",
    status: 'played',
    encounters: [
      {
        title: 'La fugida de Malva',
        type: 'combat',
        description:
          "Malva fuig del parc i Athenea li dispara per aturar-la. Quan intenta treure's l'anell, un pentagrama de foc i unes mans gegants se l'emporten sota terra davant de Swati i Parmiggiana.",
        location: 'cap_gegant',
        participants: ['parmiggiana', 'swati'],
      },
      {
        title: 'Feige del bosc',
        type: 'social',
        description:
          "Un druida amb un ocellet a l'espatlla agraeix que hagin aturat les explosions. Els dona baies curatives, però els savis del seu grup no volen forasters a la vila.",
        location: 'cap_gegant',
        participants: ['feige', 'guardians_bosc'],
      },
      {
        title: 'El drac de peluix',
        type: 'exploration',
        description:
          "A la sala del drac, el tresor són coixins i el drac és de peluix: és per jugar a batalles, i les ferides se li cusen soles.",
        location: 'cap_gegant',
        participants: ['feige'],
      },
    ],
  },
];
