// Contenido para la Academia: Pasapalabra, preguntas, frases, gramática, lógica (A2–B1)

// Pasapalabra: 27 letras del alfabeto español (con Ñ). [letra, tipo('empieza'|'contiene'), pista es, pista hy, respuesta]
export const PASAPALABRA = [
  [['A', 'e', 'Fruta roja o verde que crece en un árbol.', 'Կարմիր կամ կանաչ միրգ, որն աճում է ծառի վրա։', 'manzana', 'c'], ['A', 'e', 'Prenda de ropa larga que llevamos en invierno sobre la ropa.', 'Երկար հագուստ, որը ձմռանը հագնում ենք հագուստի վրայից։', 'abrigo']],
  [['B', 'e', 'Prenda que se pone alrededor del cuello cuando hace frío.', 'Հագուստ, որը ցրտին փաթաթում ենք վզին։', 'bufanda'], ['B', 'e', 'Lugar donde guardas tu dinero.', 'Վայր, որտեղ պահում ես փողդ։', 'banco']],
  [['C', 'e', 'Vehículo de cuatro ruedas que conduce Gayane.', 'Չորս անիվով փոխադրամիջոց, որը վարում է Գայանեն։', 'coche'], ['C', 'e', 'Lugar donde ves películas en una pantalla grande.', 'Վայր, որտեղ ֆիլմեր ես դիտում մեծ էկրանին։', 'cine']],
  [['D', 'e', 'Mes del año en el que se celebra la Navidad.', 'Տարվա ամիսը, երբ նշում են Սուրբ Ծնունդը։', 'diciembre'], ['D', 'e', 'Libro donde buscas el significado de las palabras.', 'Գիրք, որտեղ փնտրում ես բառերի իմաստը։', 'diccionario']],
  [['E', 'e', 'Lugar donde esperas y tomas el tren.', 'Վայր, որտեղ սպասում և նստում ես գնացք։', 'estación'], ['E', 'e', 'Lo que brilla en el cielo por la noche.', 'Այն, ինչ փայլում է երկնքում գիշերը։', 'estrella']],
  [['F', 'e', 'Baile típico de Andalucía, con palmas y guitarra.', 'Անդալուսիայի բնորոշ պար՝ ծափերով և կիթառով։', 'flamenco'], ['F', 'e', 'Imagen que haces con una cámara.', 'Պատկեր, որ անում ես տեսախցիկով։', 'foto']],
  [['G', 'e', 'Animal doméstico que dice «miau».', 'Ընտանի կենդանի, որ ասում է «միաու»։', 'gato'], ['G', 'e', 'Prendas que te pones en las manos cuando hace frío.', 'Հագուստ, որ ցրտին հագնում ես ձեռքերիդ։', 'guantes']],
  [['H', 'e', 'Agua congelada. En la pista se patina sobre él.', 'Սառած ջուր։ Սահադաշտում սահում են դրա վրա։', 'hielo'], ['H', 'e', 'Lugar donde duermes cuando viajas y pagas por la noche.', 'Վայր, որտեղ քնում ես ճամփորդելիս և վճարում գիշերվա համար։', 'hotel']],
  [['I', 'e', 'Estación del año más fría.', 'Տարվա ամենացուրտ եղանակը։', 'invierno'], ['I', 'e', 'Lugar con agua por todos los lados. Mallorca es una…', 'Ամեն կողմից ջրով շրջապատված վայր։ Մայորկան … է։', 'isla']],
  [['J', 'e', 'Prenda de lana que llevas en invierno. También se dice «suéter».', 'Բրդյա հագուստ, որ կրում ես ձմռանը։ Ասում են նաև «սվիտեր»։', 'jersey'], ['J', 'e', 'Actividad divertida con reglas. El ajedrez es un…', 'Զվարճալի զբաղմունք՝ կանոններով։ Շախմատը … է։', 'juego']],
  [['K', 'c', 'Mil metros. Lo ves en las señales de la carretera.', 'Հազար մետր։ Տեսնում ես ճանապարհի նշաններին։', 'kilómetro', 'e'], ['K', 'e', 'Mil gramos. Un … de manzanas.', 'Հազար գրամ։ Մեկ … խնձոր։', 'kilo']],
  [['L', 'e', 'Bebida blanca que dan las vacas.', 'Սպիտակ ըմպելիք, որ տալիս են կովերը։', 'leche'], ['L', 'e', 'Objeto que abre la puerta de tu casa.', 'Առարկա, որ բացում է տանդ դուռը։', 'llave']],
  [['M', 'e', 'Capital de España.', 'Իսպանիայի մայրաքաղաքը։', 'madrid'], ['M', 'e', 'Lugar con puestos donde se compran cosas. El … navideño.', 'Կրպակներով վայր, որտեղ գնումներ են անում։ Սուրբ Ծննդյան …։', 'mercado']],
  [['N', 'e', 'Lo que cae del cielo en invierno y es blanco.', 'Այն, ինչ ձմռանը թափվում է երկնքից և սպիտակ է։', 'nieve'], ['N', 'e', 'Fiesta del 25 de diciembre.', 'Դեկտեմբերի 25-ի տոնը։', 'navidad']],
  [['Ñ', 'c', 'Doce meses forman un…', 'Տասներկու ամիսը կազմում է մեկ …', 'año'], ['Ñ', 'c', 'Persona pequeña, de pocos años.', 'Փոքր, քիչ տարիքով մարդ։', 'niño']],
  [['O', 'e', 'Lugar donde trabajan muchas personas con ordenadores.', 'Վայր, որտեղ շատ մարդիկ աշխատում են համակարգիչներով։', 'oficina'], ['O', 'e', 'Parte de la cara con la que ves.', 'Դեմքի մասը, որով տեսնում ես։', 'ojo']],
  [['P', 'e', 'Lugar con árboles en la ciudad. El Retiro es un…', 'Քաղաքում ծառերով վայր։ Ռետիրոն … է։', 'parque'], ['P', 'e', 'Persona que viaja en un taxi.', 'Մարդ, որ տաքսիով է ճամփորդում։', 'pasajero']],
  [['Q', 'e', 'Alimento amarillo que se hace con leche.', 'Դեղին սնունդ, որ պատրաստում են կաթից։', 'queso'], ['Q', 'e', 'Número 15.', '15 թիվը։', 'quince']],
  [['R', 'e', 'Objeto que te dice la hora.', 'Առարկա, որ ժամն է ասում։', 'reloj'], ['R', 'e', 'Lo que das a alguien en su cumpleaños.', 'Այն, ինչ տալիս ես մեկին ծննդյան օրը։', 'regalo']],
  [['S', 'e', 'Tienda grande donde compras comida.', 'Մեծ խանութ, որտեղ սնունդ ես գնում։', 'supermercado'], ['S', 'e', 'Luz roja, amarilla y verde en la calle.', 'Կարմիր, դեղին և կանաչ լույս փողոցում։', 'semáforo']],
  [['T', 'e', 'Coche con conductor que te lleva a donde quieres por dinero.', 'Վարորդով մեքենա, որ փողի դիմաց տանում է քեզ ուր ուզես։', 'taxi'], ['T', 'e', 'Aparato para llamar a otras personas.', 'Սարք՝ այլ մարդկանց զանգելու համար։', 'teléfono']],
  [['U', 'e', 'El número 1.', '1 թիվը։', 'uno'], ['U', 'e', 'Lo contrario de «primero».', '«Առաջինի» հակառակը։', 'último']],
  [['V', 'e', 'Lugar de la casa por donde entra la luz.', 'Տան մասը, որտեղից լույս է ներս մտնում։', 'ventana'], ['V', 'e', 'Estación del año más calurosa.', 'Տարվա ամենաշոգ եղանակը։', 'verano']],
  [['W', 'c', 'Conexión a internet sin cables.', 'Ինտերնետ կապ առանց լարերի։', 'wifi', 'e'], ['W', 'c', 'Deporte acuático con una tabla y el viento. Wind…', 'Ջրային սպորտ՝ տախտակով և քամով։ Վինդ…', 'windsurf', 'e']],
  [['X', 'c', 'Vehículo con conductor: ta…i.', 'Վարորդով փոխադրամիջոց՝ տա…ի։', 'taxi'], ['X', 'c', 'Prueba que haces en la escuela para ver lo que sabes.', 'Ստուգում, որ անում ես դպրոցում՝ տեսնելու ինչ գիտես։', 'examen']],
  [['Y', 'e', 'Pronombre personal: «… soy Gayane».', 'Անձնական դերանուն․ «… Գայանեն եմ»։', 'yo'], ['Y', 'c', 'Lo contrario de «hoy» y «mañana»: el día anterior.', '«Այսօր»-ի և «վաղվա» հակառակը․ նախորդ օրը։', 'ayer']],
  [['Z', 'e', 'Verdura naranja. Es la nariz del muñeco de nieve.', 'Նարնջագույն բանջարեղեն։ Ձնեմարդու քիթն է։', 'zanahoria'], ['Z', 'e', 'Lo que te pones en los pies.', 'Այն, ինչ հագնում ես ոտքերիդ։', 'zapatos']],
];

// Preguntas tipo test (nivel 1=A2, 2=A2+, 3=B1)
export const QUIZ = [
  { l: 1, q: '¿Cómo se dice «ձյուն» en español?', qhy: 'Ինչպե՞ս է իսպաներեն «ձյուն»։', a: ['nieve', 'lluvia', 'hielo', 'nube'], c: 0 },
  { l: 1, q: 'Yo ___ de Armenia.', qhy: 'Ես Հայաստանից ___։', a: ['soy', 'estoy', 'tengo', 'hay'], c: 0 },
  { l: 1, q: '¿Qué color tiene la nieve?', qhy: 'Ի՞նչ գույն ունի ձյունը։', a: ['blanco', 'rojo', 'verde', 'negro'], c: 0 },
  { l: 1, q: 'En el semáforo rojo, el coche tiene que…', qhy: 'Կարմիր լուսացույցի ժամանակ մեքենան պետք է…', a: ['parar', 'correr', 'girar', 'saltar'], c: 0 },
  { l: 1, q: '¿Qué hora es? — Son las tres y ___.', qhy: 'Ժամը քանիսն է։ — Երեքն անց ___։', a: ['media', 'medio', 'mitad', 'medias'], c: 0 },
  { l: 1, q: 'El contrario de «frío» es…', qhy: '«Սառը»-ի հակառակը…', a: ['caliente', 'blanco', 'nuevo', 'cerca'], c: 0 },
  { l: 1, q: '¿Dónde compras pan y leche?', qhy: 'Որտե՞ղ ես հաց և կաթ գնում։', a: ['en el supermercado', 'en el cine', 'en la estación', 'en la peluquería'], c: 0 },
  { l: 1, q: 'Me ___ mucho el chocolate.', qhy: 'Ինձ շատ է ___ շոկոլադը։', a: ['gusta', 'gustan', 'gusto', 'gustas'], c: 0 },
  { l: 1, q: '¿Cuántos días tiene una semana?', qhy: 'Քանի՞ օր ունի շաբաթը։', a: ['siete', 'cinco', 'diez', 'doce'], c: 0 },
  { l: 1, q: 'Gira a la ___ = Թեքվիր աջ', qhy: '', a: ['derecha', 'izquierda', 'recta', 'arriba'], c: 0 },
  { l: 1, q: '¿Cómo se dice «Շնորհավոր Սուրբ Ծնունդ»?', qhy: '', a: ['¡Feliz Navidad!', '¡Buen provecho!', '¡Buenas noches!', '¡Feliz cumpleaños!'], c: 0 },
  { l: 1, q: 'Mi madre es la ___ de mi abuela.', qhy: 'Մայրս տատիկիս ___ է։', a: ['hija', 'hermana', 'tía', 'prima'], c: 0 },
  { l: 1, q: 'Hoy es lunes. Mañana es…', qhy: 'Այսօր երկուշաբթի է։ Վաղը…', a: ['martes', 'domingo', 'jueves', 'sábado'], c: 0 },
  { l: 1, q: '¿Qué llevas en las manos cuando hace frío?', qhy: 'Ի՞նչ ես հագնում ձեռքերիդ, երբ ցուրտ է։', a: ['guantes', 'zapatos', 'gafas', 'gorro'], c: 0 },
  { l: 2, q: 'Ayer yo ___ al cine con mis amigas.', qhy: 'Երեկ ես ընկերուհիներիս հետ կինո ___։', a: ['fui', 'voy', 'iré', 'iba'], c: 0 },
  { l: 2, q: 'Mañana ___ a nevar en Madrid.', qhy: 'Վաղը Մադրիդում ձյուն ___ գալու։', a: ['va', 'vas', 'voy', 'vamos'], c: 0 },
  { l: 2, q: '¿___ está la Plaza Mayor? — Está cerca de Sol.', qhy: '___ է Մայոր հրապարակը։ — Սոլի մոտ է։', a: ['Dónde', 'Cuándo', 'Cómo', 'Quién'], c: 0 },
  { l: 2, q: 'Este abrigo es ___ caro que el otro.', qhy: 'Այս վերարկուն ___ թանկ է, քան մյուսը։', a: ['más', 'muy', 'mucho', 'tan'], c: 0 },
  { l: 2, q: 'La película ___ a las ocho.', qhy: 'Ֆիլմը ___ ժամը ութին։', a: ['empieza', 'empiezo', 'empiezan', 'empezar'], c: 0 },
  { l: 2, q: 'Estoy ___ porque he trabajado mucho.', qhy: 'Ես ___ եմ, որովհետև շատ եմ աշխատել։', a: ['cansada', 'cansado de', 'cansar', 'cansancio'], c: 0 },
  { l: 2, q: 'En el restaurante, al final pides…', qhy: 'Ռեստորանում վերջում խնդրում ես…', a: ['la cuenta', 'la carta', 'el menú del día', 'la mesa'], c: 0 },
  { l: 2, q: 'Hace dos horas que ___ esperando el autobús.', qhy: 'Երկու ժամ է, ինչ ___ ավտոբուսին սպասելիս։', a: ['estoy', 'soy', 'tengo', 'hay'], c: 0 },
  { l: 2, q: '¿Has ___ alguna vez churros con chocolate?', qhy: 'Երբևէ ___ չուրոս շոկոլադով։', a: ['comido', 'comer', 'comiste', 'comes'], c: 0 },
  { l: 2, q: 'El pasajero ha olvidado su bolso. «Olvidar» significa…', qhy: '«Olvidar» նշանակում է…', a: ['մոռանալ', 'գտնել', 'գնել', 'կորցնել'], c: 0 },
  { l: 2, q: 'Abróchate el ___ antes de conducir.', qhy: 'Ամրացրու ___ նախքան վարելը։', a: ['cinturón', 'abrigo', 'zapato', 'volante'], c: 0 },
  { l: 2, q: '¿Cuál de estos NO es un medio de transporte?', qhy: 'Սրանցից ո՞րը փոխադրամիջոց ՉԷ։', a: ['la bufanda', 'el metro', 'el autobús', 'el tren'], c: 0 },
  { l: 2, q: 'Si tienes frío, puedes tomar un chocolate…', qhy: 'Եթե մրսում ես, կարող ես խմել … շոկոլադ։', a: ['caliente', 'frío', 'helado', 'congelado'], c: 0 },
  { l: 2, q: 'Para ir a Toledo en tren, vas a la estación de…', qhy: 'Գնացքով Տոլեդո գնալու համար գնում ես … կայարան։', a: ['Atocha', 'Retiro', 'Sol', 'Gran Vía'], c: 0 },
  { l: 3, q: 'Cuando ___ pequeña, vivía en Ereván.', qhy: 'Երբ ___ փոքր, ապրում էի Երևանում։', a: ['era', 'fui', 'soy', 'seré'], c: 0 },
  { l: 3, q: 'Espero que mañana ___ sol.', qhy: 'Հուսով եմ՝ վաղը արև ___։', a: ['haga', 'hace', 'hará', 'hizo'], c: 0 },
  { l: 3, q: 'Si tuviera dinero, ___ un coche nuevo.', qhy: 'Եթե փող ունենայի, նոր մեքենա ___։', a: ['compraría', 'compro', 'compré', 'compraré'], c: 0 },
  { l: 3, q: 'Me dijo que ___ cansada.', qhy: 'Ինձ ասաց, որ ___ հոգնած։', a: ['estaba', 'está', 'estará', 'esté'], c: 0 },
  { l: 3, q: '¿Qué significa «echar de menos»?', qhy: '«Echar de menos» ի՞նչ է նշանակում։', a: ['կարոտել', 'նետել', 'պակասեցնել', 'մոռանալ'], c: 0 },
  { l: 3, q: 'Llevo tres años ___ español.', qhy: 'Երեք տարի է՝ իսպաներեն եմ ___։', a: ['estudiando', 'estudiar', 'estudio', 'estudiado'], c: 0 },
  { l: 3, q: 'Elige la frase correcta:', qhy: 'Ընտրիր ճիշտ նախադասությունը։', a: ['Se me ha olvidado la llave.', 'Me se ha olvidado la llave.', 'Se ha me olvidado la llave.', 'Olvidado me se ha la llave.'], c: 0 },
  { l: 3, q: 'Ojalá ___ nieve en Navidad.', qhy: 'Երանի Սուրբ Ծննդին ձյուն ___։', a: ['haya', 'hay', 'había', 'habrá'], c: 0 },
  { l: 3, q: '«Estar en las nubes» significa…', qhy: '«Ամպերի մեջ լինել» նշանակում է…', a: ['ցրված լինել, չկենտրոնանալ', 'ինքնաթիռով թռչել', 'շատ ուրախ լինել', 'անձրևի տակ լինել'], c: 0 },
  { l: 3, q: 'Cuando llegues a casa, ___ me.', qhy: 'Երբ տուն հասնես, ___ ինձ։', a: ['llámame', 'llamas', 'llamaste', 'llamarás'], c: 0, fix: true },
  { l: 3, q: 'No creo que el museo ___ abierto hoy.', qhy: 'Չեմ կարծում, որ թանգարանն այսօր բաց ___։', a: ['esté', 'está', 'estaba', 'estará'], c: 0 },
  { l: 3, q: 'La Gran Vía es la calle ___ famosa de Madrid.', qhy: 'Գրան Վիան Մադրիդի ___ հայտնի փողոցն է։', a: ['más', 'muy', 'tan', 'mucho'], c: 0 },
];
QUIZ.forEach(q => { if (q.fix) { q.q = 'Cuando llegues a casa, ___.'; q.a = ['llámame', 'me llamas ayer', 'llamaste', 'me llamaba']; } });

// Escucha: palabras que se parecen
export const LISTEN = [
  ['perro', 'pero', 'pelo', 'peso', 'շուն'], ['casa', 'caza', 'cara', 'capa', 'տուն'], ['nieve', 'nueve', 'nave', 'niebla', 'ձյուն'], ['coche', 'noche', 'leche', 'coge', 'մեքենա'],
  ['hielo', 'cielo', 'pelo', 'yelo', 'սառույց'], ['playa', 'plaza', 'plata', 'placa', 'լողափ'], ['bufanda', 'bufando', 'banda', 'fundas', 'շարֆ'], ['zapato', 'zapata', 'sapo', 'pato', 'կոշիկ'],
  ['regalo', 'relago', 'regla', 'galo', 'նվեր'], ['ventana', 'semana', 'mañana', 'banana', 'պատուհան'], ['tienda', 'tiempo', 'tiene', 'tienes', 'խանութ'], ['calle', 'calle', 'caye', 'cale', 'փողոց'],
  ['estrella', 'estrecha', 'estela', 'botella', 'աստղ'], ['llave', 'lave', 'yave', 'nave', 'բանալի'], ['árbol', 'arbor', 'ábrelo', 'alba', 'ծառ'], ['abrigo', 'amigo', 'abrigó', 'ombligo', 'վերարկու'],
  ['patinar', 'patines', 'pintar', 'patear', 'չմշկասահել'], ['semáforo', 'metáfora', 'semana', 'sémola', 'լուսացույց'], ['chocolate', 'chocolatera', 'chocante', 'colate', 'շոկոլադ'], ['muñeco', 'muñeca', 'muñeco', 'mueco', 'տիկնիկ'],
].map(r => r[0] === r[1] ? [r[0], 'caye', 'cale', 'calé', r[4]] : r);

// Construye frases (orden correcto)
export const SENTENCES = [
  ['Abróchate el cinturón, por favor.', 'Ամրացրու գոտին, խնդրում եմ։'],
  ['Está nevando mucho en Madrid.', 'Մադրիդում շատ ձյուն է գալիս։'],
  ['Vamos a hacer un muñeco de nieve.', 'Եկեք ձնեմարդ պատրաստենք։'],
  ['¿Adónde quiere ir usted?', 'Ո՞ւր եք ուզում գնալ։'],
  ['Gira a la derecha en el semáforo.', 'Լուսացույցի մոտ թեքվիր աջ։'],
  ['Me gusta mucho el chocolate caliente.', 'Ինձ շատ է դուր գալիս տաք շոկոլադը։'],
  ['Mañana voy a patinar con mis amigas.', 'Վաղը ընկերուհիներիս հետ չմշկասահելու եմ գնում։'],
  ['¿Cuánto cuesta este abrigo rosa?', 'Որքա՞ն արժե այս վարդագույն վերարկուն։'],
  ['El autobús llega en cinco minutos.', 'Ավտոբուսը հինգ րոպեից կհասնի։'],
  ['Quería un billete de ida y vuelta.', 'Կցանկանայի գնալու և վերադառնալու տոմս։'],
  ['Ayer fui al cine con mi hermana.', 'Երեկ քրոջս հետ կինո գնացի։'],
  ['¿Puedo pagar con tarjeta?', 'Կարո՞ղ եմ վճարել քարտով։'],
  ['La estación está al lado del parque.', 'Կայարանը այգու կողքին է։'],
  ['Hoy hace mucho frío y está nublado.', 'Այսօր շատ ցուրտ է և ամպամած։'],
  ['Mi gata se llama Nieve.', 'Իմ կատուն կոչվում է Նիևե։'],
  ['Siempre llevo bufanda en invierno.', 'Ձմռանը միշտ շարֆ եմ կրում։'],
  ['Si nieva mañana, iremos al Retiro.', 'Եթե վաղը ձյուն գա, կգնանք Ռետիրո։'],
  ['Espero que te guste el regalo.', 'Հուսով եմ՝ նվերը քեզ դուր կգա։'],
];

// Corrige los errores
export const GRAMMAR = [
  { bad: 'Yo soy cansada.', ok: 'Yo estoy cansada.', alt: ['Yo tengo cansada.', 'Yo hay cansada.'], why: 'Ժամանակավոր վիճակի համար օգտագործում ենք «estar»։' },
  { bad: 'Me gustan el chocolate.', ok: 'Me gusta el chocolate.', alt: ['Me gusto el chocolate.', 'Yo gusta el chocolate.'], why: 'Եզակի առարկայի դեպքում՝ «gusta»։' },
  { bad: 'Ayer voy al cine.', ok: 'Ayer fui al cine.', alt: ['Ayer iré al cine.', 'Ayer vamos al cine yo.'], why: '«Ayer» (երեկ) բառի հետ օգտագործում ենք անցյալ ժամանակ՝ «fui»։' },
  { bad: 'La problema es grande.', ok: 'El problema es grande.', alt: ['Lo problema es grande.', 'Las problema es grande.'], why: '«Problema» բառը արական սեռի է՝ «el problema»։' },
  { bad: 'Tengo 15 años de edad y soy en Madrid.', ok: 'Tengo 15 años y estoy en Madrid.', alt: ['Soy 15 años y estoy en Madrid.', 'Tengo 15 años y hay en Madrid.'], why: 'Գտնվելու վայրի համար՝ «estar»։' },
  { bad: 'Hay mucho gente en la calle.', ok: 'Hay mucha gente en la calle.', alt: ['Hay muchos gente en la calle.', 'Es mucha gente en la calle.'], why: '«Gente» բառը իգական սեռի է՝ «mucha gente»։' },
  { bad: 'Vamos a el parque.', ok: 'Vamos al parque.', alt: ['Vamos en el parque.', 'Vamos a la parque.'], why: '«a + el» = «al»։' },
  { bad: 'El agua está fría y la mano también está frío.', ok: 'El agua está fría y la mano también está fría.', alt: ['La agua está fría y el mano está frío.', 'El agua está frío y la mano está frío.'], why: '«Mano» բառը իգական սեռի է, թեև վերջանում է -o-ով։' },
  { bad: 'Mañana he ido al médico.', ok: 'Mañana voy a ir al médico.', alt: ['Mañana fui al médico.', 'Mañana iba al médico.'], why: 'Ապագայի համար՝ «voy a + ինֆինիտիվ»։' },
  { bad: 'Yo sabo hablar español.', ok: 'Yo sé hablar español.', alt: ['Yo sabe hablar español.', 'Yo conozco hablar español.'], why: '«Saber» բայի առաջին դեմքը անկանոն է՝ «sé»։' },
  { bad: 'Busco por mis llaves.', ok: 'Busco mis llaves.', alt: ['Busco para mis llaves.', 'Busco a mis llaves de.'], why: '«Buscar» բայից հետո նախդիր պետք չէ։' },
  { bad: 'Es la una y cuarto, son tarde.', ok: 'Es la una y cuarto, es tarde.', alt: ['Son la una y cuarto, son tarde.', 'Está la una y cuarto, está tarde.'], why: '«Es tarde» — ուշ է։' },
  { bad: 'Espero que mañana hace sol.', ok: 'Espero que mañana haga sol.', alt: ['Espero que mañana hará sol.', 'Espero que mañana hacer sol.'], why: '«Espero que» արտահայտությունից հետո՝ subjuntivo։' },
  { bad: 'Si tengo dinero, compraría un coche.', ok: 'Si tuviera dinero, compraría un coche.', alt: ['Si tendría dinero, compraría un coche.', 'Si tengo dinero, compré un coche.'], why: 'Անիրական պայման․ «si + imperfecto de subjuntivo», «condicional»։' },
];

// Lógica
export const LOGIC = [
  { q: 'Ana es más alta que Marta. Marta es más alta que Luis. ¿Quién es el más bajo?', hy: 'Աննան ավելի բարձրահասակ է, քան Մարտան։ Մարտան ավելի բարձր է, քան Լուիսը։ Ո՞վ է ամենացածրը։', a: ['Luis', 'Ana', 'Marta', 'Nadie'], c: 0 },
  { q: 'El tren sale a las 10:30 y el viaje dura 45 minutos. ¿A qué hora llega?', hy: 'Գնացքը մեկնում է 10:30-ին, ճանապարհը տևում է 45 րոպե։ Ժամը քանիսի՞ն կհասնի։', a: ['A las once y cuarto', 'A las once menos cuarto', 'A las doce', 'A las diez y media'], c: 0 },
  { q: 'Tengo 20 euros. Compro un chocolate de 4,50 € y un libro de 12 €. ¿Cuánto dinero me queda?', hy: 'Ունեմ 20 եվրո։ Գնում եմ 4,50 եվրոյանոց շոկոլադ և 12 եվրոյանոց գիրք։ Որքա՞ն փող է մնում։', a: ['3,50 €', '4,50 €', '8 €', '2,50 €'], c: 0 },
  { q: 'Hoy es miércoles. ¿Qué día fue anteayer?', hy: 'Այսօր չորեքշաբթի է։ Ո՞ր օրն էր երեկ չէ առաջին օրը։', a: ['lunes', 'martes', 'domingo', 'viernes'], c: 0 },
  { q: 'En una caja hay 3 bolas rojas y 5 bolas blancas. Saco una. ¿De qué color es más probable que sea?', hy: 'Տուփում կա 3 կարմիր և 5 սպիտակ գնդակ։ Հանում եմ մեկը։ Ո՞ր գույնի լինելն է ավելի հավանական։', a: ['blanca', 'roja', 'verde', 'igual'], c: 0 },
  { q: 'Si todos los gatos de Gayane son blancos y Nieve es una gata de Gayane, entonces Nieve es…', hy: 'Եթե Գայանեի բոլոր կատուները սպիտակ են, և Նիևեն Գայանեի կատուն է, ուրեմն Նիևեն…', a: ['blanca', 'negra', 'gris', 'no se sabe'], c: 0 },
  { q: 'Un taxi recorre 2 km en 4 minutos. ¿Cuántos km recorre en 12 minutos a la misma velocidad?', hy: 'Տաքսին 4 րոպեում անցնում է 2 կմ։ Քանի՞ կմ կանցնի 12 րոպեում նույն արագությամբ։', a: ['6 km', '8 km', '4 km', '3 km'], c: 0 },
  { q: 'Sofía tiene el doble de años que su hermano. Su hermano tiene 7 años. ¿Cuántos años tiene Sofía?', hy: 'Սոֆիան իր եղբորից երկու անգամ մեծ է։ Եղբայրը 7 տարեկան է։ Քանի՞ տարեկան է Սոֆիան։', a: ['14', '9', '12', '7'], c: 0 },
  { q: '¿Qué número sigue? 2, 4, 8, 16, …', hy: 'Ո՞ր թիվն է հաջորդում։ 2, 4, 8, 16, …', a: ['32', '24', '18', '20'], c: 0 },
  { q: 'Carmen llega antes que Pablo. Hugo llega después que Pablo. ¿Quién llega el último?', hy: 'Կարմենը գալիս է Պաբլոյից առաջ։ Ուգոն գալիս է Պաբլոյից հետո։ Ո՞վ է գալիս վերջինը։', a: ['Hugo', 'Carmen', 'Pablo', 'Todos a la vez'], c: 0 },
];

// Crucigrama: palabras con pista
export const CROSSWORD_SETS = [
  [['NIEVE', 'Cae del cielo en invierno.', 'Ձմռանը թափվում է երկնքից։'], ['COCHE', 'Lo conduces por la calle.', 'Վարում ես փողոցով։'], ['HIELO', 'Agua congelada.', 'Սառած ջուր։'], ['TAXI', 'Coche que lleva pasajeros.', 'Ուղևորներ տեղափոխող մեքենա։'], ['BUFANDA', 'Para el cuello cuando hace frío.', 'Ցրտին՝ վզի համար։'], ['ABRIGO', 'Ropa de invierno larga.', 'Ձմեռային երկար հագուստ։']],
  [['REGALO', 'Lo das en Navidad o en un cumpleaños.', 'Տալիս ես Սուրբ Ծննդին կամ ծննդյան օրը։'], ['ESTRELLA', 'Brilla en el cielo y en lo alto del árbol.', 'Փայլում է երկնքում և ծառի գագաթին։'], ['ARBOL', 'Lo decoramos en Navidad.', 'Զարդարում ենք Սուրբ Ծննդին։'], ['TURRON', 'Dulce típico de Navidad en España.', 'Իսպանիայում Սուրբ Ծննդյան բնորոշ քաղցրավենիք։'], ['LUCES', 'Brillan en las calles por la noche.', 'Փայլում են փողոցներում գիշերը։'], ['FIESTA', 'Celebración con música y amigos.', 'Տոնակատարություն երաժշտությամբ և ընկերներով։']],
  [['PARQUE', 'El Retiro es un…', 'Ռետիրոն … է։'], ['PLAZA', 'Lugar abierto en la ciudad. La … Mayor.', 'Բաց վայր քաղաքում։ … Մայոր։'], ['CALLE', 'Por ella caminas y conduces.', 'Դրանով քայլում ես և վարում։'], ['METRO', 'Tren que va bajo la ciudad.', 'Գնացք, որ գնում է քաղաքի տակով։'], ['CINE', 'Lugar para ver películas.', 'Ֆիլմեր դիտելու վայր։'], ['PALACIO', 'Casa del rey.', 'Թագավորի տունը։']],
];

// Objetos escondidos (en casa de Gayane)
export const HIDDEN = [
  { id: 'llaves', es: 'Busca las llaves: están debajo de la mesa del comedor.', hy: 'Գտիր բանալիները․ ճաշասեղանի տակ են։', pos: [5, 0.05, -2.5], shape: 'keys' },
  { id: 'gafas', es: 'Busca las gafas: están encima del sofá.', hy: 'Գտիր ակնոցը․ բազմոցի վրա է։', pos: [-3.3, 0.55, -4.6], shape: 'glasses' },
  { id: 'libro', es: 'Busca el libro: está al lado de la cama.', hy: 'Գտիր գիրքը․ մահճակալի կողքին է։', pos: [6, 0.05, 2.4], shape: 'book' },
  { id: 'movil', es: 'Busca el móvil: está delante del televisor.', hy: 'Գտիր բջջայինը․ հեռուստացույցի առջևում է։', pos: [-4, 0.05, -6.3], shape: 'phone' },
  { id: 'guante', es: 'Busca el guante: está detrás del árbol de Navidad.', hy: 'Գտիր ձեռնոցը․ տոնածառի հետևում է։', pos: [-8.3, 0.05, -6.4], shape: 'glove' },
  { id: 'taza', es: 'Busca la taza: está encima de la cocina.', hy: 'Գտիր բաժակը․ վառարանի վրա է։', pos: [6.6, 0.97, -6.6], shape: 'cup' },
  { id: 'pelota', es: 'Busca la pelota de Nieve: está debajo de la mesita.', hy: 'Գտիր Նիևեի գնդակը․ փոքր սեղանի տակ է։', pos: [-4, 0.06, -2.6], shape: 'ball' },
];

// Instrucciones de baile
export const DANCE_MOVES = {
  brazos: { es: 'Levanta los brazos.', hy: 'Բարձրացրու ձեռքերդ։', key: 'ArrowUp', icon: '⬆' },
  atras: { es: 'Da un paso hacia atrás.', hy: 'Մի քայլ հետ արա։', key: 'ArrowDown', icon: '⬇' },
  izquierda: { es: 'Paso a la izquierda.', hy: 'Քայլ դեպի ձախ։', key: 'ArrowLeft', icon: '⬅' },
  derecha: { es: 'Paso a la derecha.', hy: 'Քայլ դեպի աջ։', key: 'ArrowRight', icon: '➡' },
  girar: { es: 'Gira lentamente.', hy: 'Դանդաղ պտտվիր։', key: 'ArrowUp', icon: '⬆' },
  piernaDer: { es: 'Mueve la pierna derecha.', hy: 'Շարժիր աջ ոտքդ։', key: 'ArrowRight', icon: '➡' },
  piernaIzq: { es: 'Mueve la pierna izquierda.', hy: 'Շարժիր ձախ ոտքդ։', key: 'ArrowLeft', icon: '⬅' },
  palmas: { es: '¡Palmas! Da palmas arriba.', hy: 'Ծափե՛ր։ Ծափ տուր վերևում։', key: 'ArrowUp', icon: '⬆' },
  zapateado: { es: 'Zapatea con fuerza.', hy: 'Ուժեղ թփթփացրու ոտքերդ։', key: 'ArrowDown', icon: '⬇' },
  cadera: { es: 'Mueve la cadera.', hy: 'Շարժիր կոնքդ։', key: 'ArrowDown', icon: '⬇' },
  salto: { es: '¡Salta!', hy: 'Ցատկի՛ր։', key: 'ArrowUp', icon: '⬆' },
  robot: { es: 'Haz el robot.', hy: 'Արա ռոբոտի շարժումը։', key: 'ArrowLeft', icon: '⬅' },
  ola: { es: 'Haz la ola con los brazos.', hy: 'Ալիք արա ձեռքերով։', key: 'ArrowRight', icon: '➡' },
  adelante: { es: 'Da un paso hacia delante.', hy: 'Մի քայլ առաջ արա։', key: 'ArrowUp', icon: '⬆' },
};
export const DANCE_STYLES = {
  flamenco: { es: 'Flamenco', hy: 'Ֆլամենկո', station: 'flamenco', moves: ['palmas', 'zapateado', 'girar', 'brazos', 'piernaDer', 'atras'], bpm: 112, div: 3 },
  bachata: { es: 'Bachata', hy: 'Բաչատա', station: 'bachata', moves: ['cadera', 'izquierda', 'derecha', 'girar', 'adelante', 'atras'], bpm: 128, div: 2 },
  salsa: { es: 'Salsa', hy: 'Սալսա', station: 'salsa', moves: ['adelante', 'atras', 'girar', 'cadera', 'brazos', 'derecha'], bpm: 180, div: 4 },
  hiphop: { es: 'Hip-hop', hy: 'Հիփ-հոփ', station: 'hiphop', moves: ['robot', 'salto', 'piernaIzq', 'piernaDer', 'brazos', 'atras'], bpm: 92, div: 4 },
  moderno: { es: 'Baile moderno', hy: 'Ժամանակակից պար', station: 'moderno', moves: ['ola', 'girar', 'brazos', 'salto', 'izquierda', 'derecha'], bpm: 118, div: 4 },
};
