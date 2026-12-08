// Misiones de la historia (40) — sistema basado en datos
import { G, addHook } from './G.js';
import { es } from '../core/i18n.js';
import { speak } from '../core/speech.js';
import { sfx } from '../core/audio.js';
import { state, save, reward, level } from '../core/save.js';
import { LOCS } from '../world/layout.js';
import { LM } from '../world/landmarks.js';
import { randomNPC } from '../world/human.js';
import { playerState as P, playerPos, addInteraction, exitCar } from './player.js';
import { toast, bigToast, setObjective, btn, h } from './ui.js';
import { talk, R as OK, W as NO, N } from './dialogue.js';
import { receiveMessage, registerApp, togglePhone, call, refreshApp } from './phone.js';
import { addMarker, removeMarker } from './markers.js';
import { startSpecialRide } from './taxi.js';
import { handleSpot, askDirections } from './activities.js';
import { MESSAGES_RANDOM, pick } from './content.js';

// ---------- constructores de pasos ----------
const msg = (from, e, hy) => ({ t: 'msg', from, es: e, hy });
const go = (loc, e, hy, o = {}) => ({ t: 'go', loc, es: e, hy, ...o });
const room = (r, e, hy) => ({ t: 'room', room: r, es: e, hy });
const spot = (r, s, e, hy, o = {}) => ({ t: 'spot', room: r, spot: s, es: e, hy, ...o });
const game = (id, loc, e, hy) => ({ t: 'game', id, loc, es: e, hy });
const ride = (spec, e, hy) => ({ t: 'taxi', spec, es: e, hy });
const photo = (target, e, hy) => ({ t: 'photo', target, es: e, hy });
const buy = (type, loc, e, hy) => ({ t: 'buy', type, loc, es: e, hy });
const phone = (id, name) => ({ t: 'call', id, name });
const say = (lines, name, gender = 'f') => ({ t: 'talk', lines, name, gender });
const meet = (loc, name, female, lines, e, hy, off = [3, 3]) => ({ t: 'meet', loc, name, female, lines, es: e, hy, off });
const ask = (target, e, hy) => ({ t: 'ask', target, es: e, hy });
const bus = (e, hy) => ({ t: 'bus', es: e, hy });
const drive = (loc, e, hy) => ({ t: 'go', loc, es: e, hy, car: true });

const pas = (name, gender, hyName, female = gender === 'f') => ({ name, gender, female, hyName, seed: name.length * 0.137 % 1 });

export const MISSIONS = [
  { id: 'm1', es: 'Una mañana de invierno', hy: 'Ձմեռային առավոտ', lvl: 1, reward: { money: 50, xp: 80, stars: 2 }, steps: [
    say([N('Gayane', '¡Buenos días, Madrid! Está nevando…', 'Բարի լույս, Մադրիդ։ Ձյուն է գալիս…', 'f'), N('Gayane', 'Hoy voy a trabajar con mi taxi. ¡Vamos!', 'Այսօր աշխատելու եմ իմ տաքսիով։ Գնացինք։', 'f')], 'Gayane'),
    { t: 'car', es: 'Sube a tu coche (pulsa F)', hy: 'Նստիր մեքենադ (սեղմիր F)' },
    ride({ p: pas('Lucía', 'f', 'Լուսիա'), from: 'casa', to: 'chocolateria', fare: 10 }, 'Lleva a Lucía a la Chocolatería', 'Տար Լուսիային շոկոլադատուն'),
    ride({ p: pas('Señor Pedro', 'm', 'պարոն Պեդրո'), from: 'chocolateria', to: 'sol', fare: 12 }, 'Lleva al señor Pedro a la Puerta del Sol', 'Տար պարոն Պեդրոյին Պուերտա դել Սոլ'),
    msg('Taxi Madrid', '¡Muy bien, Gayane! Dos pasajeros contentos. Mira la app Misiones para más viajes. 🚕', 'Շատ լավ, Գայանե։ Երկու գոհ ուղևոր։ Նայիր Առաքելություններ հավելվածը՝ նոր ուղևորությունների համար։ 🚕'),
  ] },
  { id: 'm2', es: 'Mi primer día de taxista', hy: 'Տաքսիստի իմ առաջին օրը', lvl: 1, reward: { money: 40, xp: 70, stars: 2 }, steps: [
    msg('Taxi Madrid', 'Bienvenida a Taxi Madrid. Tu coche está aparcado al lado de tu casa. ¡Abróchate el cinturón!', 'Բարի գալուստ Taxi Madrid։ Մեքենադ կայանված է տանդ մոտ։ Ամրացրու գոտին։'),
    ride({ p: pas('Señora Pilar', 'f', 'տիկին Պիլար'), from: 'casa', to: 'sol', fare: 12 }, 'Lleva a la señora Pilar a la Puerta del Sol', 'Տար տիկին Պիլարին Պուերտա դել Սոլ'),
  ] },
  { id: 'm3', es: 'Una pasajera misteriosa', hy: 'Խորհրդավոր ուղևորուհի', lvl: 1, reward: { money: 60, xp: 90, stars: 2 }, steps: [
    msg('Taxi Madrid', 'Una pasajera con gafas de sol te espera en el Palacio Real. Dice que es «muy importante».', 'Արևային ակնոցով մի ուղևորուհի սպասում է քեզ Թագավորական պալատի մոտ։ Ասում է՝ «շատ կարևոր է»։'),
    ride({ p: pas('La señora X', 'f', 'տիկին X'), from: 'palacio', to: 'cine', fare: 25, pickupLines: [
      N('La señora X', 'Buenas tardes. Al Cine Capitol, por favor. Y… no le diga a nadie que me ha visto.', 'Բարի օր։ Կապիտոլ կինոթատրոն, խնդրում եմ։ Եվ… ոչ մեկին մի ասեք, որ ինձ տեսել եք։', 'f'),
      { me: [OK('Por supuesto. ¿Es usted actriz?', 'Իհարկե։ Դուք դերասանուհի՞ եք։'), NO('¡Voy a llamar a todos mis amigos!', 'Բոլոր ընկերներիս կզանգեմ։'), NO('¿Es usted mi abuela?', 'Դուք իմ տատի՞կն եք։')] },
      N('La señora X', 'Sí… Esta noche es el estreno de mi película. ¡Es un secreto!', 'Այո… Այս երեկո իմ ֆիլմի պրեմիերան է։ Գաղտնիք է։', 'f')] }, 'Lleva a la pasajera misteriosa al cine', 'Տար խորհրդավոր ուղևորուհուն կինոթատրոն'),
    msg('La señora X', 'Gracias por ser tan discreta. Te dejo dos entradas para mi película en la taquilla. 🎬', 'Շնորհակալություն զուսպ լինելու համար։ Տոմսարկղում քեզ համար երկու տոմս եմ թողել։ 🎬'),
    spot('cine', 'taquilla', 'Recoge tu entrada en la taquilla', 'Վերցրու տոմսդ տոմսարկղից'),
    spot('cine', 'sala', 'Mira la película en la sala', 'Դիտիր ֆիլմը դահլիճում'),
  ] },
  { id: 'm4', es: 'Perdida en Madrid', hy: 'Մոլորված Մադրիդում', lvl: 1, reward: { money: 30, xp: 70, stars: 2 }, steps: [
    say([N('Gayane', 'Mi móvil se ha quedado sin batería… ¡y no sé dónde está la Academia!', 'Հեռախոսս լիցքաթափվել է… և չգիտեմ՝ որտեղ է Ակադեմիան։', 'f'), N('Gayane', 'Voy a preguntar a alguien por la calle.', 'Փողոցում մեկին կհարցնեմ։', 'f')], 'Gayane'),
    ask('academia', 'Pregunta a un peatón dónde está la Academia', 'Հարցրու անցորդին, թե որտեղ է Ակադեմիան'),
    go('academia', 'Sigue las indicaciones hasta la Academia', 'Հետևիր ցուցումներին մինչև Ակադեմիա'),
    spot('academia', 'profesor', 'Habla con Don Alberto', 'Խոսիր դոն Ալբերտոյի հետ'),
  ] },
  { id: 'm5', es: 'El muñeco de nieve perfecto', hy: 'Կատարյալ ձնեմարդը', lvl: 1, reward: { money: 40, xp: 80, stars: 2 }, steps: [
    msg('Sofía', '¡Hay un concurso de muñecos de nieve en el Retiro! ¿Participas? ⛄', 'Ռետիրոյում ձնեմարդերի մրցույթ է։ Կմասնակցե՞ս։ ⛄'),
    game('snowman', 'snowField', 'Haz un muñeco de nieve en el campo de nieve', 'Ձնեմարդ սարքիր ձնե դաշտում'),
    photo('snowman', 'Hazle una foto a tu muñeco (Cámara del móvil)', 'Լուսանկարիր ձնեմարդուդ (հեռախոսի տեսախցիկ)'),
    msg('Sofía', '¡El jurado dice que tu muñeco es el más bonito! 🏆', 'Ժյուրին ասում է, որ քո ձնեմարդը ամենագեղեցիկն է։ 🏆'),
  ] },
  { id: 'm6', es: 'La cafetería de Navidad', hy: 'Սուրբ Ծննդյան սրճարանը', lvl: 1, reward: { money: 45, xp: 80, stars: 2 }, steps: [
    phone('lucia', 'Lucía'),
    go('chocolateria', 'Ve a la chocolatería', 'Գնա շոկոլադատուն'),
    say([N('Lucía', '¡Gayane, ayúdame! Hay muchísimos clientes y mi compañero está enfermo. ¿Puedes preparar chocolate?', 'Գայանե, օգնիր։ Շատ հաճախորդներ կան, իսկ գործընկերս հիվանդ է։ Կարո՞ղ ես շոկոլադ պատրաստել։', 'f'), { me: [OK('¡Claro que sí! ¿Qué tengo que hacer?', 'Իհարկե։ Ի՞նչ պետք է անեմ։'), NO('No, prefiero dormir.', 'Ոչ, նախընտրում եմ քնել։')] }], 'Lucía'),
    spot('cafe', 'chocolate', 'Prepara el chocolate caliente', 'Պատրաստիր տաք շոկոլադը'),
    spot('cafe', 'mesa', 'Lleva la taza a la mesa y charla con Sara', 'Տար բաժակը սեղանին և զրուցիր Սառայի հետ'),
  ] },
  { id: 'm7', es: 'Un regalo para una amiga', hy: 'Նվեր ընկերուհու համար', lvl: 2, reward: { money: 40, xp: 90, stars: 2 }, steps: [
    msg('Gayane', 'Recordatorio: ¡el sábado es el cumpleaños de Sofía! 🎂', 'Հիշեցում․ շաբաթ օրը Սոֆիայի ծննդյան օրն է։ 🎂'),
    go('centro', 'Ve al Centro Comercial Luna', 'Գնա Լուսին առևտրի կենտրոն'),
    buy('regalo', 'centro', 'Compra un regalo en la tienda de regalos', 'Նվեր գնիր նվերների խանութից'),
    meet('plazaMayor', 'Sofía', true, [N('Sofía', '¡Gayane! ¿Qué es esto?', 'Գայանե։ Ի՞նչ է սա։', 'f'), { me: [OK('¡Feliz cumpleaños, Sofía! Es un regalo para ti.', 'Շնորհավոր ծնունդդ, Սոֆիա։ Սա քեզ համար նվեր է։'), NO('Es mi basura, tómala.', 'Սա իմ աղբն է, վերցրու։')] }, N('Sofía', '¡Qué ilusión! ¡Muchas gracias! Eres la mejor amiga.', 'Ինչ ուրախալի է։ Շատ շնորհակալություն։ Դու լավագույն ընկերուհին ես։', 'f')], 'Dale el regalo a Sofía en la Plaza Mayor', 'Նվերը տուր Սոֆիային Մայոր հրապարակում'),
  ] },
  { id: 'm8', es: 'El concurso de baile', hy: 'Պարի մրցույթը', lvl: 2, reward: { money: 80, xp: 120, stars: 3 }, steps: [
    msg('Carmen Vega', 'Gayane, el viernes es el Gran Concurso de Baile. Primero tienes que practicar conmigo. 💃', 'Գայանե, ուրբաթ օրը Պարի մեծ մրցույթն է։ Նախ պետք է պարապես ինձ հետ։ 💃'),
    go('estudio', 'Ve al Estudio de Baile', 'Գնա պարի ստուդիա'),
    spot('estudio', 'profesora', 'Haz una clase con Carmen', 'Դաս անցիր Կարմենի հետ'),
    buy('ropa', 'boutique', 'Cómprate ropa nueva para el concurso (Boutique Lila)', 'Մրցույթի համար նոր հագուստ գնիր (Լիլա բուտիկ)'),
    go('estudio', 'Vuelve al estudio', 'Վերադարձիր ստուդիա'),
    spot('estudio', 'concurso', 'Baila en el escenario', 'Պարիր բեմում'),
  ] },
  { id: 'm9', es: 'Una maleta olvidada', hy: 'Մոռացված ճամպրուկ', lvl: 2, reward: { money: 50, xp: 90, stars: 2 }, steps: [
    ride({ p: pas('Mister Brown', 'm', 'միստր Բրաուն'), from: 'atocha', to: 'granVia', fare: 15, scenario: 'bolso', pickupLines: [
      N('Mister Brown', 'Hello… perdón, hola. Hablo un poco de español. Al hotel en la Gran Vía, por favor.', 'Հելլո… ներողություն, բարև։ Մի քիչ իսպաներեն եմ խոսում։ Գրան Վիայի հյուրանոց, խնդրում եմ։', 'm'),
      { me: [OK('¡Claro! Hablo despacio para usted. ¿Es su primera vez en Madrid?', 'Իհարկե։ Դանդաղ կխոսեմ ձեզ համար։ Առաջին անգա՞մն եք Մադրիդում։'), NO('No entiendo inglés, ¡bájese!', 'Անգլերեն չեմ հասկանում, իջեք։')] },
      N('Mister Brown', 'Sí, primera vez. ¡Madrid es muy bonito con nieve!', 'Այո, առաջին անգամ։ Մադրիդը շատ գեղեցիկ է ձյան հետ։', 'm')] }, 'Recoge a un turista en la Estación de Atocha', 'Վերցրու զբոսաշրջիկին Ատոչա կայարանից'),
  ] },
  { id: 'm10', es: 'Una sorpresa en el parque', hy: 'Անակնկալ այգում', lvl: 2, reward: { money: 50, xp: 100, stars: 2 }, steps: [
    msg('Lucía', 'Ven al Retiro, al lado del lago. Tenemos una sorpresa para ti. 🤫', 'Արի Ռետիրո, լճի մոտ։ Քեզ համար անակնկալ ունենք։ 🤫'),
    meet('lago', 'Lucía', true, [N('Lucía', '¡SORPRESA! ¡Hoy hace un mes que vives en Madrid!', 'ԱՆԱԿՆԿԱԼ։ Այսօր մեկ ամիս է, ինչ ապրում ես Մադրիդում։', 'f'), { me: [OK('¡No me lo puedo creer! ¡Qué bonito detalle!', 'Չեմ կարող հավատալ։ Ինչ գեղեցիկ քայլ է։'), NO('¿Por qué gritas? Me duele la cabeza.', 'Ինչո՞ւ ես գոռում։ Գլուխս ցավում է։')] }, N('Lucía', '¡Y ahora… guerra de bolas de nieve! ¡Vamos a la zona de juegos!', 'Իսկ հիմա… ձնագնդի կռիվ։ Գնանք խաղերի գոտի։', 'f')], 'Ve al lago del Retiro', 'Գնա Ռետիրոյի լիճ'),
    game('snowball', 'arena', 'Juega a la guerra de bolas de nieve', 'Խաղա ձնագնդի կռիվ'),
  ] },
  { id: 'm11', es: 'Una noche en Gran Vía', hy: 'Մի գիշեր Գրան Վիայում', lvl: 2, reward: { money: 70, xp: 110, stars: 3 }, steps: [
    msg('Sara', '¡Esta noche encienden las luces de Navidad en Gran Vía! Ven a las ocho. ✨', 'Այս գիշեր Գրան Վիայում վառում են Սուրբ Ծննդյան լույսերը։ Արի ժամը ութին։ ✨'),
    { t: 'night', es: 'Espera a que sea de noche (después de las 18:00)', hy: 'Սպասիր, մինչև մութն ընկնի (18:00-ից հետո)' },
    go('granVia', 'Ve a la Gran Vía', 'Գնա Գրան Վիա'),
    photo('metropolis', 'Haz una foto del edificio Metrópolis iluminado', 'Լուսանկարիր լուսավորված Մետրոպոլիս շենքը'),
    meet('granVia', 'Sara', true, [N('Sara', '¡Mira qué luces! ¿Vamos al cine después?', 'Նայիր՝ ինչ լույսեր են։ Հետո կինո գնա՞նք։', 'f'), { me: [OK('¡Sí! Me encanta la idea.', 'Այո։ Շատ եմ հավանում միտքը։'), OK('Mejor cenamos primero, tengo hambre.', 'Ավելի լավ է նախ ընթրենք, սոված եմ։'), NO('No, las luces me dan miedo.', 'Ոչ, լույսերը վախեցնում են ինձ։')] }], 'Busca a Sara en Gran Vía', 'Գտիր Սառային Գրան Վիայում', [-4, 6]),
  ] },
  { id: 'm12', es: 'El último autobús', hy: 'Վերջին ավտոբուսը', lvl: 2, reward: { money: 35, xp: 80, stars: 2 }, steps: [
    say([N('Gayane', 'Uf, mi coche está en el taller hasta mañana. Tengo que volver a casa en autobús.', 'Ուֆ, մեքենաս մինչև վաղը վերանորոգման է։ Պետք է ավտոբուսով տուն վերադառնամ։', 'f')], 'Gayane'),
    { t: 'nocar' },
    go({ x: -150, z: -150, es: 'Parada Gran Vía', hy: 'Գրան Վիա կանգառ' }, 'Camina hasta la parada de Gran Vía', 'Քայլիր մինչև Գրան Վիայի կանգառ', { near: 'p1' }),
    bus('Coge el autobús hasta la Parada Casa', 'Նստիր ավտոբուս մինչև Տան կանգառ'),
    { t: 'carback' },
  ] },
  { id: 'm13', es: 'Una aventura bajo la nieve', hy: 'Արկած ձյան տակ', lvl: 3, reward: { money: 70, xp: 120, stars: 3 }, steps: [
    msg('El tiempo', '⚠️ Gran nevada en Madrid. Las calles están muy resbaladizas.', '⚠️ Ուժեղ ձյունատեղում Մադրիդում։ Փողոցները շատ սայթաքուն են։'),
    { t: 'snow', v: 1 },
    ride({ p: pas('Doctora Ruiz', 'f', 'բժշկուհի Ռուիս'), from: 'mascotas', to: 'atocha', fare: 30, pickupLines: [
      N('Doctora Ruiz', '¡Gracias por venir con esta nieve! Tengo que coger el tren a Toledo. ¡Hay una urgencia!', 'Շնորհակալություն այս ձյան տակ գալու համար։ Պետք է նստեմ Տոլեդոյի գնացքը։ Շտապ դեպք կա։', 'f'),
      { me: [OK('Tranquila, llegaremos a tiempo. Pero conduciré con cuidado.', 'Հանգիստ, ժամանակին կհասնենք։ Բայց զգույշ կվարեմ։'), NO('¡Voy a correr a doscientos kilómetros por hora!', 'Ժամում երկու հարյուր կիլոմետրով կսլանամ։')] }] }, 'Lleva a la doctora a la estación con cuidado', 'Զգուշությամբ տար բժշկուհուն կայարան'),
    { t: 'snow', v: 0.6 },
  ] },
  { id: 'm14', es: 'De compras en el súper', hy: 'Գնումներ սուպերմարկետում', lvl: 1, reward: { money: 25, xp: 60, stars: 1 }, steps: [
    go('super', 'Ve al supermercado', 'Գնա սուպերմարկետ'),
    spot('super', 'lista', 'Mira tu lista de la compra', 'Նայիր գնումների ցուցակդ'),
    spot('super', 'caja', 'Coge los productos y paga en la caja', 'Վերցրու ապրանքները և վճարիր դրամարկղում'),
  ] },
  { id: 'm15', es: 'Cambio de look', hy: 'Նոր կերպար', lvl: 1, reward: { money: 20, xp: 60, stars: 1 }, steps: [
    msg('Sara', '¿Vamos a la peluquería? ¡Quiero ver tu nuevo peinado! 💇‍♀️', 'Գնա՞նք վարսավիրանոց։ Ուզում եմ տեսնել նոր սանրվածքդ։ 💇‍♀️'),
    go('peluqueria', 'Ve al Salón de belleza', 'Գնա գեղեցկության սրահ'),
    buy('salon', 'peluqueria', 'Cámbiate de peinado', 'Փոխիր սանրվածքդ'),
    photo(null, 'Hazte una foto con el móvil en la calle', 'Լուսանկարվիր հեռախոսով փողոցում'),
  ] },
  { id: 'm16', es: 'Un paquete de Armenia', hy: 'Ծանրոց Հայաստանից', lvl: 1, reward: { money: 30, xp: 60, stars: 1 }, steps: [
    msg('Correos', 'Tiene un paquete en la oficina de Correos. Traiga su DNI.', 'Փոստատանը ծանրոց ունեք։ Բերեք ձեր անձնագիրը։'),
    go('correos', 'Ve a Correos', 'Գնա փոստատուն'),
    spot('correos', 'ventanilla', 'Recoge el paquete en la ventanilla', 'Վերցրու ծանրոցը պատուհանից'),
    phone('mama', 'Mamá'),
  ] },
  { id: 'm17', es: 'Nieve está enferma', hy: 'Նիևեն հիվանդ է', lvl: 1, reward: { money: 20, xp: 70, stars: 2 }, steps: [
    say([N('Gayane', 'Nieve no quiere comer… Voy a llevarla a la veterinaria.', 'Նիևեն չի ուզում ուտել… Կտանեմ անասնաբույժի մոտ։', 'f')], 'Gayane'),
    go('mascotas', 'Ve a la Clínica de mascotas', 'Գնա կենդանիների կլինիկա'),
    spot('mascotas', 'veterinaria', 'Habla con la veterinaria', 'Խոսիր անասնաբույժի հետ'),
    go('casa', 'Vuelve a casa', 'Վերադարձիր տուն'),
    spot('casa', 'gata', 'Cuida a Nieve', 'Խնամիր Նիևեին'),
  ] },
  { id: 'm18', es: 'Pasapalabra en la Academia', hy: 'Պասապալաբրա Ակադեմիայում', lvl: 1, reward: { money: 40, xp: 90, stars: 2 }, steps: [
    msg('Don Alberto', 'Hoy hay torneo de Pasapalabra en la Academia. ¿Te atreves? 🎓', 'Այսօր Ակադեմիայում Պասապալաբրայի մրցաշար է։ Կհամարձակվե՞ս։ 🎓'),
    go('academia', 'Ve a la Academia', 'Գնա Ակադեմիա'),
    spot('academia', 'pasapalabra', 'Juega a Pasapalabra', 'Խաղա Պասապալաբրա', { wait: 'modal' }),
  ] },
  { id: 'm19', es: 'Fotógrafa de Madrid', hy: 'Մադրիդի լուսանկարչուհի', lvl: 2, reward: { money: 60, xp: 100, stars: 2 }, steps: [
    msg('Revista Madrid', 'Buscamos fotos de Madrid en invierno. Te pagamos por tres fotos. 📸', 'Ձմեռային Մադրիդի լուսանկարներ ենք փնտրում։ Երեք լուսանկարի համար կվճարենք։ 📸'),
    photo('palacio', 'Foto 1: el Palacio Real', 'Լուսանկար 1․ Թագավորական պալատ'),
    photo('sol', 'Foto 2: el árbol de la Puerta del Sol', 'Լուսանկար 2․ Պուերտա դել Սոլի տոնածառը'),
    photo('cristal', 'Foto 3: el Palacio de Cristal (Retiro)', 'Լուսանկար 3․ Բյուրեղյա պալատ (Ռետիրո)'),
  ] },
  { id: 'm20', es: 'La carrera de invierno', hy: 'Ձմեռային մրցարշավը', lvl: 2, reward: { money: 80, xp: 120, stars: 3 }, steps: [
    msg('Diego', 'Te reto a una carrera en el Circuito de Invierno. ¡Si ganas, te invito a cenar! 🏁', 'Մարտահրավեր եմ նետում քեզ մրցարշավի Ձմեռային մրցուղում։ Եթե հաղթես, ընթրիքի կհրավիրեմ։ 🏁'),
    drive('circuito', 'Conduce hasta el circuito (al sur de la ciudad)', 'Վարիր մինչև մրցուղի (քաղաքից հարավ)'),
    game('race', 'circuito', 'Pulsa E en la salida y gana la carrera', 'Սեղմիր E մեկնարկում և հաղթիր մրցարշավը'),
  ] },
  { id: 'm21', es: 'Patinar con estilo', hy: 'Ոճով չմշկասահք', lvl: 1, reward: { money: 30, xp: 70, stars: 2 }, steps: [
    msg('Sofía', '¿Patinamos esta tarde? La pista de hielo está al lado del Retiro. ⛸️', 'Այսօր կեսօրից հետո չմշկասահե՞նք։ Սահադաշտը Ռետիրոյի կողքին է։ ⛸️'),
    game('skating', 'pista', 'Patina en la pista de hielo y cumple las instrucciones', 'Սահիր սահադաշտում և կատարիր հրահանգները'),
  ] },
  { id: 'm22', es: 'La casa de nieve', hy: 'Ձյունե տունը', lvl: 2, reward: { money: 35, xp: 80, stars: 2 }, steps: [
    msg('Carlos', 'Mi hermano pequeño quiere un iglú. ¿Nos ayudas a construirlo? 🧊', 'Փոքր եղբայրս իգլու է ուզում։ Կօգնե՞ս կառուցել։ 🧊'),
    game('igloo', 'igloo', 'Construye la casa de nieve en el Retiro', 'Կառուցիր ձյունե տունը Ռետիրոյում'),
  ] },
  { id: 'm23', es: 'El muñeco gigante', hy: 'Հսկա ձնեմարդը', lvl: 3, reward: { money: 60, xp: 110, stars: 3 }, steps: [
    msg('Ayuntamiento', 'Concurso: ¿quién hace el muñeco de nieve más grande de Madrid? ¡Premio: 60 €!', 'Մրցույթ․ ո՞վ կսարքի Մադրիդի ամենամեծ ձնեմարդը։ Մրցանակ՝ 60 եվրո։'),
    game('giant', 'giantField', 'Haz el muñeco gigante en la Plaza de España', 'Սարքիր հսկա ձնեմարդը Իսպանիայի հրապարակում'),
  ] },
  { id: 'm24', es: 'Decorar el árbol', hy: 'Զարդարել տոնածառը', lvl: 1, reward: { money: 25, xp: 60, stars: 2 }, steps: [
    phone('mama', 'Mamá'),
    go('casa', 'Vuelve a casa', 'Վերադարձիր տուն'),
    spot('casa', 'arbol', 'Decora el árbol siguiendo las instrucciones', 'Զարդարիր տոնածառը՝ հետևելով հրահանգներին'),
  ] },
  { id: 'm25', es: 'Cena en Casa Lucía', hy: 'Ընթրիք Լուսիայի տանը', lvl: 1, reward: { money: 20, xp: 70, stars: 1 }, steps: [
    msg('Sara', 'Tengo una mesa reservada en el Restaurante Casa Lucía. ¿Vienes? 🍽️', 'Սեղան եմ պատվիրել Լուսիայի տուն ռեստորանում։ Կգա՞ս։ 🍽️'),
    go('restaurante', 'Ve al restaurante', 'Գնա ռեստորան'),
    spot('restaurante', 'mesa', 'Siéntate y pide la comida', 'Նստիր և պատվիրիր ուտելիք'),
  ] },
  { id: 'm26', es: 'Las llaves perdidas', hy: 'Կորած բանալիները', lvl: 1, reward: { money: 20, xp: 60, stars: 1 }, steps: [
    say([N('Gayane', '¡Socorro! No encuentro mis llaves, ni mis gafas, ni mi móvil… ¡Qué desastre!', 'Օգնեցե՜ք։ Չեմ գտնում բանալիներս, ակնոցս, հեռախոսս… Ինչ աղետ է։', 'f')], 'Gayane'),
    go('casa', 'Ve a casa', 'Գնա տուն'),
    spot('casa', 'buscar', 'Busca los objetos con las pistas', 'Գտիր առարկաները հուշումներով'),
  ] },
  { id: 'm27', es: 'Un taxi muy hablador', hy: 'Շատախոս ուղևոր', lvl: 2, reward: { money: 40, xp: 80, stars: 2 }, steps: [
    ride({ p: pas('Don Manuel', 'm', 'դոն Մանուել'), from: 'plazaEspana', to: 'retiro', fare: 18, scenario: 'charla' }, 'Lleva a Don Manuel al Retiro', 'Տար դոն Մանուելին Ռետիրո'),
    ride({ p: pas('Carmen', 'f', 'Կարմեն'), from: 'retiro', to: 'estudio', fare: 14, scenario: 'tienda' }, 'Lleva a Carmen al estudio (quiere parar en una tienda)', 'Տար Կարմենին ստուդիա (ուզում է կանգնել խանութի մոտ)'),
  ] },
  { id: 'm28', es: 'Dirección equivocada', hy: 'Սխալ հասցե', lvl: 2, reward: { money: 45, xp: 90, stars: 2 }, steps: [
    ride({ p: pas('Abuelo Paco', 'm', 'պապիկ Պակո'), from: 'sol', to: 'cine', fare: 16, scenario: 'equivocada' }, 'Recoge al abuelo Paco en Sol', 'Վերցրու պապիկ Պակոյին Սոլից'),
  ] },
  { id: 'm29', es: 'Una pasajera con prisa', hy: 'Շտապող ուղևորուհի', lvl: 2, reward: { money: 45, xp: 90, stars: 2 }, steps: [
    ride({ p: pas('Marta', 'f', 'Մարտա'), from: 'boutique', to: 'atocha', fare: 20, scenario: 'tarde' }, 'Espera a Marta en la Boutique Lila', 'Սպասիր Մարտային Լիլա բուտիկի մոտ'),
    ride({ p: pas('Javier', 'm', 'Խավիեր'), from: 'atocha', to: 'palacio', fare: 22, scenario: 'cambio' }, 'Lleva a Javier al Palacio Real', 'Տար Խավիերին Թագավորական պալատ'),
  ] },
  { id: 'm30', es: 'El mercado navideño', hy: 'Սուրբ Ծննդյան տոնավաճառը', lvl: 1, reward: { money: 30, xp: 80, stars: 2 }, steps: [
    msg('Lucía', 'Hoy abren el mercado de Navidad en la Plaza Mayor. ¡Hay turrón! 🎄', 'Այսօր Մայոր հրապարակում բացվում է Սուրբ Ծննդյան տոնավաճառը։ Տուռոն կա։ 🎄'),
    go('mercado', 'Ve a la Plaza Mayor', 'Գնա Մայոր հրապարակ'),
    buy('mercado', 'mercado', 'Compra algo en un puesto del mercado', 'Գնիր ինչ-որ բան տոնավաճառի կրպակից'),
    photo('plazaMayor', 'Haz una foto de la Plaza Mayor', 'Լուսանկարիր Մայոր հրապարակը'),
  ] },
  { id: 'm31', es: 'La peluca de colores', hy: 'Գունավոր կեղծամը', lvl: 2, reward: { money: 30, xp: 70, stars: 2 }, steps: [
    msg('Carlos', 'Reto divertido: ponte una peluca de colores y ve a la chocolatería. ¡Ja, ja, ja! 🤡', 'Զվարճալի մարտահրավեր․ դիր գունավոր կեղծամ և գնա շոկոլադատուն։ Հա-հա-հա։ 🤡'),
    buy('mercado', 'mercado', 'Compra la peluca de colores en el mercado', 'Գնիր գունավոր կեղծամը տոնավաճառից'),
    go('chocolateria', 'Ve a la chocolatería con la peluca', 'Գնա շոկոլադատուն կեղծամով'),
    say([N('Lucía', '¡Ja, ja, ja! ¿Gayane? ¡Pareces un payaso de circo! ¿Qué te ha pasado?', 'Հա-հա-հա։ Գայանե՞։ Կրկեսի ծաղրածուի ես նման։ Ի՞նչ է պատահել։', 'f'), { me: [OK('¡Es un reto de Carlos! ¿A que estoy guapa?', 'Կառլոսի մարտահրավերն է։ Չէ՞ որ գեղեցիկ եմ։'), NO('Soy un pingüino.', 'Ես պինգվին եմ։')] }, N('Lucía', '¡Guapísima! Te invito a un chocolate por ser tan valiente.', 'Գեղեցկուհի։ Շոկոլադ եմ հյուրասիրում այսքան համարձակ լինելու համար։', 'f')], 'Lucía'),
  ] },
  { id: 'm32', es: 'Viaje a Toledo', hy: 'Ճամփորդություն Տոլեդո', lvl: 2, reward: { money: 30, xp: 80, stars: 2 }, steps: [
    phone('mama', 'Mamá'),
    go('atocha', 'Ve a la Estación de Atocha', 'Գնա Ատոչա կայարան'),
    spot('estacion', 'panel', 'Mira el panel de salidas', 'Նայիր մեկնումների ցուցատախտակը', { wait: 'modal' }),
    spot('estacion', 'taquilla', 'Compra un billete de ida y vuelta a Toledo', 'Գնիր գնալու-վերադառնալու տոմս դեպի Տոլեդո'),
  ] },
  { id: 'm33', es: 'Mi casa, mi estilo', hy: 'Իմ տունը, իմ ոճը', lvl: 2, reward: { money: 40, xp: 90, stars: 2 }, steps: [
    msg('Gayane', 'Mi salón está un poco vacío… ¡Voy a comprar muebles!', 'Հյուրասենյակս մի քիչ դատարկ է… Կահույք կգնեմ։'),
    go('centro', 'Ve al Centro Comercial Luna', 'Գնա Լուսին առևտրի կենտրոն'),
    buy('mueble', 'centro', 'Compra un mueble en la tienda de muebles', 'Գնիր կահույք կահույքի խանութից'),
    go('casa', 'Vuelve a casa para verlo', 'Վերադարձիր տուն՝ տեսնելու'),
  ] },
  { id: 'm34', es: 'Joyas para la fiesta', hy: 'Զարդեր տոնի համար', lvl: 2, reward: { money: 30, xp: 70, stars: 2 }, steps: [
    msg('Sofía', 'El sábado hay fiesta de Navidad en mi casa. ¡Ponte guapa! ✨', 'Շաբաթ օրը իմ տանը Սուրբ Ծննդյան երեկույթ է։ Գեղեցիկ հագնվիր։ ✨'),
    buy('joya', 'centro', 'Compra un accesorio en la joyería', 'Գնիր աքսեսուար զարդերի խանութից'),
    buy('ropa', 'boutique', 'Compra un abrigo o unas botas nuevas', 'Գնիր նոր վերարկու կամ կոշիկներ'),
  ] },
  { id: 'm35', es: 'El coche de mis sueños', hy: 'Իմ երազանքի մեքենան', lvl: 3, reward: { money: 100, xp: 150, stars: 3 }, steps: [
    msg('Concesionario Luna', '¡Ofertas de invierno! Ven a ver nuestros coches nuevos. 🚗', 'Ձմեռային առաջարկներ։ Արի տես մեր նոր մեքենաները։ 🚗'),
    go('centro', 'Ve al Centro Comercial Luna', 'Գնա Լուսին առևտրի կենտրոն'),
    spot('centro', 'concesionario', 'Mira los coches en el concesionario', 'Նայիր մեքենաները ավտոսրահում', { wait: 'modal' }),
  ] },
  { id: 'm36', es: 'Clase de flamenco', hy: 'Ֆլամենկոյի դաս', lvl: 1, reward: { money: 30, xp: 80, stars: 2 }, steps: [
    phone('carmen', 'Carmen'),
    go('estudio', 'Ve al estudio de baile', 'Գնա պարի ստուդիա'),
    spot('estudio', 'profesora', 'Haz la clase (elige Flamenco)', 'Անցիր դասը (ընտրիր Ֆլամենկո)'),
  ] },
  { id: 'm37', es: '¿Quién quiere ser millonaria?', hy: 'Ո՞վ է ուզում միլիոնատեր դառնալ', lvl: 2, reward: { money: 50, xp: 100, stars: 2 }, steps: [
    phone('alberto', 'Don Alberto'),
    go('academia', 'Ve a la Academia', 'Գնա Ակադեմիա'),
    spot('academia', 'millonario', 'Juega a «¿Quién quiere ser millonario?»', 'Խաղա «Ո՞վ է ուզում միլիոնատեր դառնալ»', { wait: 'modal' }),
    spot('academia', 'gramatica', 'Corrige los errores de gramática', 'Ուղղիր քերականական սխալները', { wait: 'modal' }),
  ] },
  { id: 'm38', es: 'Turista en apuros', hy: 'Նեղն ընկած զբոսաշրջիկ', lvl: 2, reward: { money: 40, xp: 90, stars: 2 }, steps: [
    meet('sol', 'Emma', true, [N('Emma', 'Hola… Perdona… Soy de Italia. Busco el Palacio Real. ¿Me ayudas?', 'Բարև… Ներողություն… Իտալիայից եմ։ Թագավորական պալատն եմ փնտրում։ Կօգնե՞ս։', 'f'), { me: [OK('¡Claro! Está al oeste, sigue recto por esta calle y gira a la izquierda.', 'Իհարկե։ Արևմուտքում է, ուղիղ գնա այս փողոցով և թեքվիր ձախ։'), NO('No sé, yo soy un árbol.', 'Չգիտեմ, ես ծառ եմ։')] }, N('Emma', '¿Puedes llevarme en tu taxi? ¡Hace mucho frío!', 'Կարո՞ղ ես ինձ տանել քո տաքսիով։ Շատ ցուրտ է։', 'f'), { me: [OK('Sí, sube. Te llevo ahora mismo.', 'Այո, նստիր։ Հենց հիմա կտանեմ։'), NO('No, camina tres horas.', 'Ոչ, երեք ժամ քայլիր։')] }], 'Una turista necesita ayuda en la Puerta del Sol', 'Զբոսաշրջիկուհուն օգնություն է պետք Պուերտա դել Սոլում'),
    ride({ p: pas('Emma', 'f', 'Էմմա'), from: 'sol', to: 'palacio', fare: 12 }, 'Lleva a Emma al Palacio Real', 'Տար Էմմային Թագավորական պալատ'),
    photo('palacio', 'Hazle una foto a Emma delante del Palacio', 'Լուսանկարիր Էմմային պալատի առջև'),
  ] },
  { id: 'm39', es: 'Planear el día', hy: 'Պլանավորել օրը', lvl: 1, reward: { money: 20, xp: 50, stars: 1 }, steps: [
    say([N('Gayane', 'Hoy quiero organizarme bien. Voy a usar la Agenda del móvil.', 'Այսօր ուզում եմ լավ կազմակերպվել։ Կօգտագործեմ հեռախոսի Օրացույցը։', 'f')], 'Gayane'),
    { t: 'flag', flag: 'planRewarded', es: 'Abre la Agenda del móvil y planea tres actividades', hy: 'Բացիր հեռախոսի Օրացույցը և պլանավորիր երեք գործողություն' },
    phone('lucia', 'Lucía'),
  ] },
  // ---------- Pasajeros de la calle ----------
  { id: 'm47', es: '¡Taxi, taxi!', hy: 'Տաքսի՛, տաքսի՛', lvl: 1, reward: { money: 50, xp: 90, stars: 2 }, steps: [
    msg('Taxi Madrid', 'Hoy hay mucha gente en la calle que necesita un taxi. Busca a las personas con 🙋 en el mapa, para a su lado y llévalas a su destino.', 'Այսօր փողոցում շատ մարդկանց տաքսի է պետք։ Քարտեզում փնտրիր 🙋 նշանով մարդկանց, կանգնիր նրանց կողքին և տար նպատակակետ։'),
    { t: 'rides', n: 3, es: 'Lleva a 3 pasajeros de la calle', hy: 'Տար փողոցի 3 ուղևորի' },
    msg('Taxi Madrid', '¡Fantástico! Tres pasajeros contentos. ¡Eres una taxista de verdad! 🚕⭐', 'Հիանալի է։ Երեք գոհ ուղևոր։ Դու իսկական տաքսիստուհի ես։ 🚕⭐'),
  ] },
  { id: 'm48', es: 'La hora punta', hy: 'Պիկ ժամ', lvl: 2, reward: { money: 90, xp: 140, stars: 3 }, steps: [
    msg('Taxi Madrid', '¡Es la hora punta! Todo Madrid quiere un taxi. ¿Puedes llevar a 5 pasajeros?', 'Պիկ ժամ է։ Ամբողջ Մադրիդը տաքսի է ուզում։ Կարո՞ղ ես 5 ուղևոր տանել։'),
    { t: 'rides', n: 5, es: 'Lleva a 5 pasajeros', hy: 'Տար 5 ուղևոր' },
  ] },
  // ---------- Contrarreloj: llevar al pasajero a tiempo ----------
  { id: 'm41', es: 'El tren no espera', hy: 'Գնացքը չի սպասում', lvl: 1, reward: { money: 45, xp: 80, stars: 2 }, steps: [
    msg('Taxi Madrid', '¡Urgente! El señor Martín está en la Plaza Mayor y su tren sale muy pronto desde Atocha. ⏱', 'Շտապ։ Պարոն Մարտինը Մայոր հրապարակում է, և նրա գնացքը շուտով մեկնում է Ատոչայից։ ⏱'),
    ride({ p: pas('Señor Martín', 'm', 'պարոն Մարտին'), from: 'plazaMayor', to: 'atocha', fare: 18, timeLimit: 'auto', timeFactor: 1.35, mustArrive: true, timeBonus: 10,
      lateLine: '¡Oh, no! Mi tren ya se ha ido…', lateLineHy: 'Օ, ոչ։ Գնացքս արդեն գնաց…',
      pickupLines: [N('Señor Martín', '¡Buenos días! A la Estación de Atocha, por favor. ¡Mi tren sale en pocos minutos!', 'Բարի լույս։ Ատոչա կայարան, խնդրում եմ։ Գնացքս մի քանի րոպեից մեկնում է։', 'm'),
        { me: [OK('¡Vamos! Abróchese el cinturón. Llegaremos a tiempo.', 'Գնացինք։ Ամրացրեք գոտին։ Ժամանակին կհասնենք։'), NO('Primero vamos a tomar un café.', 'Նախ սուրճ խմենք։')] }] },
      'Lleva al señor Martín a Atocha antes de que salga su tren', 'Տար պարոն Մարտինին Ատոչա, մինչև գնացքը մեկնի'),
    msg('Señor Martín', '¡Lo he conseguido! Ya estoy en el tren. ¡Muchísimas gracias, Gayane! 🚆', 'Հասցրի։ Արդեն գնացքում եմ։ Շատ շնորհակալ եմ, Գայանե։ 🚆'),
  ] },
  { id: 'm42', es: 'El examen de Paula', hy: 'Պաուլայի քննությունը', lvl: 1, reward: { money: 40, xp: 80, stars: 2 }, steps: [
    msg('Taxi Madrid', 'Paula se ha dormido y tiene un examen en la Academia de Español. ¡Recógela en la Plaza de España!', 'Պաուլան քնել է, և Իսպաներենի ակադեմիայում քննություն ունի։ Վերցրու նրան Իսպանիայի հրապարակից։'),
    ride({ p: pas('Paula', 'f', 'Պաուլա'), from: 'plazaEspana', to: 'academia', fare: 12, timeLimit: 'auto', timeFactor: 1.3, mustArrive: true,
      lateLine: 'Uf… El examen ya ha empezado. Tendré que hacerlo otro día.', lateLineHy: 'Ուֆ… Քննությունն արդեն սկսվել է։ Ստիպված կլինեմ այլ օր հանձնել։',
      pickupLines: [N('Paula', '¡Hola! ¡Me he dormido! Mi examen empieza dentro de un rato. ¡A la Academia, rápido!', 'Բարև։ Քնել եմ մնացել։ Քննությունս շուտով սկսվում է։ Ակադեմիա, արագ։', 'f'),
        { me: [OK('¡Tranquila! Te llevo ahora mismo. ¡Suerte en el examen!', 'Հանգիստ։ Հենց հիմա կտանեմ։ Հաջողություն քննությանը։'), NO('Los exámenes son aburridos. Vamos al cine.', 'Քննությունները ձանձրալի են։ Գնանք կինո։')] }] },
      'Lleva a Paula a la Academia antes del examen', 'Տար Պաուլային ակադեմիա մինչև քննությունը'),
    msg('Paula', '¡He sacado un diez! 🎉 Gracias por llevarme tan rápido.', 'Տասը ստացա։ 🎉 Շնորհակալություն, որ այդքան արագ տարար։'),
  ] },
  { id: 'm43', es: 'Toby está malito', hy: 'Թոբին հիվանդ է', lvl: 2, reward: { money: 55, xp: 100, stars: 3 }, steps: [
    msg('Taxi Madrid', 'La señora Rosa está en el Parque del Retiro con su perro Toby. Está malito y tiene que ir al veterinario. 🐶', 'Տիկին Ռոզան Ռետիրո այգում է իր Թոբի շան հետ։ Թոբին հիվանդ է, և պետք է գնա անասնաբույժի մոտ։ 🐶'),
    ride({ p: pas('Señora Rosa', 'f', 'տիկին Ռոզա'), from: 'retiro', to: 'mascotas', fare: 20, timeLimit: 'auto', timeFactor: 1.15, mustArrive: true, timeBonus: 12,
      lateLine: 'La clínica ya ha cerrado… Mañana volveremos.', lateLineHy: 'Կլինիկան արդեն փակվել է… Վաղը կվերադառնանք։',
      pickupLines: [N('Señora Rosa', 'Gracias por venir. Toby tiene fiebre y la clínica cierra pronto. ¿Podemos ir rápido?', 'Շնորհակալ եմ, որ եկաք։ Թոբին ջերմություն ունի, իսկ կլինիկան շուտով փակվում է։ Կարո՞ղ ենք արագ գնալ։', 'f'),
        { me: [OK('Claro que sí. Pobrecito Toby… ¡Vamos a la clínica!', 'Իհարկե։ Խեղճ Թոբի… Գնանք կլինիկա։'), NO('Los perros no pueden subir a mi coche nunca.', 'Շները երբեք չեն կարող նստել իմ մեքենան։')] }] },
      'Lleva a Toby a la clínica de mascotas antes de que cierre', 'Տար Թոբիին կենդանիների կլինիկա, մինչև այն կփակվի'),
    msg('Señora Rosa', 'El veterinario dice que Toby ya está mejor. ¡Mira cómo mueve la cola! 🐕💕', 'Անասնաբույժն ասում է, որ Թոբին արդեն ավելի լավ է։ Նայիր, թե ինչպես է պոչը շարժում։ 🐕💕'),
  ] },
  { id: 'm44', es: 'El pastel de cumpleaños', hy: 'Ծննդյան տորթը', lvl: 2, reward: { money: 50, xp: 100, stars: 3 }, steps: [
    msg('Carlos', '¡Gayane, ayuda! La fiesta de mi abuela empieza pronto y el pastel está en el supermercado. 🎂', 'Գայանե, օգնիր։ Տատիկիս տոնը շուտով սկսվում է, իսկ տորթը սուպերմարկետում է։ 🎂'),
    ride({ p: pas('Carlos', 'm', 'Կառլոս'), from: 'super', to: 'restaurante', fare: 15, timeLimit: 'auto', timeFactor: 1.1, mustArrive: true,
      lateLine: 'Ay… La fiesta ya ha terminado. ¡Y el pastel se ha derretido un poco!', lateLineHy: 'Վայ… Տոնն արդեն ավարտվել է։ Իսկ տորթը մի քիչ հալվել է։',
      pickupLines: [N('Carlos', '¡Ya tengo el pastel! Al Restaurante Casa Lucía. Pero conduce con cuidado, ¡que no se caiga!', 'Տորթն արդեն ինձ մոտ է։ Կասա Լուսիա ռեստորան։ Բայց զգույշ վարիր, որ չընկնի։', 'm'),
        { me: [OK('Rápido pero con cuidado. ¡Agárralo bien!', 'Արագ, բայց զգույշ։ Լավ բռնիր։'), NO('¿Me das un trozo ahora?', 'Հիմա մի կտոր կտա՞ս։')] }] },
      'Lleva a Carlos y el pastel al restaurante a tiempo', 'Տար Կառլոսին և տորթը ռեստորան ժամանակին'),
    say([N('Abuela de Carlos', '¡Qué pastel tan bonito! Gracias, guapa. ¡Toma un trozo!', 'Ինչ գեղեցիկ տորթ է։ Շնորհակալ եմ, սիրունս։ Վերցրու մի կտոր։', 'f'), { me: [OK('¡Feliz cumpleaños! Muchas gracias.', 'Շնորհավոր ծնունդդ։ Շատ շնորհակալություն։'), NO('No me gustan los pasteles.', 'Ես տորթ չեմ սիրում։')] }], 'Abuela', 'f'),
  ] },
  { id: 'm45', es: 'La estrella llega tarde', hy: 'Աստղը ուշանում է', lvl: 2, reward: { money: 70, xp: 110, stars: 3 }, steps: [
    msg('Taxi Madrid', 'Un cantante famoso tiene un concierto en la Puerta del Sol. Está en el Centro Comercial Luna. ¡No puede llegar tarde! 🎤', 'Հայտնի երգիչը համերգ ունի Պուերտա դել Սոլում։ Նա Լունա առևտրի կենտրոնում է։ Չի կարող ուշանալ։ 🎤'),
    ride({ p: pas('Álex Estrella', 'm', 'Ալեքս Էստրելլա'), from: 'centro', to: 'sol', fare: 30, timeLimit: 'auto', timeFactor: 1.05, mustArrive: true, timeBonus: 15,
      lateLine: '¡El público ya se ha ido a casa! Bueno… cantaré otro día.', lateLineHy: 'Հանդիսատեսն արդեն տուն է գնացել։ Դե… այլ օր կերգեմ։',
      pickupLines: [N('Álex Estrella', '¡Hola! Sí, soy yo, el cantante. ¡Mi concierto empieza ya! A la Puerta del Sol, por favor.', 'Բարև։ Այո, ես եմ՝ երգիչը։ Համերգս հենց հիմա է սկսվում։ Պուերտա դել Սոլ, խնդրում եմ։', 'm'),
        { me: [OK('¡Me encantan sus canciones! Vamos rápido.', 'Ձեր երգերը շատ եմ սիրում։ Արագ գնանք։'), NO('¿Puede cantar en mi coche toda la noche?', 'Կարո՞ղ եք ամբողջ գիշեր երգել իմ մեքենայում։')] }] },
      'Lleva al cantante a su concierto a tiempo', 'Տար երգչին համերգին ժամանակին'),
    msg('Álex Estrella', '¡El concierto ha sido genial! Te he dedicado una canción: «La taxista de Madrid». 🎶', 'Համերգը հիանալի էր։ Մի երգ քեզ նվիրեցի․ «Մադրիդի տաքսիստուհին»։ 🎶'),
  ] },
  { id: 'm46', es: 'Contrarreloj por Madrid', hy: 'Մրցավազք ժամանակի դեմ Մադրիդով', lvl: 3, reward: { money: 120, xp: 200, stars: 4 }, steps: [
    msg('Taxi Madrid', '¡Día de locos! Tres pasajeros con mucha prisa, uno detrás de otro. ¿Puedes con todo? ⏱⏱⏱', 'Խենթ օր է։ Երեք շտապող ուղևոր՝ մեկը մյուսի հետևից։ Կհասցնե՞ս։ ⏱⏱⏱'),
    ride({ p: pas('Doctora Elena', 'f', 'բժշկուհի Ելենա'), from: 'sol', to: 'mascotas', fare: 20, timeLimit: 'auto', timeFactor: 0.95, mustArrive: true,
      lateLine: 'Llego tarde a la operación… ¡Qué desastre!', lateLineHy: 'Վիրահատությանն ուշանում եմ… Ինչ աղետ է։' },
      'Pasajero 1: lleva a la doctora a la clínica', 'Ուղևոր 1․ տար բժշկուհուն կլինիկա'),
    ride({ p: pas('Hugo', 'm', 'Ուգո'), from: 'mascotas', to: 'pista', fare: 20, timeLimit: 'auto', timeFactor: 0.95, mustArrive: true,
      lateLine: '¡La competición de patinaje ya ha empezado sin mí!', lateLineHy: 'Չմուշկասահքի մրցույթն արդեն սկսվել է առանց ինձ։' },
      'Pasajero 2: lleva a Hugo a la pista de hielo', 'Ուղևոր 2․ տար Ուգոյին սառցադաշտ'),
    ride({ p: pas('Señora Inés', 'f', 'տիկին Ինես'), from: 'pista', to: 'palacio', fare: 25, timeLimit: 'auto', timeFactor: 0.95, mustArrive: true, timeBonus: 20,
      lateLine: 'La visita al Palacio ya ha terminado…', lateLineHy: 'Պալատի այցելությունն արդեն ավարտվել է…' },
      'Pasajero 3: lleva a la señora Inés al Palacio Real', 'Ուղևոր 3․ տար տիկին Ինեսին Թագավորական պալատ'),
    msg('Taxi Madrid', '¡Increíble! Eres la taxista más rápida y segura de Madrid. 🏆', 'Անհավանական է։ Դու Մադրիդի ամենաարագ և ամենաապահով տաքսիստուհին ես։ 🏆'),
  ] },
  { id: 'm40', es: 'El gran festival de invierno', hy: 'Ձմեռային մեծ փառատոնը', lvl: 3, reward: { money: 200, xp: 300, stars: 5 }, steps: [
    msg('Ayuntamiento', '¡Esta noche es el Gran Festival de Invierno de Madrid! Te esperamos en la Puerta del Sol. 🎆', 'Այս գիշեր Մադրիդի Ձմեռային մեծ փառատոնն է։ Սպասում ենք քեզ Պուերտա դել Սոլում։ 🎆'),
    buy('ropa', 'boutique', 'Ponte guapa: compra ropa nueva', 'Գեղեցիկ հագնվիր․ գնիր նոր հագուստ'),
    { t: 'night', es: 'Espera a la noche', hy: 'Սպասիր գիշերվան' },
    meet('sol', 'Lucía', true, [N('Lucía', '¡Gayane! ¡Estamos todos aquí: Sofía, Sara, Carlos, Carmen y Don Alberto!', 'Գայանե։ Բոլորս այստեղ ենք․ Սոֆիան, Սառան, Կառլոսը, Կարմենը և դոն Ալբերտոն։', 'f'), N('Don Alberto', 'Gayane, has aprendido muchísimo español este invierno. ¡Estamos muy orgullosos de ti!', 'Գայանե, այս ձմեռ շատ իսպաներեն ես սովորել։ Շատ հպարտ ենք քեզնով։', 'm'), { me: [OK('¡Muchas gracias a todos! Madrid ya es mi segunda casa.', 'Շատ շնորհակալություն բոլորին։ Մադրիդն արդեն իմ երկրորդ տունն է։'), NO('No sé quiénes sois.', 'Չգիտեմ՝ ով եք դուք։')] }, N('Carmen', '¡Y ahora, a bailar todos juntos! ¡Feliz invierno!', 'Իսկ հիմա՝ բոլորս միասին պարենք։ Երջանիկ ձմեռ։', 'f')], 'Ve a la Puerta del Sol', 'Գնա Պուերտա դել Սոլ'),
    photo('sol', 'Haz una foto del gran árbol de Sol', 'Լուսանկարիր Սոլի մեծ տոնածառը'),
    { t: 'finale' },
  ] },
];

// ---------- motor ----------
let cur = null; // {M, i, marker, npc, off, t0, running}
const MS = () => MISSIONS.find(m => m.id === state.activeMission);

function targetOf(loc) {
  if (!loc) return null;
  if (typeof loc === 'object') return { x: loc.x, z: loc.z, es: loc.es, hy: loc.hy };
  if (LOCS[loc]) { const L = LOCS[loc]; return L.center && !L.interior ? { x: L.center[0], z: L.center[1], es: L.es, hy: L.hy, r: 22 } : { x: L.x, z: L.z, es: L.es, hy: L.hy, interior: L.interior, stopX: L.stopX, stopZ: L.stopZ }; }
  if (LM[loc]) { const p = LM[loc]; if (loc === 'rink' || loc === 'pista') return { x: LM.rink.entry.x, z: LM.rink.entry.z }; return { x: p.x, z: (loc === 'arena' ? p.z + 20 : loc === 'igloo' ? p.z + 4 : p.z) }; }
  if (loc === 'pista') return { x: LM.rink.entry.x, z: LM.rink.entry.z };
  return null;
}
function clearStep() {
  if (!cur) return;
  if (cur.marker) removeMarker(cur.marker); cur.marker = null;
  if (cur.npc) { cur.npc.group.removeFromParent(); cur.npc = null; }
  if (cur.off) { cur.off(); cur.off = null; }
}
export function startMission(id) {
  const M = MISSIONS.find(m => m.id === id); if (!M) return;
  if (cur) clearStep();
  state.activeMission = id; state.missionStep = 0; save();
  bigToast('⭐ ' + es(M.es, M.hy), es('Nueva misión', 'Նոր առաքելություն'));
  speak(M.es); sfx('magic');
  cur = { M, i: 0 }; setTimeout(() => beginStep(), 1500);
}
function advance() {
  clearStep(); if (!cur) return;
  cur.i++; state.missionStep = cur.i; save();
  if (cur.i >= cur.M.steps.length) return complete();
  sfx('ok'); setTimeout(beginStep, 600);
}
function complete() {
  const M = cur.M; cur = null;
  state.activeMission = null; state.missionStep = 0;
  if (!state.missionsDone.includes(M.id)) state.missionsDone.push(M.id);
  save(); setObjective(null); G.setGPS(null);
  bigToast('🏆 ' + es('¡Misión cumplida!', 'Առաքելությունը կատարված է։'), es(M.es, M.hy));
  speak('¡Misión cumplida! ' + M.es);
  reward({ ...M.reward, reason: 'Misión: ' + M.es });
  const next = MISSIONS.find(m => !state.missionsDone.includes(m.id) && m.lvl <= levelTier());
  if (next) setTimeout(() => receiveMessage('Misiones', `Nueva misión disponible: «${next.es}». Mira la app Misiones.`, `Նոր առաքելություն․ «${next.hy}»։ Նայիր Առաքելություններ հավելվածը։`), 6000);
}
const levelTier = () => level() >= 6 ? 3 : level() >= 3 ? 2 : 1;

function objective(S) { setObjective(`${cur.M.es}: ${S.es}`, `${cur.M.hy}․ ${S.hy}`, es(`Paso ${cur.i + 1} de ${cur.M.steps.length}`, `Քայլ ${cur.i + 1}՝ ${cur.M.steps.length}-ից`)); }
function point(T, icon = '⭐', color = '#ff4fa3') { if (!T) return; cur.marker = addMarker(T.x, T.z, { color, mapIcon: icon }); G.setGPS({ x: T.x, z: T.z, es: T.es || cur.M.es, hy: T.hy || cur.M.hy }); }

async function beginStep() {
  if (!cur) return;
  const S = cur.M.steps[cur.i]; cur.t0 = Date.now(); cur.photos0 = state.photos.length;
  const me = cur;
  const still = () => cur === me;
  try {
    switch (S.t) {
      case 'msg': receiveMessage(S.from, S.es, S.hy); setTimeout(() => still() && advance(), 2500); break;
      case 'talk': await waitFree(); if (!still()) return; await talk(S.lines, { name: S.name, gender: S.gender }); if (still()) advance(); break;
      case 'call': await waitFree(); if (!still()) return; toast(`Llamada entrante: ${S.name}`, `Մուտքային զանգ․ ${S.name}`, '📞'); sfx('notify'); await new Promise(r => setTimeout(r, 1400)); await call(S.id, S.name); if (still()) advance(); break;
      case 'go': { const T = targetOf(S.loc); objective(S); point(T, '📍'); break; }
      case 'room': objective(S); point(targetOf(Object.keys(LOCS).find(k => LOCS[k].interior === S.room))); break;
      case 'spot': {
        objective(S);
        if (!G.room || G.room.id !== S.room) point(targetOf(Object.keys(LOCS).find(k => LOCS[k].interior === S.room)), '⭐');
        else G.setGPS(null);
        break;
      }
      case 'game': { objective(S); const T = targetOf(S.loc); point(T, '🎮', '#8f6bff'); G.gameDone = null; break; }
      case 'photo': objective(S); if (S.target) { const sp = LM.photoSpots.find(s => s.id === S.target); if (sp) point({ x: sp.x, z: sp.z, es: sp.es, hy: sp.hy }, '📷', '#4fc3ff'); } break;
      case 'buy': { objective(S); const T = targetOf(S.loc); if (T && !(G.room && LOCS[S.loc] && G.room.id === LOCS[S.loc].interior)) point(T, '🛍️', '#ce93d8'); break; }
      case 'ask': objective(S); G.lastAsked = null; break;
      case 'bus': objective(S); G.lastBus = null; break;
      case 'taxi': {
        objective(S); await waitFree(); if (!still()) return;
        toast('Nuevo viaje en la app Taxi.', 'Նոր ուղևորություն Տաքսի հավելվածում։', '🚕');
        const ok = await startSpecialRide(S.spec);
        if (!still()) return;
        if (ok === 'late') { toast('No has llegado a tiempo. ¡Vamos a intentarlo otra vez!', 'Ժամանակին չհասար։ Եկ նորից փորձենք։', '🔁'); setTimeout(() => still() && beginStep(), 4000); }
        else if (ok === false) { toast('El viaje se ha cancelado. Lo intentamos otra vez.', 'Ուղևորությունը չեղարկվեց։ Կրկին կփորձենք։', '🔁'); setTimeout(() => still() && beginStep(), 3000); }
        else advance();
        break;
      }
      case 'meet': {
        objective(S); const T = targetOf(S.loc); const x = T.x + S.off[0], z = T.z + S.off[1];
        const hm = randomNPC(S.name.length * 0.173 % 1, { female: S.female, lod: 0 }); hm.group.position.set(x, 0.18, z); G.scene.add(hm.group); cur.npc = hm;
        cur.marker = addMarker(x, z, { color: '#ffd54f', mapIcon: '🧍', radius: 1.6 }); G.setGPS({ x, z, es: S.name, hy: S.name });
        const npcRec = { h: hm, talking: false };
        cur.off = addInteraction({ x, z, r: 2.6, es: `Hablar con ${S.name}`, hy: `Խոսել ${S.name}-ի հետ`, when: () => !G.busy && !G.busySoft, action: async () => {
          await talk(S.lines, { npc: npcRec, name: S.name, gender: S.female ? 'f' : 'm' }); if (still()) advance();
        } });
        const idle = addHook('onFrame', (dt) => { if (!hm.group.parent) return idle(); hm.group.lookAt(P.x, 0.18, P.z); hm.update(dt, { mode: npcRec.talking ? 'talk' : 'wave' }); });
        const off0 = cur.off; cur.off = () => { off0(); idle(); };
        break;
      }
      case 'night': objective(S); break;
      case 'car': objective(S); if (G.mode !== 'car') point({ x: G.carPhys.x, z: G.carPhys.z, es: 'Tu coche', hy: 'Քո մեքենան' }, '🚗', '#4fc3ff'); break;
      case 'rides': objective(S); cur.rides0 = state.taxiRides; G.setGPS(null); break;
      case 'flag': objective(S); break;
      case 'snow': if (G.env) G.env.intensity = S.v; advance(); break;
      case 'nocar': G.carHidden = true; if (G.mode === 'car') exitCar(); G.car.visible = false; G.carPhys.x += 9999; advance(); break;
      case 'carback': G.carHidden = false; { const L = LOCS.casa; G.carPhys.reset(L.stopX, L.stopZ, 0); G.car.visible = true; } advance(); break;
      case 'finale': fireworks(); advance(); break;
    }
  } catch (e) { console.error(e); }
}
function waitFree() { return new Promise(r => { const chk = () => (G.busy || G.busySoft || G.paused) ? setTimeout(chk, 500) : r(); chk(); }); }

// comprobaciones por fotograma
function check() {
  if (!cur) return;
  const S = cur.M.steps[cur.i]; if (!S) return;
  const p = playerPos();
  switch (S.t) {
    case 'go': {
      const T = targetOf(S.loc); if (!T) return;
      if (S.near) { if (Math.hypot(p.x - T.x, p.z - T.z) < 16) advance(); return; }
      if (S.car && G.mode !== 'car') return;
      if (T.interior && G.room && G.room.id === T.interior) return advance();
      const d = Math.hypot(p.x - T.x, p.z - T.z), d2 = T.stopX !== undefined ? Math.hypot(p.x - T.stopX, p.z - T.stopZ) : 1e9;
      if (Math.min(d, d2) < (T.r || (S.car ? 14 : 8))) advance();
      break;
    }
    case 'room': if (G.room && G.room.id === S.room) advance(); break;
    case 'spot': if (G.room && G.room.id === S.room && cur.marker) { removeMarker(cur.marker); cur.marker = null; G.setGPS(null); } break;
    case 'game': if (G.gameDone && G.gameDone.id === S.id) { G.gameDone = null; advance(); } break;
    case 'photo': if (state.photos.length > cur.photos0 || state.photos.length === 12 && G.gameDone?.id === 'photo') { const last = state.photos[state.photos.length - 1]; cur.photos0 = state.photos.length; if (!S.target || (last && last.id === S.target)) advance(); else toast('Esa foto no es del lugar que buscamos.', 'Այդ լուսանկարը մեր փնտրած վայրից չէ։', '📷'); } break;
    case 'buy': if (G.lastPurchase && G.lastPurchase.t > cur.t0 && G.lastPurchase.type === S.type && !G.busy) advance(); break;
    case 'ask': if (G.lastAsked && !G.busy) advance(); break;
    case 'bus': if (G.lastBus === 'p6') advance(); else if (G.lastBus) { toast('Esa no es la parada. Coge otro autobús hasta la Parada Casa.', 'Դա այդ կանգառը չէ։ Նստիր մեկ այլ ավտոբուս մինչև Տան կանգառ։', '🚌'); G.lastBus = null; } break;
    case 'night': if (G.hour >= 18 || G.hour < 6) advance(); break;
    case 'car': if (G.mode === 'car') advance(); break;
    case 'flag': if (state[S.flag]) advance(); break;
    case 'rides': {
      const done = state.taxiRides - (cur.rides0 ?? state.taxiRides);
      if (done >= S.n) advance();
      else if (cur.ridesShown !== done) { cur.ridesShown = done; setObjective(`${cur.M.es}: ${S.es}`, `${cur.M.hy}․ ${S.hy}`, es(`Pasajeros: ${done} de ${S.n} · Busca 🙋 en el mapa`, `Ուղևորներ՝ ${done}/${S.n} · Փնտրիր 🙋 քարտեզում`)); }
      break;
    }
  }
}

// gancho de spots: la misión intercepta el lugar si coincide con el paso actual
function onSpot(id, roomId) {
  if (!cur) return false;
  const S = cur.M.steps[cur.i];
  if (!S || S.t !== 'spot' || !G.room || G.room.id !== S.room || id !== S.spot) return false;
  const me = cur;
  if (S.dialog) { talk(S.dialog, {}).then(() => cur === me && advance()); return true; }
  G.spotPromise = null;
  handleSpot(id, roomId);
  Promise.resolve(G.spotPromise).then(async () => {
    if (S.wait === 'modal') await new Promise(r => { const chk = () => (G.busy || document.querySelector('.modal')) ? setTimeout(chk, 500) : r(); setTimeout(chk, 800); });
    if (cur === me) advance();
  });
  return true;
}

function fireworks() {
  import('three').then(THREE => {
    const pts = []; const L = LOCS.sol.center;
    for (let k = 0; k < 10; k++) setTimeout(() => {
      const geo = new THREE.BufferGeometry(); const n = 160; const pos = new Float32Array(n * 3); const vel = [];
      const cx = L[0] + (Math.random() - 0.5) * 40, cy = 30 + Math.random() * 20, cz = L[1] + (Math.random() - 0.5) * 40;
      for (let i = 0; i < n; i++) { pos[i * 3] = cx; pos[i * 3 + 1] = cy; pos[i * 3 + 2] = cz; const a = Math.random() * 6.28, b = Math.acos(Math.random() * 2 - 1); vel.push([Math.sin(b) * Math.cos(a) * 14, Math.cos(b) * 14, Math.sin(b) * Math.sin(a) * 14]); }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({ color: ['#ff4fa3', '#a66bff', '#ffd54f', '#4fc3ff', '#ffffff'][k % 5], size: 0.8, transparent: true, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending });
      const p = new THREE.Points(geo, mat); G.scene.add(p); sfx('splat');
      let life = 2.5; const off = addHook('onFrame', (dt) => { life -= dt; const a = geo.attributes.position.array; for (let i = 0; i < n; i++) { vel[i][1] -= 6 * dt; a[i * 3] += vel[i][0] * dt; a[i * 3 + 1] += vel[i][1] * dt; a[i * 3 + 2] += vel[i][2] * dt; } geo.attributes.position.needsUpdate = true; mat.opacity = Math.max(0, life / 2.5); if (life <= 0) { off(); G.scene.remove(p); geo.dispose(); } });
    }, k * 600);
  });
  bigToast('🎆 ' + es('¡Feliz invierno, Gayane!', 'Երջանիկ ձմեռ, Գայանե։'), es('Has completado la historia principal. ¡Sigue explorando Madrid!', 'Ավարտեցիր գլխավոր պատմությունը։ Շարունակիր ուսումնասիրել Մադրիդը։'));
}

// ---------- app Misiones ----------
function app(c) {
  const tier = levelTier();
  c.appendChild(h('div', { class: 'ph-item' }, `<b>${es('Misiones cumplidas', 'Կատարված առաքելություններ')}: ${state.missionsDone.length} / ${MISSIONS.length}</b>`));
  if (cur) {
    const S = cur.M.steps[cur.i];
    const it = h('div', { class: 'ph-item dark' }, `<b>▶ ${es(cur.M.es, cur.M.hy)}</b>${S && S.es ? es(S.es, S.hy) : ''}<div class="muted">${es('Paso', 'Քայլ')} ${cur.i + 1}/${cur.M.steps.length}</div>`);
    it.appendChild(btn('Abandonar', 'Թողնել', () => { clearStep(); cur = null; state.activeMission = null; save(); setObjective(null); G.setGPS(null); refreshApp(); }, 'small bad'));
    c.appendChild(it);
  }
  for (const M of MISSIONS) {
    const done = state.missionsDone.includes(M.id); const locked = M.lvl > tier;
    const it = h('div', { class: 'ph-item' + (locked ? ' lock' : '') }, `<b>${done ? '✅' : locked ? '🔒' : '⭐'} ${es(M.es, M.hy)}</b><span class="muted">${'⭐'.repeat(M.reward.stars)} · ${M.reward.money} € · ${M.steps.length} ${es('pasos', 'քայլ')}${locked ? ' · ' + es(`Nivel ${M.lvl === 2 ? 3 : 6}`, `Մակարդակ ${M.lvl === 2 ? 3 : 6}`) : ''}</span>`);
    if (!locked && (!cur || cur.M !== M)) it.appendChild(btn(done ? 'Repetir' : 'Empezar', done ? 'Կրկնել' : 'Սկսել', () => { togglePhone(false); startMission(M.id); }, 'small ' + (done ? 'ghost' : 'ok')));
    c.appendChild(it);
  }
}

export function initMissions() {
  registerApp('misiones', app);
  addHook('onSpot', onSpot);
  addHook('onEnterRoom', () => { if (cur) { const S = cur.M.steps[cur.i]; if (S && S.t === 'spot' && G.room && G.room.id === S.room) G.setGPS(null); } });
  // reanudar misión guardada
  document.addEventListener('game-start', (e) => {
    if (state.activeMission && MS()) { cur = { M: MS(), i: Math.min(state.missionStep, MS().steps.length - 1) }; setTimeout(beginStep, 2000); }
    else if (!state.missionsDone.includes('m1')) setTimeout(() => startMission('m1'), 2500);
  });
  let acc = 0, msgT = 240;
  addHook('onFrame', (dt) => {
    acc += dt; if (acc > 0.25) { acc = 0; if (!G.paused) check(); }
    msgT -= dt; if (msgT <= 0) { msgT = 300 + Math.random() * 240; const m = pick(MESSAGES_RANDOM); receiveMessage(m.from, m.es, m.hy); }
  });
}
export function missionActive() { return !!cur; }
