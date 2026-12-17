import { bank, choice, gap, lesson, listen, match, pair, scene, speak, write } from '../author'
import type { Unit } from '../types'

const w = {
  hotel: pair("l'albergo", 'das Hotel'),
  room: pair('la camera', 'das Zimmer'),
  single: pair('una camera singola', 'ein Einzelzimmer'),
  double: pair('una camera doppia', 'ein Doppelzimmer'),
  night: pair('per una notte', 'für eine Nacht'),
  nights: pair('per due notti', 'für zwei Nächte'),
  booking: pair('Ho una prenotazione.', 'Ich habe eine Reservierung.'),
  name: pair('A che nome?', 'Auf welchen Namen?'),
  id: pair('il documento', 'der Ausweis'),
  key: pair('la chiave', 'der Schlüssel'),
  floor: pair('il primo piano', 'der erste Stock'),
  second: pair('al secondo piano', 'im zweiten Stock'),
  lift: pair("l'ascensore", 'der Aufzug'),
  stairs: pair('le scale', 'die Treppe'),
  breakfast: pair('la colazione', 'das Frühstück'),
  included: pair('La colazione è inclusa?', 'Ist das Frühstück inbegriffen?'),
  hours: pair('dalle sette alle dieci', 'von sieben bis zehn Uhr'),
  bathroom: pair('il bagno', 'das Bad'),
  towel: pair("l'asciugamano", 'das Handtuch'),
  wifi: pair('il Wi-Fi', 'das WLAN'),
  password: pair('la password', 'das Passwort'),
  broken: pair('Non funziona.', 'Es funktioniert nicht.'),
  help: pair('Può aiutarmi?', 'Können Sie mir helfen?'),
}

export const hotel: Unit = {
  id: 'hotel',
  title: 'Übernachte im Hotel',
  tips: [
    { title: 'Ein Zimmer buchen', text: '„Vorrei una camera singola“ ist der Wunsch nach einem Einzelzimmer. Sag danach, wie lange du bleibst: „per una notte“ oder „per due notti“.' },
    { title: 'Von wann bis wann?', text: '„Dalle sette alle dieci“ heißt „von sieben bis zehn Uhr“. Bei einem einzelnen Zeitpunkt reicht „alle sette“.' },
    { title: 'Wenn etwas nicht klappt', text: 'Setz „non“ vor das Verb: „Il Wi-Fi non funziona.“ Mit „Può aiutarmi?“ bittest du höflich um Hilfe.' },
  ],
  words: Object.values(w),
  lessons: [
    lesson('hotel-room', 'Wähle ein Zimmer', 'star', [
      choice(w.hotel, ['das Zimmer', 'der Bahnhof'], '„Albergo“ ist ein italienisches Wort für Hotel. Du wirst auch „hotel“ hören.'),
      choice(w.single, ['ein Doppelzimmer', 'ein Einzelbett'], '„Camera“ ist ein Zimmer, keine Kamera. Das Wort „singola“ dahinter sagt, dass es für eine Person ist.'),
      choice(w.double, ['zwei Zimmer', 'ein Einzelzimmer'], '„Doppia“ bezeichnet ein Zimmer für zwei Personen. Es sind also keine zwei Zimmer.'),
      choice(w.night, ['für einen Tag', 'für zwei Nächte'], '„Notte“ kennst du schon aus „Buonanotte!“. Mit „per“ gibst du die Aufenthaltsdauer an.'),
      gap(w.nights, 'notti', ['notte', 'notta'], 'Bei „notte“ wird in der Mehrzahl aus dem e ein i: „due notti“.'),
      bank(pair('Una camera doppia per due notti.', 'Ein Doppelzimmer für zwei Nächte.'), ['singola', 'notte'], '„Doppia“ gehört zu „camera“. Erst danach folgt die Dauer mit „per“.', 'Per due notti una camera doppia.'),
    ]),
    lesson('hotel-desk', 'An der Rezeption', 'star', [
      choice(w.booking, ['Ich möchte reservieren.', 'Ich suche das Hotel.'], '„Ho“ heißt „ich habe“. Du hast also schon reserviert. Das h sprichst du nicht mit.'),
      choice(w.name, ['Für wie viele Nächte?', 'Für wie viele Personen?'], 'Am Empfang möchte man mit „A che nome?“ wissen, auf welchen Namen die Buchung läuft.'),
      listen(pair('A nome Rossi.', 'Auf den Namen Rossi.'), ['che', 'camera'], 'Antworte mit „A nome“ und dem Namen aus der Reservierung.'),
      choice(w.id, ['der Schlüssel', 'der Koffer'], 'Beim Einchecken meint „un documento“ meist einen Ausweis.'),
      choice(w.key, ['das Zimmer', 'die Treppe'], '„Chiave“ beginnt wie „chiamo“ mit einem k-Laut. Der Schlüssel ist auf Italienisch weiblich.'),
      speak(pair('Buonasera, ho una prenotazione.', 'Guten Abend, ich habe eine Reservierung.'), 'Lass das h in „ho“ stumm. Zwischen dem Gruß und „ho“ kannst du kurz Luft holen.'),
    ]),
    lesson('hotel-floor', 'Finde dein Zimmer', 'headphones', [
      choice(w.floor, ['das Erdgeschoss', 'der zweite Stock'], '„Primo“ heißt „erster“. Das Erdgeschoss darunter heißt „piano terra“.'),
      choice(w.second, ['im ersten Stock', 'im Erdgeschoss'], '„Secondo“ kennst du in der weiblichen Form „seconda“ von der zweiten Klasse im Zug.'),
      listen(pair('La camera è al secondo piano.', 'Das Zimmer ist im zweiten Stock.'), ['primo', 'alla'], 'Hör auf „al secondo piano“. „Al“ ist die Verbindung aus „a“ und „il“.'),
      choice(w.lift, ['die Treppe', 'der Schlüssel'], 'Der Aufzug heißt „ascensore“. Vor dem a wird „il“ zu „l’“.'),
      choice(w.stairs, ['der Aufzug', 'die Zimmertür'], 'Für eine Treppe hörst du oft die Mehrzahl „le scale“.'),
      listen(pair("L'ascensore è a destra.", 'Der Aufzug ist rechts.'), ['sinistra', 'scale'], '„A destra“ gibt dir wieder die Richtung an, diesmal zum Aufzug.'),
    ]),
    lesson('hotel-breakfast', 'Noch Zeit fürs Frühstück?', 'book', [
      choice(w.breakfast, ['das Mittagessen', 'das Abendessen'], '„Fare colazione“ heißt „frühstücken“. Das Frühstück selbst ist „la colazione“.'),
      scene('story', [
        w.included,
        pair('Sì, la colazione è dalle sette alle dieci.', 'Ja, Frühstück gibt es von sieben bis zehn Uhr.'),
        pair('Anna guarda il telefono. Sono le nove e mezza!', 'Anna schaut aufs Handy. Es ist halb zehn!'),
      ], 'Wie lange gibt es noch Frühstück?', 'Eine halbe Stunde.', ['Eine Stunde.', 'Zwei Stunden.'], '„Le nove e mezza“ ist 9:30 Uhr. Bis zehn bleiben Anna dreißig Minuten.'),
      gap(w.included, 'inclusa', ['incluso', 'inclusi'], '„Colazione“ ist weiblich. Das erkennst du am Artikel „la“. Dazu passt „inclusa“.'),
      scene('story', [
        pair("Anna chiama l'ascensore.", 'Anna ruft den Aufzug.'),
        pair('Non funziona. Anna prende le scale.', 'Er funktioniert nicht. Anna nimmt die Treppe.'),
        pair("In sala c'è ancora un cornetto.", 'Im Frühstücksraum ist noch ein Hörnchen.'),
        pair('Che fortuna!', 'Was für ein Glück!'),
      ], 'Warum nimmt Anna die Treppe?', 'Der Aufzug ist kaputt.', ['Sie sucht ihren Schlüssel.', 'Der Aufzug ist voll.'], '„Non funziona“ bezieht sich auf den Aufzug. „Non“ verneint das Verb direkt dahinter.'),
      bank(w.hours, ['dal', 'alla'], 'Mit „dalle“ beginnt die Zeitspanne, mit „alle“ endet sie.'),
      speak(w.included, 'Betone in „inclusa“ das u. Am Satzende hört man, dass du fragst.'),
    ]),
    lesson('hotel-help', 'Bitte um Hilfe', 'talk', [
      choice(w.bathroom, ['das Bett', 'der Schlüssel'], 'In „bagno“ klingt „gn“ wie ein weiches „nj“. „In bagno“ bedeutet „im Bad“.'),
      choice(w.towel, ['der Aufzug', 'der Koffer'], '„Asciugamano“ enthält „mano“, die Hand. Mit dem Handtuch trocknest du sie ab.'),
      scene('dialogue', [
        pair('Scusi, manca un asciugamano in bagno.', 'Entschuldigen Sie, im Bad fehlt ein Handtuch.'),
        pair('In quale camera?', 'In welchem Zimmer?'),
      ], 'Nenne deine Zimmernummer: acht.', 'Camera otto.', ['Camera sette.', 'Al secondo piano.'], 'Für eine Zimmernummer reicht „camera“ mit der Zahl. „Otto“ heißt acht.'),
      choice(w.help, ['Kann ich Ihnen helfen?', 'Können Sie das wiederholen?'], '„Può“ ist die höfliche Sie-Form. Das „mi“ an „aiutarmi“ zeigt, wer Hilfe braucht.'),
      scene('dialogue', [
        pair('Il Wi-Fi non funziona. Può aiutarmi?', 'Das WLAN funktioniert nicht. Können Sie mir helfen?'),
        pair('Ha la password?', 'Haben Sie das Passwort?'),
      ], 'Du hast kein Passwort. Bitte darum.', 'No, mi dà la password, per favore?', ['Sì, ho la password.', 'No, mi dà la chiave, per favore?'], '„Mi dà …?“ heißt „Geben Sie mir …?“. „La chiave“ wäre der Zimmerschlüssel.'),
      speak(w.broken, '„Non“ steht vor „funziona“. Damit kannst du ein Problem auch in zwei Wörtern melden.'),
    ]),
    lesson('hotel-review', 'Dein Aufenthalt', 'trophy', [
      match([w.key, w.room, w.wifi, w.password], '„La chiave“ öffnet die Tür, „la password“ brauchst du für das WLAN.'),
      listen(pair('Per due notti, in camera singola.', 'Für zwei Nächte, im Einzelzimmer.'), ['una', 'doppia'], '„Due“ zählt die Nächte. „Singola“ beschreibt die Art des Zimmers.'),
      write(w.booking, '„Ho una prenotazione“ ist die wörtliche Übersetzung. Kürzer geht es mit „Ho prenotato“.', 'Io ho una prenotazione.', 'Ho prenotato.', 'Io ho prenotato.', 'Ho fatto una prenotazione.'),
      gap(pair('Le scale sono a sinistra.', 'Die Treppe ist links.'), 'sono', ['è', 'sei'], '„Le scale“ steht auf Italienisch in der Mehrzahl. Dazu gehört „sono“ für „sind“.'),
      bank(pair('Il Wi-Fi non funziona.', 'Das WLAN funktioniert nicht.'), ['la', 'chiave'], 'Die Verneinung „non“ steht unmittelbar vor dem Verb.', 'Non funziona il Wi-Fi.'),
      speak(w.help, 'Sprich „può“ als eine Silbe mit betontem o. Mit dieser Frage bittest du eine Person höflich um Hilfe.'),
    ]),
  ],
}
