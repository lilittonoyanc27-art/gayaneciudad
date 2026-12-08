// Contenidos de diálogos (español + armenio)
import { R, W, N } from './dialogue.js';
import { LOCS } from '../world/layout.js';

export const pick = a => a[Math.floor(Math.random() * a.length)];

export function greeting(hour) {
  if (hour < 12.5) return { es: 'Buenos días', hy: 'Բարի լույս' };
  if (hour < 20.5) return { es: 'Buenas tardes', hy: 'Բարի օր' };
  return { es: 'Buenas noches', hy: 'Բարի երեկո' };
}

export const PASSENGERS = [
  { name: 'Señora Pilar', gender: 'f', female: true, age: 'old', hyName: 'տիկին Պիլար' },
  { name: 'Don Manuel', gender: 'm', female: false, age: 'old', hyName: 'դոն Մանուել' },
  { name: 'Lucía', gender: 'f', female: true, hyName: 'Լուսիա' },
  { name: 'Carlos', gender: 'm', female: false, hyName: 'Կառլոս' },
  { name: 'Marta', gender: 'f', female: true, hyName: 'Մարտա' },
  { name: 'Javier', gender: 'm', female: false, hyName: 'Խավիեր' },
  { name: 'Elena', gender: 'f', female: true, hyName: 'Ելենա' },
  { name: 'Diego', gender: 'm', female: false, hyName: 'Դիեգո' },
  { name: 'Sofía', gender: 'f', female: true, hyName: 'Սոֆիա' },
  { name: 'Pablo', gender: 'm', female: false, hyName: 'Պաբլո' },
  { name: 'Carmen', gender: 'f', female: true, hyName: 'Կարմեն' },
  { name: 'Hugo', gender: 'm', female: false, hyName: 'Ուգո' },
];

// Conversación durante el viaje (aleatoria)
export const SMALLTALK = [
  { q: N('', '¿Hace frío hoy, verdad?', 'Այսօր ցուրտ է, չէ՞։'), me: [R('Sí, hace mucho frío. Está nevando.', 'Այո, շատ ցուրտ է։ Ձյուն է գալիս։'), W('Sí, hace mucho calor. Vamos a la playa.', 'Այո, շատ շոգ է։ Գնանք լողափ։'), W('No, tengo dos hermanos.', 'Ոչ, ես երկու եղբայր ունեմ։')] },
  { q: N('', '¿Es usted de Madrid?', 'Դուք Մադրիդի՞ց եք։'), me: [R('No, soy de Armenia, pero vivo en Madrid.', 'Ոչ, ես Հայաստանից եմ, բայց ապրում եմ Մադրիդում։'), W('Sí, soy un taxi.', 'Այո, ես տաքսի եմ։'), W('Me gusta el chocolate.', 'Ես սիրում եմ շոկոլադ։')] },
  { q: N('', '¿Puede poner un poco de música?', 'Կարո՞ղ եք մի քիչ երաժշտություն միացնել։'), me: [R('¡Claro! ¿Qué música le gusta?', 'Իհարկե։ Ինչպիսի՞ երաժշտություն եք սիրում։'), W('No, no tengo hambre.', 'Ոչ, ես սոված չեմ։'), W('Gire a la izquierda, por favor.', 'Թեքվեք ձախ, խնդրում եմ։')], after: N('', 'Me encanta el flamenco.', 'Ես շատ եմ սիրում ֆլամենկո։'), action: 'radio' },
  { q: N('', '¿Conoce un buen restaurante por aquí?', 'Այստեղ լավ ռեստորան գիտե՞ք։'), me: [R('Sí, Casa Lucía es muy bueno. Tiene una paella riquísima.', 'Այո, Casa Lucía-ն շատ լավն է։ Շատ համեղ պաելյա ունի։'), W('Sí, es un supermercado muy grande.', 'Այո, դա շատ մեծ սուպերմարկետ է։'), W('No sé conducir.', 'Ես չգիտեմ մեքենա վարել։')] },
  { q: N('', '¿Lleva mucho tiempo trabajando de taxista?', 'Վաղո՞ւց եք աշխատում որպես տաքսիստ։'), me: [R('No, solo unas semanas. ¡Me encanta!', 'Ոչ, ընդամենը մի քանի շաբաթ։ Շատ եմ սիրում։'), W('Sí, tengo quince años de taxi.', 'Այո, ես տաքսիի տասնհինգ տարեկան եմ։'), W('Es de color rosa.', 'Այն վարդագույն է։')] },
  { q: N('', '¿Qué va a hacer en Navidad?', 'Ի՞նչ եք անելու Սուրբ Ծննդին։'), me: [R('Voy a cenar con mi familia y mis amigos.', 'Ընթրելու եմ ընտանիքիս և ընկերներիս հետ։'), W('Voy a cenar con mi coche.', 'Ընթրելու եմ մեքենայիս հետ։'), W('Ayer fui a la playa.', 'Երեկ գնացի լողափ։')] },
  { q: N('', '¿Le gusta la nieve?', 'Ձեզ դուր գալի՞ս է ձյունը։'), me: [R('Sí, me encanta. Ayer hice un muñeco de nieve.', 'Այո, շատ եմ սիրում։ Երեկ ձնեմարդ սարքեցի։'), W('Sí, me gusta comer nieve con arroz.', 'Այո, սիրում եմ ձյուն ուտել բրնձով։'), W('No, es martes.', 'Ոչ, երեքշաբթի է։')] },
  { q: N('', '¿Podemos ir un poco más rápido? Tengo prisa.', 'Կարո՞ղ ենք մի քիչ ավելի արագ գնալ։ Շտապում եմ։'), me: [R('Lo siento, con la nieve tengo que conducir con cuidado.', 'Ներողություն, ձյան պատճառով պետք է զգույշ վարեմ։'), W('Sí, vamos a ir a doscientos kilómetros por hora.', 'Այո, կգնանք ժամը երկու հարյուր կիլոմետր արագությամբ։'), W('No, estoy comiendo.', 'Ոչ, ես ուտում եմ։')] },
];

export function taxiPickupLines(p, dest, mins, hour) {
  const g = greeting(hour);
  return [
    N(p.name, `${g.es}. ¿Es usted mi conductora?`, `${g.hy}։ Դուք իմ վարորդն եք՞։`, p.gender),
    { me: [R(`Sí, ${g.es.toLowerCase()}. ¿Adónde quiere ir?`, `Այո, ${g.hy.toLowerCase()}։ Ո՞ւր եք ցանկանում գնալ։`), W('No, gracias. Adiós.', 'Ոչ, շնորհակալություն։ Ցտեսություն։'), W('Sí, tengo mucha hambre.', 'Այո, ես շատ սոված եմ։')] },
    N(p.name, `A ${dest.es}, por favor.`, `${dest.hy}, խնդրում եմ։`, p.gender),
    { me: [R('Perfecto. Abróchese el cinturón, por favor.', 'Հիանալի է։ Ամրացրեք գոտին, խնդրում եմ։'), W('Perfecto. Abra la ventana y salte.', 'Հիանալի է։ Բացեք պատուհանը և ցատկեք։'), W('¿Cuántos años tiene su perro?', 'Քանի՞ տարեկան է ձեր շունը։')] },
    N(p.name, '¿Cuánto tardaremos en llegar?', 'Որքա՞ն ժամանակում կհասնենք։', p.gender),
    { me: [R(`Unos ${mins} minutos, más o menos.`, `Մոտ ${mins} րոպե։`), W(`Son ${mins} euros con cincuenta.`, `${mins} եվրո հիսուն է։`), W('Está nevando mucho.', 'Շատ ձյուն է գալիս։')] },
    N(p.name, '¡Genial! Muchas gracias.', 'Հիանալի է։ Շատ շնորհակալություն։', p.gender),
  ];
}

export function taxiArrivalLines(p, fare, hour) {
  const card = Math.random() < 0.5;
  return [
    { me: [R(`Ya hemos llegado. Son ${fare} euros, por favor.`, `Արդեն հասանք։ ${fare} եվրո է, խնդրում եմ։`), W('Todavía no hemos salido de casa.', 'Մենք դեռ տանից դուրս չենք եկել։'), W('Buenas noches, ¿qué desea tomar?', 'Բարի երեկո, ի՞նչ կցանկանաք խմել։')] },
    card ? N(p.name, '¿Puedo pagar con tarjeta?', 'Կարո՞ղ եմ վճարել քարտով։', p.gender) : N(p.name, 'Aquí tiene. Quédese con el cambio.', 'Ահա, խնդրեմ։ Մանրը թողեք ձեզ։', p.gender),
    card ? { me: [R('Sí, claro. Puede pagar con tarjeta.', 'Այո, իհարկե։ Կարող եք վճարել քարտով։'), W('No, solo acepto patatas.', 'Ոչ, ընդունում եմ միայն կարտոֆիլ։'), W('Sí, la tarjeta es azul.', 'Այո, քարտը կապույտ է։')] } : { me: [R('¡Muchas gracias! Es usted muy amable.', 'Շատ շնորհակալություն։ Դուք շատ բարի եք։'), W('No, gracias. No me gusta el dinero.', 'Ոչ, շնորհակալություն։ Ես փող չեմ սիրում։'), W('De nada. ¿Cómo se llama tu gato?', 'Չարժե։ Ինչպե՞ս է կոչվում կատուդ։')] },
    { me: [R(hour < 20 ? '¡Que tenga un buen día!' : '¡Que tenga una buena noche!', hour < 20 ? 'Լավ օր եմ մաղթում։' : 'Բարի գիշեր եմ մաղթում։'), W('¡Hasta ayer!', 'Մինչ երեկ։'), W('¡Feliz cumpleaños, abuelo!', 'Ծնունդդ շնորհավոր, պապի։')] },
    N(p.name, '¡Igualmente! Adiós.', 'Նույնը ձեզ։ Ցտեսություն։', p.gender),
  ];
}

// Situaciones especiales
export const TAXI_SITUATIONS = {
  cambio: (p, newDest) => [
    N(p.name, 'Perdone, he cambiado de idea. ¿Podemos ir a otro sitio?', 'Ներեցեք, ես փոխեցի միտքս։ Կարո՞ղ ենք այլ տեղ գնալ։', p.gender),
    { me: [R('Claro, ningún problema. ¿Adónde quiere ir?', 'Իհարկե, խնդիր չկա։ Ո՞ւր եք ուզում գնալ։'), W('No. Bájese ahora mismo.', 'Ոչ։ Իջեք հենց հիմա։'), W('Sí, tengo dos gatos.', 'Այո, ունեմ երկու կատու։')] },
    N(p.name, `Mejor a ${newDest.es}, por favor.`, `Ավելի լավ է՝ ${newDest.hy}, խնդրում եմ։`, p.gender),
    { me: [R('Perfecto. Cambio la ruta en el GPS.', 'Հիանալի է։ Փոխում եմ երթուղին GPS-ում։'), W('Perfecto. Apago el coche.', 'Հիանալի է։ Անջատում եմ մեքենան։'), W('¿Dónde está la playa?', 'Որտե՞ղ է լողափը։')] },
  ],
  tienda: (p) => [
    N(p.name, '¿Podemos parar un momento en una tienda? Necesito comprar agua.', 'Կարո՞ղ ենք մի պահ կանգնել խանութի մոտ։ Պետք է ջուր գնեմ։', p.gender),
    { me: [R('Sí, claro. Paro un momento y la espero.', 'Այո, իհարկե։ Մի պահ կկանգնեմ և կսպասեմ ձեզ։'), W('No, el agua está prohibida en Madrid.', 'Ոչ, ջուրն արգելված է Մադրիդում։'), W('Sí, compro un coche nuevo.', 'Այո, նոր մեքենա եմ գնում։')] },
  ],
  tiendaVuelta: (p) => [
    N(p.name, 'Ya estoy. Gracias por esperar.', 'Արդեն եկա։ Շնորհակալություն սպասելու համար։', p.gender),
    { me: [R('De nada. ¡Seguimos!', 'Չարժե։ Շարունակում ենք։'), W('¿Quién es usted?', 'Ո՞վ եք դուք։'), W('Hasta mañana.', 'Մինչ վաղը։')] },
  ],
  equivocada: (p, newDest) => [
    N(p.name, '¡Uy! Lo siento mucho, esta no es la dirección correcta. Me he equivocado.', 'Վա՜յ։ Շատ ներողություն, սա ճիշտ հասցեն չէ։ Ես սխալվել եմ։', p.gender),
    { me: [R('No pasa nada. ¿Cuál es la dirección correcta?', 'Ոչինչ։ Ո՞րն է ճիշտ հասցեն։'), W('Muy bien, entonces adiós.', 'Շատ լավ, ուրեմն ցտեսություն։'), W('¡Qué bonito es tu jersey!', 'Ինչ գեղեցիկ է սվիտերդ։')] },
    N(p.name, `Es en ${newDest.es}. ¡Perdone!`, `${newDest.hy}-ում է։ Ներեցեք։`, p.gender),
  ],
  tarde: (p) => [
    N(p.name, '¡Hola! Perdone el retraso. ¿Lleva mucho tiempo esperando?', 'Բարև։ Ներեցեք ուշանալու համար։ Վաղո՞ւց եք սպասում։', p.gender),
    { me: [R('No se preocupe, solo unos minutos.', 'Մի անհանգստացեք, ընդամենը մի քանի րոպե։'), W('Sí, tres años.', 'Այո, երեք տարի։'), W('Llego tarde a la escuela.', 'Ես ուշանում եմ դպրոց։')] },
  ],
  bolso: (p) => [
    N(p.name, '¡Hola! Soy yo, la persona del taxi. ¡Creo que he olvidado mi bolso en su coche!', 'Բարև։ Ես եմ, տաքսու ուղևորը։ Կարծես պայուսակս թողել եմ ձեր մեքենայում։', p.gender),
    { me: [R('Sí, aquí está. Se lo llevo ahora mismo.', 'Այո, այստեղ է։ Հենց հիմա կբերեմ ձեզ։'), W('No, aquí hay un elefante.', 'Ոչ, այստեղ փիղ կա։'), W('Mi bolso es más bonito.', 'Իմ պայուսակն ավելի գեղեցիկ է։')] },
    N(p.name, '¡Mil gracias! Le espero en el mismo sitio.', 'Հազար շնորհակալություն։ Ձեզ կսպասեմ նույն տեղում։', p.gender),
  ],
  bolsoEntrega: (p) => [
    { me: [R('Aquí tiene su bolso.', 'Ահա ձեր պայուսակը։'), W('Aquí tiene su pizza.', 'Ահա ձեր պիցցան։'), W('Este bolso es mío.', 'Այս պայուսակն իմն է։')] },
    N(p.name, '¡Qué alivio! Tome, una propina por su amabilidad.', 'Ինչ թեթևություն։ Վերցրեք, թեյավճար՝ ձեր բարության համար։', p.gender),
  ],
};

// Preguntar el camino (respuestas generadas por la ruta real)
export function directionsText(instr, destName) {
  const parts = [];
  if (!instr.length) parts.push({ es: 'Sigue todo recto y lo verás.', hy: 'Շարունակիր ուղիղ և կտեսնես։' });
  const ord = ['primera', 'segunda', 'tercera', 'cuarta', 'quinta'];
  const ordHy = ['առաջին', 'երկրորդ', 'երրորդ', 'չորրորդ', 'հինգերորդ'];
  instr.slice(0, 3).forEach((t, i) => {
    const d = t.dir === 'derecha' ? { es: 'a la derecha', hy: 'աջ' } : { es: 'a la izquierda', hy: 'ձախ' };
    const n = Math.min(4, t.blocks || 0);
    parts.push(i === 0 ? { es: `Sigue recto y gira ${d.es} en la ${ord[n]} calle.`, hy: `Գնա ուղիղ և ${ordHy[n]} փողոցում թեքվիր ${d.hy}։` } : { es: `Después gira ${d.es}.`, hy: `Հետո թեքվիր ${d.hy}։` });
  });
  parts.push({ es: `${destName.es} está allí. ¡No tiene pérdida!`, hy: `${destName.hy}-ն այնտեղ է։ Չես կարող շփոթել։` });
  return parts;
}

// Diálogos de lugares (vida diaria)
export const PLACES = {
  cafeOrder: (hour) => {
    const g = greeting(hour);
    return [
      N('Lucía', `¡${g.es}! Bienvenida a la Chocolatería de Invierno. ¿Qué te pongo?`, `${g.hy}։ Բարի գալուստ Ձմեռային շոկոլադատուն։ Ի՞նչ տամ քեզ։`, 'f'),
      { me: [R('Quería un chocolate caliente con churros, por favor.', 'Կցանկանայի տաք շոկոլադ չուրոսով, խնդրում եմ։'), W('Quería un billete de tren a Toledo.', 'Կցանկանայի գնացքի տոմս դեպի Տոլեդո։'), W('Quiero cortarme el pelo.', 'Ուզում եմ մազերս կտրել։')] },
      N('Lucía', '¡Muy buena elección! ¿Para tomar aquí o para llevar?', 'Շատ լավ ընտրություն է։ Այստե՞ղ կխմես, թե՞ կտանես։', 'f'),
      { me: [R('Para tomar aquí, gracias.', 'Այստեղ կխմեմ, շնորհակալություն։'), R('Para llevar, por favor.', 'Կտանեմ, խնդրում եմ։'), W('Para mañana por la noche.', 'Վաղը երեկոյի համար։')] },
      N('Lucía', 'Son cuatro euros con cincuenta.', 'Չորս եվրո հիսուն է։', 'f'),
      { me: [R('Aquí tiene. ¡Gracias!', 'Ահա, խնդրեմ։ Շնորհակալություն։'), W('¿Cuarenta y cinco euros? ¡Qué barato!', 'Քառասունհինգ եվրո՞։ Ինչ էժան է։'), W('No tengo hambre, adiós.', 'Սոված չեմ, ցտեսություն։')] },
      N('Lucía', '¡Que aproveche! Ten cuidado, está muy caliente.', 'Բարի ախորժակ։ Զգույշ, շատ տաք է։', 'f'),
    ];
  },
  restaurant: () => [
    N('Javier', 'Buenas. ¿Mesa para cuántas personas?', 'Բարև ձեզ։ Սեղան քանի՞ հոգու համար։', 'm'),
    { me: [R('Para una persona, por favor.', 'Մեկ հոգու համար, խնդրում եմ։'), W('Para las ocho de la mañana.', 'Առավոտյան ութի համար։'), W('Tengo una mesa en casa.', 'Տանը սեղան ունեմ։')] },
    N('Javier', 'Aquí tiene la carta. ¿Qué va a tomar de primero?', 'Ահա ճաշացանկը։ Ի՞նչ կվերցնեք որպես առաջին ուտեստ։', 'm'),
    { me: [R('De primero, quiero sopa castellana.', 'Առաջինի համար՝ կաստիլյան ապուր եմ ուզում։'), R('De primero, unas croquetas, por favor.', 'Առաջինի համար՝ կրոկետներ, խնդրում եմ։'), W('De primero, quiero un taxi.', 'Առաջինի համար՝ տաքսի եմ ուզում։')] },
    N('Javier', '¿Y de segundo?', 'Իսկ երկրորդի համա՞ր։', 'm'),
    { me: [R('De segundo, tortilla española.', 'Երկրորդի համար՝ իսպանական ձվածեղ։'), R('De segundo, paella, por favor.', 'Երկրորդի համար՝ պաելյա, խնդրում եմ։'), W('De segundo, el cinturón.', 'Երկրորդի համար՝ գոտին։')] },
    N('Javier', '¿Y para beber?', 'Իսկ խմելու համա՞ր։', 'm'),
    { me: [R('Agua, por favor. Sin gas.', 'Ջուր, խնդրում եմ։ Առանց գազի։'), R('Un zumo de naranja, por favor.', 'Նարնջի հյութ, խնդրում եմ։'), W('Un kilo de patatas para beber.', 'Մեկ կիլո կարտոֆիլ՝ խմելու համար։')] },
    N('Javier', '¿Desea algo de postre?', 'Աղանդեր կցանկանա՞ք։', 'm'),
    { me: [R('Sí, un flan, por favor. Y la cuenta, cuando pueda.', 'Այո, ֆլան, խնդրում եմ։ Եվ հաշիվը, երբ կարողանաք։'), W('Sí, el postre es mi hermano.', 'Այո, աղանդերն իմ եղբայրն է։'), W('No, gracias. Quiero dormir aquí.', 'Ոչ, շնորհակալություն։ Ուզում եմ այստեղ քնել։')] },
    N('Javier', 'Son dieciocho euros. ¡Gracias por venir a Casa Lucía!', 'Տասնութ եվրո է։ Շնորհակալություն Casa Lucía գալու համար։', 'm'),
  ],
  cashier: (items, total) => [
    N('Marta', '¡Hola! ¿Tiene tarjeta de cliente?', 'Բարև։ Հաճախորդի քարտ ունե՞ք։', 'f'),
    { me: [R('No, no tengo. Gracias.', 'Ոչ, չունեմ։ Շնորհակալություն։'), W('Sí, tengo un perro.', 'Այո, շուն ունեմ։'), W('Mi tarjeta es una vaca.', 'Իմ քարտը կով է։')] },
    N('Marta', `Son ${total} euros. ¿Necesita bolsa?`, `${total} եվրո է։ Տոպրակ պե՞տք է։`, 'f'),
    { me: [R('Sí, una bolsa, por favor.', 'Այո, մեկ տոպրակ, խնդրում եմ։'), R('No, gracias. Tengo mi bolsa.', 'Ոչ, շնորհակալություն։ Ունեմ իմ տոպրակը։'), W('Sí, necesito un coche.', 'Այո, պետք է մեքենա։')] },
    N('Marta', '¡Gracias por su compra! Que tenga un buen día.', 'Շնորհակալություն գնումի համար։ Լավ օր։', 'f'),
  ],
  boutique: () => [
    N('Sofía', '¡Hola, guapa! ¿Te puedo ayudar?', 'Բարև, գեղեցկուհի։ Կարո՞ղ եմ օգնել քեզ։', 'f'),
    { me: [R('Sí, busco un abrigo para el invierno.', 'Այո, ձմռան համար վերարկու եմ փնտրում։'), R('Solo estoy mirando, gracias.', 'Պարզապես նայում եմ, շնորհակալություն։'), W('Sí, busco una barra de pan.', 'Այո, հացի նկանակ եմ փնտրում։')] },
    N('Sofía', '¿Qué talla usas?', 'Ինչ չափս ես կրում։', 'f'),
    { me: [R('Uso la talla S.', 'Ես S չափս եմ կրում։'), R('Uso la talla M.', 'Ես M չափս եմ կրում։'), W('Uso la talla de mi coche.', 'Ես մեքենայիս չափսն եմ կրում։')] },
    N('Sofía', 'Mira todo lo que tenemos. El probador está al fondo, a la derecha.', 'Նայիր ինչ ունենք։ Հանդերձարանը խորքում է, աջ կողմում։', 'f'),
  ],
  salon: () => [
    N('Carmen', '¡Bienvenida al salón! ¿Qué te quieres hacer hoy?', 'Բարի գալուստ սրահ։ Ի՞նչ ես ուզում անել այսօր։', 'f'),
    { me: [R('Quiero cambiar de peinado, por favor.', 'Ուզում եմ սանրվածքս փոխել, խնդրում եմ։'), W('Quiero comprar un billete de autobús.', 'Ուզում եմ ավտոբուսի տոմս գնել։'), W('Quiero una pizza con piña.', 'Ուզում եմ արքայախնձորով պիցցա։')] },
    N('Carmen', '¡Perfecto! Siéntate aquí. ¿Qué estilo y qué color te gustan?', 'Հիանալի է։ Նստիր այստեղ։ Ինչ ոճ և ինչ գույն են քեզ դուր գալիս։', 'f'),
  ],
  cinemaTicket: (film) => [
    N('Pablo', '¡Buenas! ¿Para qué película?', 'Բարև ձեզ։ Ո՞ր ֆիլմի համար։', 'm'),
    { me: [R(`Una entrada para «${film}», por favor.`, `Մեկ տոմս «${film}» ֆիլմի համար, խնդրում եմ։`), W('Una entrada para el supermercado.', 'Մեկ տոմս սուպերմարկետի համար։'), W('Dos kilos de entradas.', 'Երկու կիլո տոմս։')] },
    N('Pablo', '¿Para la sesión de las seis o de las ocho?', 'Ժամը վեցի՞, թե՞ ութի սեանսի համար։', 'm'),
    { me: [R('Para la sesión de las seis, por favor.', 'Ժամը վեցի սեանսի համար, խնդրում եմ։'), R('Para la de las ocho, gracias.', 'Ութի համար, շնորհակալություն։'), W('Para el año que viene.', 'Հաջորդ տարվա համար։')] },
    N('Pablo', '¿Dónde quieres sentarte? Quedan sitios en el centro y al fondo.', 'Որտե՞ղ ես ուզում նստել։ Տեղեր կան կենտրոնում և հետևում։', 'm'),
    { me: [R('En el centro, por favor.', 'Կենտրոնում, խնդրում եմ։'), R('Al fondo, gracias.', 'Հետևում, շնորհակալություն։'), W('Encima de la pantalla.', 'Էկրանի վրա։')] },
    N('Pablo', 'Son siete euros. La sala uno está a la derecha. ¡Disfruta de la película!', 'Յոթ եվրո է։ Առաջին դահլիճը աջ կողմում է։ Վայելիր ֆիլմը։', 'm'),
  ],
  correos: () => [
    N('Luis', 'Buenos días. ¿En qué puedo ayudarla?', 'Բարի լույս։ Ինչո՞վ կարող եմ օգնել ձեզ։', 'm'),
    { me: [R('Vengo a recoger un paquete. Aquí tiene mi DNI.', 'Եկել եմ ծանրոց վերցնելու։ Ահա իմ անձնագիրը։'), W('Vengo a comprar un helado de fresa.', 'Եկել եմ ելակի պաղպաղակ գնելու։'), W('Vengo a bailar flamenco.', 'Եկել եմ ֆլամենկո պարելու։')] },
    N('Luis', 'A ver… Sí, aquí está. Un paquete para Gayane. Pesa bastante. Firme aquí, por favor.', 'Տեսնենք… Այո, այստեղ է։ Ծանրոց Գայանեի համար։ Բավական ծանր է։ Ստորագրեք այստեղ, խնդրում եմ։', 'm'),
    { me: [R('Vale. ¿Con este bolígrafo?', 'Լավ։ Այս գրիչո՞վ։'), W('No sé escribir mi nombre.', 'Չգիտեմ անունս գրել։'), W('Firmo con mi pie.', 'Ոտքովս եմ ստորագրում։')] },
    N('Luis', 'Sí, con ese. ¡Que tenga un buen día!', 'Այո, դրանով։ Լավ օր ունեցեք։', 'm'),
  ],
  vet: () => [
    N('Dra. Elena', '¡Hola, Gayane! ¿Qué tal está Nieve, tu gata?', 'Բարև, Գայանե։ Ինչպե՞ս է Նիևեն՝ քո կատուն։', 'f'),
    { me: [R('Está bien, pero come muy poco últimamente.', 'Լավ է, բայց վերջերս շատ քիչ է ուտում։'), W('Está en la luna.', 'Լուսնի վրա է։'), W('Es de color verde.', 'Կանաչ գույնի է։')] },
    N('Dra. Elena', 'Puede ser por el frío. Dale comida húmeda y juega con ella todos los días.', 'Կարող է ցրտի պատճառով լինել։ Տուր նրան խոնավ կեր և ամեն օր խաղա նրա հետ։', 'f'),
    { me: [R('Entendido. ¿Cuántas veces al día tiene que comer?', 'Հասկացա։ Օրը քանի՞ անգամ պետք է ուտի։'), W('No me gusta jugar.', 'Չեմ սիրում խաղալ։'), W('¿Dónde está la estación?', 'Որտե՞ղ է կայարանը։')] },
    N('Dra. Elena', 'Dos o tres veces al día, en poca cantidad. Toma, este juguete es un regalo para Nieve.', 'Օրը երկու կամ երեք անգամ, քիչ քանակով։ Վերցրու, այս խաղալիքը նվեր է Նիևեի համար։', 'f'),
  ],
  station: () => [
    N('Ana', 'Hola, buenas. ¿Adónde viaja?', 'Բարև ձեզ։ Ո՞ւր եք մեկնում։', 'f'),
    { me: [R('Quería un billete de ida y vuelta a Toledo, por favor.', 'Կցանկանայի գնալու և վերադառնալու տոմս դեպի Տոլեդո, խնդրում եմ։'), W('Quería un chocolate con churros.', 'Կցանկանայի շոկոլադ չուրոսով։'), W('Viajo a mi dormitorio.', 'Մեկնում եմ իմ ննջասենյակ։')] },
    N('Ana', '¿Para hoy? Hay un tren a las diez y media.', 'Այսօրվա համա՞ր։ Կա գնացք տասն անց կեսին։', 'f'),
    { me: [R('Sí, para hoy. ¿De qué vía sale?', 'Այո, այսօրվա համար։ Ո՞ր գծից է մեկնում։'), W('No, para ayer.', 'Ոչ, երեկվա համար։'), W('Sí, soy una vía.', 'Այո, ես գիծ եմ։')] },
    N('Ana', 'Sale de la vía tres. Son veintidós euros. ¡Buen viaje!', 'Մեկնում է երրորդ գծից։ Քսաներկու եվրո է։ Բարի ճանապարհ։', 'f'),
  ],
  busTicket: (stopName) => [
    N('Conductor', '¡Buenas! ¿Adónde va?', 'Բարև ձեզ։ Ո՞ւր եք գնում։', 'm'),
    { me: [R(`Un billete sencillo a la ${stopName.es}, por favor.`, `Մեկ տոմս մինչև ${stopName.hy}, խնդրում եմ։`), W('Un billete para la luna.', 'Մեկ տոմս դեպի լուսին։'), W('Quiero conducir el autobús.', 'Ուզում եմ վարել ավտոբուսը։')] },
    N('Conductor', 'Un euro con cincuenta. Siéntese, por favor, que arrancamos.', 'Մեկ եվրո հիսուն։ Նստեք, խնդրում եմ, շարժվում ենք։', 'm'),
    { me: [R('Aquí tiene. Gracias.', 'Ահա, խնդրեմ։ Շնորհակալություն։'), W('No tengo dinero, pero tengo nieve.', 'Փող չունեմ, բայց ձյուն ունեմ։'), W('Arranque usted la puerta.', 'Դուք պոկեք դուռը։')] },
  ],
  friend: (name) => [
    N(name, '¡Gayane! ¡Qué alegría verte! ¿Qué tal estás?', 'Գայանե՛։ Ինչ ուրախ եմ քեզ տեսնել։ Ինչպե՞ս ես։', 'f'),
    { me: [R('¡Muy bien! ¿Y tú? ¿Qué tal el día?', 'Շատ լավ։ Իսկ դո՞ւ։ Ինչպե՞ս անցավ օրդ։'), W('Tengo diecinueve coches.', 'Տասնինը մեքենա ունեմ։'), W('Muy bien, adiós.', 'Շատ լավ, ցտեսություն։')] },
    N(name, 'Un poco cansada, pero contenta. Hoy he ido a patinar a la pista de hielo. ¿Y tú qué has hecho?', 'Մի քիչ հոգնած, բայց ուրախ։ Այսօր գնացել եմ սահադաշտ չմշկասահելու։ Իսկ դու ի՞նչ ես արել։', 'f'),
    { me: [R('He trabajado con el taxi y he aprendido muchas palabras nuevas.', 'Աշխատել եմ տաքսիով և շատ նոր բառեր եմ սովորել։'), R('He hecho un muñeco de nieve en el Retiro.', 'Ռետիրոյում ձնեմարդ եմ սարքել։'), W('Mañana he ido al cine ayer.', 'Վաղը երեկ գնացել եմ կինո։')] },
    N(name, '¡Qué bien! Oye, ¿quieres venir conmigo al mercado navideño el sábado?', 'Ինչ լավ է։ Լսիր, ուզո՞ւմ ես շաբաթ օրը ինձ հետ գալ Սուրբ Ծննդյան տոնավաճառ։', 'f'),
    { me: [R('¡Sí, me encantaría! ¿A qué hora quedamos?', 'Այո, շատ կուզենայի։ Ժամը քանիսի՞ն հանդիպենք։'), W('No, odio los sábados y la Navidad.', 'Ոչ, ատում եմ շաբաթ օրերը և Սուրբ Ծնունդը։'), W('Sí, soy un mercado.', 'Այո, ես տոնավաճառ եմ։')] },
    N(name, 'A las cinco en la Plaza Mayor. ¡Hasta el sábado!', 'Ժամը հինգին Մայոր հրապարակում։ Մինչ շաբաթ։', 'f'),
  ],
  market: (stall) => [
    N('Vendedor', `¡Hola! Tenemos ${stall.es.toLowerCase()} preciosos. ¿Le gusta algo?`, `Բարև։ Ունենք շատ գեղեցիկ ${stall.hy.toLowerCase()}։ Ինչ-որ բան դուր է գալի՞ս։`, 'm'),
    { me: [R('Sí, me gusta mucho. ¿Cuánto cuesta?', 'Այո, շատ է դուր գալիս։ Որքա՞ն արժե։'), W('No me gusta nada, es feo.', 'Ոչինչ դուր չի գալիս, տգեղ է։'), W('¿Dónde está mi coche?', 'Որտե՞ղ է մեքենաս։')] },
    N('Vendedor', `Cuesta ${stall.price} euros. Es un regalo perfecto para Navidad.`, `Արժե ${stall.price} եվրո։ Կատարյալ նվեր է Սուրբ Ծննդի համար։`, 'm'),
  ],
  marketBuy: (stall) => [
    { me: [R(`Me lo llevo. Aquí tiene ${stall.price} euros.`, `Վերցնում եմ։ Ահա ${stall.price} եվրո։`), W('Me lo llevo gratis, adiós.', 'Անվճար եմ վերցնում, ցտեսություն։'), W('Quiero cien, pero no tengo dinero.', 'Հարյուր եմ ուզում, բայց փող չունեմ։')] },
    N('Vendedor', '¡Muchas gracias! ¿Se lo envuelvo para regalo?', 'Շատ շնորհակալություն։ Նվերի համար փաթեթավորե՞մ։', 'm'),
    { me: [R('Sí, por favor. Es para una amiga.', 'Այո, խնդրում եմ։ Ընկերուհուս համար է։'), R('No hace falta, gracias.', 'Կարիք չկա, շնորհակալություն։'), W('Sí, envuélvame a mí.', 'Այո, ինձ փաթաթեք։')] },
    N('Vendedor', '¡Aquí tiene! ¡Feliz Navidad!', 'Ահա, խնդրեմ։ Շնորհավոր Սուրբ Ծնունդ։', 'm'),
  ],
  teacher: () => [
    N('Don Alberto', '¡Hola, Gayane! Bienvenida a la Academia. Aquí puedes practicar español con juegos.', 'Բարև, Գայանե։ Բարի գալուստ Ակադեմիա։ Այստեղ կարող ես խաղերով իսպաներեն պրակտիկա անել։', 'm'),
    { me: [R('¡Qué bien! ¿Por dónde empiezo?', 'Ինչ լավ է։ Որտեղի՞ց սկսեմ։'), W('No quiero aprender nada.', 'Ոչինչ չեմ ուզում սովորել։'), W('¿Dónde está mi gata?', 'Որտե՞ղ է կատուս։')] },
    N('Don Alberto', 'Te recomiendo Pasapalabra o el concurso de preguntas. Cada mesa es un juego diferente. ¡Mucha suerte!', 'Խորհուրդ եմ տալիս Պասապալաբրան կամ հարցերի մրցույթը։ Յուրաքանչյուր սեղան տարբեր խաղ է։ Հաջողություն։', 'm'),
  ],
};

// Llamadas telefónicas
export const CALLS = {
  mama: [
    N('Mamá', '¡Hola, cariño! ¿Qué tal por Madrid? ¿Hace mucho frío?', 'Բարև, սիրելիս։ Ինչպե՞ս ես Մադրիդում։ Շա՞տ ցուրտ է։', 'f'),
    { me: [R('¡Hola, mamá! Sí, hace frío, pero la ciudad está preciosa con la nieve.', 'Բարև, մամ։ Այո, ցուրտ է, բայց քաղաքը ձյունով շատ գեղեցիկ է։'), W('Hola, señor. ¿Quién es usted?', 'Բարև, պարոն։ Ո՞վ եք դուք։'), W('No, estoy en la playa con un pingüino.', 'Ոչ, լողափում եմ մի պինգվինի հետ։')] },
    N('Mamá', '¿Estás comiendo bien? ¿Llevas el abrigo?', 'Լա՞վ ես սնվում։ Վերարկուդ հագնո՞ւմ ես։', 'f'),
    { me: [R('Sí, mamá. Como bien y siempre llevo abrigo y bufanda.', 'Այո, մամ։ Լավ եմ ուտում և միշտ վերարկու ու շարֆ եմ կրում։'), W('No, solo como nieve.', 'Ոչ, միայն ձյուն եմ ուտում։'), W('Sí, llevo el coche en la cabeza.', 'Այո, մեքենան գլխիս եմ կրում։')] },
    N('Mamá', 'Muy bien. Te quiero mucho. ¡Un beso grande!', 'Շատ լավ։ Շատ եմ քեզ սիրում։ Մեծ համբույր։', 'f'),
    { me: [R('¡Yo también te quiero! Un beso, mamá.', 'Ես էլ եմ քեզ սիրում։ Համբույր, մամ։'), W('Vale, adiós, taxista.', 'Լավ, ցտեսություն, տաքսիստ։'), W('No te entiendo, ¿hablas español?', 'Չեմ հասկանում, իսպաներեն խոսո՞ւմ ես։')] },
  ],
  lucia: [
    N('Lucía', '¡Hola, Gayane! Soy Lucía, la de la chocolatería. ¿Te apetece tomar algo esta tarde?', 'Բարև, Գայանե։ Լուսիան եմ, շոկոլադատնից։ Կուզենա՞ս այսօր կեսօրից հետո ինչ-որ բան խմել։', 'f'),
    { me: [R('¡Sí, claro! ¿Dónde quedamos?', 'Այո, իհարկե։ Որտե՞ղ հանդիպենք։'), W('No, tengo que dormir tres días.', 'Ոչ, պետք է երեք օր քնեմ։'), W('Mi coche es rosa.', 'Մեքենաս վարդագույն է։')] },
    N('Lucía', 'En la chocolatería, a las seis. ¡Te invito a un chocolate!', 'Շոկոլադատանը, ժամը վեցին։ Քեզ շոկոլադ եմ հյուրասիրում։', 'f'),
  ],
};

export const MESSAGES_RANDOM = [
  { from: 'Lucía', es: '¿Has visto qué bonita está la Puerta del Sol con el árbol? 🎄', hy: 'Տեսե՞լ ես, թե որքան գեղեցիկ է Պուերտա դել Սոլը տոնածառով։ 🎄' },
  { from: 'Mamá', es: 'No olvides llevar guantes, hace mucho frío. ¡Besos!', hy: 'Չմոռանաս ձեռնոցներ հագնել, շատ ցուրտ է։ Համբույրներ։' },
  { from: 'Taxi Madrid', es: 'Hay muchos pasajeros esperando cerca de Gran Vía. 🚕', hy: 'Գրան Վիայի մոտ շատ ուղևորներ են սպասում։ 🚕' },
  { from: 'Carmen Vega', es: 'Mañana hay clase de bachata a las siete. ¡Te espero! 💃', hy: 'Վաղը ժամը յոթին բաչատայի դաս կա։ Սպասում եմ քեզ։ 💃' },
  { from: 'Don Alberto', es: 'Recuerda: «ayer fui», «hoy he ido». ¡Practica en la Academia!', hy: 'Հիշիր․ «երեկ գնացի», «այսօր գնացել եմ»։ Պարապիր Ակադեմիայում։' },
  { from: 'El tiempo', es: 'Aviso: esta noche nevará mucho en Madrid. Conduce con cuidado.', hy: 'Ուշադրություն․ այս գիշեր Մադրիդում շատ ձյուն կգա։ Վարիր զգույշ։' },
];
