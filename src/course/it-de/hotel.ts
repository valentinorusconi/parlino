import { bank, choice, gap, lesson, listen, match, pair, scene, speak, write } from '../author'
import type { Unit } from '../types'

const w = {
  hotel: pair('das Hotel', 'l’albergo'),
  room: pair('das Zimmer', 'la camera'),
  single: pair('ein Einzelzimmer', 'una camera singola'),
  double: pair('ein Doppelzimmer', 'una camera doppia'),
  night: pair('für eine Nacht', 'per una notte'),
  nights: pair('für zwei Nächte', 'per due notti'),
  booking: pair('Ich habe eine Reservierung.', 'Ho una prenotazione.'),
  name: pair('Auf welchen Namen?', 'A che nome?'),
  id: pair('der Ausweis', 'il documento'),
  key: pair('der Schlüssel', 'la chiave'),
  first: pair('der erste Stock', 'il primo piano'),
  second: pair('im zweiten Stock', 'al secondo piano'),
  lift: pair('der Aufzug', 'l’ascensore'),
  stairs: pair('die Treppe', 'le scale'),
  breakfast: pair('das Frühstück', 'la colazione'),
  included: pair('Ist das Frühstück inklusive?', 'La colazione è inclusa?'),
  hours: pair('von sieben bis zehn Uhr', 'dalle sette alle dieci'),
  bath: pair('das Bad', 'il bagno'),
  towel: pair('das Handtuch', 'l’asciugamano'),
  wifi: pair('das WLAN', 'il Wi-Fi'),
  password: pair('das Passwort', 'la password'),
  broken: pair('Das funktioniert nicht.', 'Non funziona.'),
  help: pair('Können Sie mir helfen?', 'Mi può aiutare?'),
}

export const hotel: Unit = {
  id: 'hotel',
  title: 'Dormi in albergo',
  tips: [
    { title: 'Prenotare una camera', text: '«Ich hätte gern ein Einzelzimmer» chiede una singola. Poi di’ quanto resti: «für eine Nacht» o «für zwei Nächte».' },
    { title: 'Il primo piano', text: 'Il piano terra è «das Erdgeschoss». Poi si conta come in italiano: «der erste Stock» è il primo piano, «im zweiten Stock» vuol dire «al secondo piano».' },
    { title: 'Quando qualcosa non va', text: 'Metti «nicht» dopo il verbo: «Das WLAN funktioniert nicht». Per chiedere aiuto con cortesia di’ «Können Sie mir helfen?».' },
  ],
  words: Object.values(w),
  lessons: [
    lesson('hotel-room', 'Scegli una camera', 'star', [
      choice(w.hotel, ['la camera', 'la stazione'], '«Das Hotel» è neutro. La h iniziale si pronuncia con un soffio.'),
      choice(w.single, ['una camera doppia', 'un letto singolo'], '«Einzel» vuol dire «singolo», «das Zimmer» è la camera: le parole si uniscono in una sola.'),
      choice(w.double, ['due camere', 'una camera singola'], '«Doppelzimmer» è una camera per due persone, non due camere.'),
      choice(w.night, ['per un giorno', 'per due notti'], '«Nacht» lo conosci da «Gute Nacht!». «Für» vuol dire «per».'),
      gap(w.nights, 'Nächte', ['Nacht', 'Nachts'], 'Il plurale di «Nacht» prende l’Umlaut e una e finale: «zwei Nächte».'),
      bank(pair('Ein Doppelzimmer für zwei Nächte.', 'Una camera doppia per due notti.'), ['Einzelzimmer', 'Nacht'], 'Prima il tipo di camera, poi la durata con «für».', 'Für zwei Nächte ein Doppelzimmer.'),
    ]),
    lesson('hotel-desk', 'Alla reception', 'star', [
      choice(w.booking, ['Vorrei prenotare.', 'Cerco l’albergo.'], '«Ich habe» vuol dire «ho». Hai già prenotato: «eine Reservierung».'),
      choice(w.name, ['Per quante notti?', 'Per quante persone?'], 'Alla reception ti chiedono «Auf welchen Namen?» per trovare la prenotazione.'),
      listen(pair('Auf den Namen Rossi.', 'A nome Rossi.'), ['welchen', 'Zimmer'], 'Rispondi con «Auf den Namen» e il cognome della prenotazione.'),
      choice(w.id, ['la chiave', 'la valigia'], '«Der Ausweis» è la carta d’identità o un altro documento. Spesso te lo chiedono al check-in.'),
      choice(w.key, ['la camera', 'le scale'], '«Der Schlüssel» è maschile, anche se «la chiave» è femminile. «Sch» si legge come in «scena»: «sc-lüssel».'),
      speak(pair('Guten Abend, ich habe eine Reservierung.', 'Buonasera, ho una prenotazione.'), 'In «Reservierung» la v si pronuncia come la nostra v: è una parola di origine latina.'),
    ]),
    lesson('hotel-floor', 'Trova la tua camera', 'headphones', [
      choice(w.first, ['il piano terra', 'il secondo piano'], '«Erste» vuol dire «primo». Il piano terra invece è «das Erdgeschoss».'),
      choice(w.second, ['al primo piano', 'al piano terra'], '«Im zweiten Stock» vuol dire «al secondo piano». «Zweiten» viene da «zwei».'),
      listen(pair('Ihr Zimmer ist im zweiten Stock.', 'La sua camera è al secondo piano.'), ['erste', 'Treppe'], '«Ihr» con la maiuscola vuol dire «suo», di cortesia. Poi senti il piano.'),
      choice(w.lift, ['le scale', 'la chiave'], '«Der Aufzug» è l’ascensore. Sentirai anche «der Fahrstuhl» o «der Lift».'),
      choice(w.stairs, ['l’ascensore', 'la porta'], 'In tedesco la scala è singolare: «die Treppe». In italiano diciamo spesso «le scale».'),
      listen(pair('Der Aufzug ist rechts.', 'L’ascensore è a destra.'), ['links', 'Treppe'], '«Rechts» lo conosci già: a destra.'),
    ]),
    lesson('hotel-breakfast', 'Colazione fino a mezzogiorno', 'book', [
      choice(w.breakfast, ['il pranzo', 'la cena'], '«Früh» vuol dire «presto»: «das Frühstück» è il pasto di prima mattina.'),
      scene('story', [
        pair('Pino ist in einem Hotel in Dresden.', 'Pino è in un albergo a Dresda.'),
        pair('Das Frühstück gibt es von sieben bis zehn Uhr.', 'La colazione c’è dalle sette alle dieci.'),
        pair('Pino schläft lange. Er kommt um zehn nach zehn.', 'Pino dorme a lungo. Arriva alle dieci e dieci.'),
      ], 'Perché Pino non fa colazione in albergo?', 'Arriva troppo tardi.', ['La colazione non è inclusa.', 'Non ha fame.'], '«Zehn nach zehn» vuol dire dieci minuti dopo le dieci. La colazione finisce alle dieci.'),
      gap(w.included, 'das', ['die', 'der'], '«Frühstück» è neutro: «das Frühstück», anche se «la colazione» è femminile.'),
      scene('story', [
        pair('Die Frau an der Rezeption lacht.', 'La donna alla reception ride.'),
        pair('Kein Problem! Im Café nebenan gibt es Frühstück bis zwölf.', 'Nessun problema! Nel caffè qui accanto c’è la colazione fino a mezzogiorno.'),
        pair('Pino bestellt Kaffee und zwei Brötchen.', 'Pino ordina un caffè e due panini.'),
      ], 'Dove fa colazione Pino alla fine?', 'Nel caffè accanto.', ['In camera.', 'Alla stazione.'], '«Nebenan» vuol dire «qui accanto». Il caffè serve la colazione fino alle dodici.'),
      bank(w.hours, ['um', 'halb'], '«Von» indica l’inizio, «bis» la fine: «von sieben bis zehn Uhr».'),
      speak(w.included, '«Inklusive» ha l’accento su «si»: «inklu-SÌ-ve», con la s dolce. La v qui si legge come la nostra v.'),
    ]),
    lesson('hotel-help', 'Chiedi aiuto', 'talk', [
      choice(w.bath, ['il letto', 'la chiave'], '«Das Bad» è il bagno. «Baden» vuol dire «fare il bagno».'),
      choice(w.towel, ['l’ascensore', 'la valigia'], '«Hand» è la mano, «Tuch» il panno: proprio come «asciuga-mano».'),
      choice(w.broken, ['Funziona bene.', 'Non c’è.'], '«Funktionieren» vuol dire «funzionare». «Nicht» viene dopo il verbo: «funktioniert nicht».'),
      scene('dialogue', [
        pair('Guten Abend, hier ist Zimmer zwölf.', 'Buonasera, chiamo dalla camera dodici.'),
        pair('Guten Abend! Was kann ich für Sie tun?', 'Buonasera! Cosa posso fare per lei?'),
      ], 'Di’ che la doccia, «die Dusche», non funziona.', 'Die Dusche funktioniert nicht.', ['Das Handtuch ist im Bad.', 'Ich habe eine Reservierung.'], 'Al posto di «das» metti quello che non va: «Die Dusche funktioniert nicht». «Das Handtuch ist im Bad» vuol dire solo che l’asciugamano è in bagno.'),
      choice(w.help, ['Posso aiutarla?', 'Può ripetere?'], '«Können Sie …?» è la domanda cortese con «Sie». «Mir» vuol dire «a me».'),
      scene('dialogue', [
        pair('Wie ist das WLAN-Passwort?', 'Qual è la password del Wi-Fi?'),
        pair('Das Passwort ist Bergblick.', 'La password è Bergblick.'),
      ], 'Non hai capito bene: chiedi di ripetere.', 'Wie bitte?', ['Gute Nacht!', 'Das funktioniert nicht.'], '«Wie bitte?» è il modo cortese per far ripetere qualcosa.'),
      speak(w.broken, '«Funktioniert» si legge «funk-tsio-NIERT». «Nicht» finisce con un suono soffiato.'),
    ]),
    lesson('hotel-review', 'Il tuo soggiorno', 'trophy', [
      match([w.key, w.room, w.wifi, w.password], '«Der Schlüssel» apre la porta, «das Passwort» ti serve per il WLAN. «WLAN» si legge «ve-lan».'),
      listen(pair('Für zwei Nächte, ein Einzelzimmer.', 'Per due notti, una camera singola.'), ['eine', 'Doppelzimmer'], '«Zwei» conta le notti, «Einzelzimmer» dice che camera vuoi.'),
      write(w.booking, '«Ich habe eine Reservierung» è la frase più semplice. Va bene anche «Ich habe reserviert».', 'Ich habe reserviert.', 'Ich habe ein Zimmer reserviert.', 'Ich habe eine Buchung.'),
      gap(pair('Die Treppe ist links.', 'Le scale sono a sinistra.'), 'ist', ['sind', 'bist'], '«Die Treppe» è singolare, quindi il verbo è «ist».'),
      bank(pair('Das WLAN funktioniert nicht.', 'Il Wi-Fi non funziona.'), ['die', 'Schlüssel'], '«Nicht» va dopo il verbo «funktioniert».'),
      speak(w.help, '«Können» ha la ö: una e con le labbra arrotondate. Alla fine della domanda la voce sale.'),
    ]),
  ],
}
