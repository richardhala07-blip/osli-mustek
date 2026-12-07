// Tvoje vlastní slovíčka – jdou na řadu jako první.
// [slovo, výslovnost, slovní druh, úroveň, význam, oslí můstek, příklad, moje]
window.WORDS = (window.WORDS || []).concat([
["blurred","/blɜːd/","příd. jm.","B2","rozmazaný","Zní jako „BLÉRD“. Bez brýlí vidíš všechno BLBĚ – rozmazaně, jako přes zamlžené okno.","The photo is a bit blurred.",1],
["breeze","/briːz/","podst. jm.","B2","vánek, větřík","BŘÍZA u jezera se jemně pohupuje ve vánku. BŘÍZ – breeze.","A cool breeze came from the sea.",1],
["implication","/ˌɪmplɪˈkeɪʃn/","podst. jm.","C1","důsledek, dopad; náznak","Česky IMPLIKACE – co z toho plyne. Snědl jsi celý dort → implication: bolí tě břicho.","What are the implications of this decision?",1],
["conclusive","/kənˈkluːsɪv/","příd. jm.","C1","nezvratný, průkazný","CONCLUSION = závěr. Detektiv najde KLÍČ (KON-KLŮ) a je KONEC pátrání – důkaz je nezvratný.","There is no conclusive evidence.",1],
["fluctuate","/ˈflʌktʃueɪt/","sloveso","C1","kolísat","Česky FLUKTUACE. Ceny benzínu kolísají nahoru a dolů jak lodička na vlnách.","Prices fluctuate during the year.",1],
["inherit","/ɪnˈherɪt/","sloveso","B2","zdědit","Zdědil jsi po dědovi HERECký talent (in-HER-it) – a taky jeho klobouk.","She inherited a house from her aunt.",1],
["torrential","/təˈrenʃl/","příd. jm.","C1","prudký, přívalový (déšť)","Jako TORRENT, co stahuje plnou rychlostí – voda se valí z nebe stejně rychle. Přívalový liják.","We got caught in torrential rain.",1],
["disproportionate","/ˌdɪsprəˈpɔːʃənət/","příd. jm.","C1","neúměrný, nepřiměřený","DIS + PROPORCE: Za rozlitý čaj dostal brácha zaracha na rok. Trest úplně mimo proporce – neúměrný.","The punishment was disproportionate.",1],
["compassion","/kəmˈpæʃn/","podst. jm.","C1","soucit","Soucit je KOMPAS srdce – ukáže ti, komu je potřeba pomoct. KOM-PAS-sion.","She showed great compassion.",1],
["perseverance","/ˌpɜːsɪˈvɪərəns/","podst. jm.","C1","vytrvalost","VERONIKA pere ten flek PERSILem už po stopadesáté. PERSE-VERA-nce – to je vytrvalost!","Success takes hard work and perseverance.",1],
["determination","/dɪˌtɜːmɪˈneɪʃn/","podst. jm.","B2","odhodlání, rozhodnost","Uvnitř je TERMINÁTOR: „I'll be back.“ Nic ho nezastaví – to je odhodlání. De-TERMINA-tion.","She showed real determination.",1],
["cutting-edge","/ˌkʌtɪŋ ˈedʒ/","příd. jm.","C1","špičkový, nejmodernější","Nůž, který ŘEŽE (cutting) svým nejostřejším OSTŘÍM (edge). Kdo je na cutting edge, je na úplné špičce.","They use cutting-edge technology.",1],
["ingenuity","/ˌɪndʒəˈnjuːəti/","podst. jm.","C1","vynalézavost, důvtip","INŽENÝR (engineer) postaví z krabice od bot a izolepy raketu. To je vynalézavost!","The plan shows great ingenuity.",1],
["commitment","/kəˈmɪtmənt/","podst. jm.","B2","závazek; oddanost","Před celou KOMISÍ slíbíš, že se o psa budeš starat 15 let. KOMI-tment – závazek a oddanost.","Marriage is a big commitment.",1],
["hindrance","/ˈhɪndrəns/","podst. jm.","C1","překážka, zábrana","Posvátná kráva na HINDúské ulici – překážka uprostřed dopravy. (Sloveso hinder = bránit.)","The old rules are a hindrance to progress.",1],
["essential","/ɪˈsenʃl/","příd. jm.","B2","nezbytný, zásadní, podstatný","ESENCE – to nejpodstatnější. Esenciální olej je to nejdůležitější z celé rostliny.","Water is essential for life.",1],
["deeds","/diːdz/","podst. jm.","B2","skutky, činy","DĚDA (DÍDZ) každý den dělá dobré skutky: přenese babičky přes silnici a nakrmí kočky.","Do good deeds every day.",1],
["disobedience","/ˌdɪsəˈbiːdiəns/","podst. jm.","C1","neposlušnost","OBEY = poslechnout (když máma volá „OBĚD!“). Dis-OBEDI-ence – kdo nepřijde na OBĚD, je neposlušný.","He was punished for disobedience.",1],
["petrified","/ˈpetrɪfaɪd/","příd. jm.","C1","vyděšený k smrti; zkamenělý","PETR uviděl v koupelně pavouka a zkameněl strachy. PETR-ified.","I'm petrified of spiders.",1],
["ward","/wɔːd/","podst. jm.","B2","(nemocniční) oddělení","Na oddělení hlídá sestra pacienty jako stráž (GUARD ~ WARD). Ven nikdo bez povolení.","He was moved to the children's ward.",1],
["satiate","/ˈseɪʃieɪt/","sloveso","C1","nasytit, uspokojit","SAT ~ SYTÝ. Satiate = udělat tě SYTÝM. Po třech knedlících jsi úplně nasycený.","The meal satiated his hunger.",1],
["insatiable","/ɪnˈseɪʃəbl/","příd. jm.","C1","nenasytný, neukojitelný","IN-SAT-iable = NE-SYTÝ. Bráchova chuť na pizzu je nenasytná – nikdy nebude sytý.","He has an insatiable appetite.",1],
["occupation","/ˌɒkjuˈpeɪʃn/","podst. jm.","B2","povolání, zaměstnání","Tvoje práce tě OKUPUJE celý den – je to tvoje povolání. OKUPACE.","Please state your name and occupation.",1]
]);
