import { bank, choice, gap, image, lesson, listen, match, pair, scene, speak, write } from '../author'
import type { Unit } from '../types'

const w = {
  train: pair('train', 'der Zug'),
  ticket: pair('ticket', 'die Fahrkarte'),
  station: pair('station', 'der Bahnhof'),
  track: pair('track', 'das Gleis'),
  boston: pair('A ticket to Boston, please.', 'Eine Fahrkarte nach Boston, bitte.'),
  oneWay: pair('one-way', 'einfache Fahrt'),
  // Without a hyphen: typed and recognized speech usually come as two words.
  roundTrip: pair('round trip', 'hin und zurück'),
  today: pair('today', 'heute'),
  tomorrow: pair('tomorrow', 'morgen'),
  subway: pair('subway', 'die U-Bahn'),
  leave: pair('When does the train leave?', 'Wann fährt der Zug ab?'),
  arrive: pair('When does the train arrive?', 'Wann kommt der Zug an?'),
  seven: pair('at seven', 'um sieben'),
  eightThirty: pair('at eight thirty', 'um halb neun'),
  late: pair('late', 'verspätet'),
  onTime: pair('on time', 'pünktlich'),
  tenMinutes: pair('ten minutes', 'zehn Minuten'),
  nextStop: pair('next stop', 'nächste Haltestelle'),
  seat: pair('seat', 'der Sitzplatz'),
  window: pair('window seat', 'der Fensterplatz'),
  taken: pair('Is this seat taken?', 'Ist dieser Platz besetzt?'),
  suitcase: pair('suitcase', 'der Koffer'),
  trip: pair('Have a good trip!', 'Gute Reise!'),
}

export const train: Unit = {
  id: 'train',
  title: 'Fahr mit Zug und U-Bahn',
  tips: [
    { title: 'Amerikanisch unterwegs', text: 'In den USA heißt die U-Bahn „subway“ und das Gleis „track“. Hin und zurück ist „round trip“. In Großbritannien hörst du dafür „underground“, „platform“ und „return“.' },
    { title: 'Halb neun ist eight thirty', text: 'Englisch zählt die Minuten nach der vollen Stunde: „eight thirty“ ist 8:30 Uhr, also halb neun. Vorsicht: Auch das britische „half eight“ meint 8:30 Uhr, nicht halb acht!' },
    { title: 'Fragen mit does', text: 'Bei „he“, „she“ und „it“ heißt das Hilfswort in Fragen „does“: „When does the train leave?“ Das Verb danach bleibt ohne -s.' },
  ],
  words: Object.values(w),
  lessons: [
    lesson('train-station', 'Am Bahnhof', 'star', [
      image('train', w.train, ['book', 'bread'], '„Train“ ist der Zug. „By train“ heißt „mit dem Zug“.'),
      choice(w.ticket, ['der Bahnhof', 'das Gleis'], 'Das Wort „Ticket“ kennst du auch aus dem Deutschen. Am Bahnhof ist es die Fahrkarte.'),
      choice(w.station, ['die Fahrkarte', 'die Buchhandlung'], '„Station“ sieht deutsch aus, klingt aber anders: „STEJ-schn“.'),
      choice(w.track, ['der Sitzplatz', 'der Zug'], 'In den USA fährt dein Zug von einem „track“ ab, zum Beispiel „track 5“. Briten sagen „platform“.'),
      match([w.train, w.ticket, w.station, w.track], 'Am Bahnhof brauchst du ein „ticket“ und suchst deinen Zug am richtigen „track“.'),
      { ...speak(w.boston, 'Das „to“ zeigt das Ziel: „to Boston“ heißt „nach Boston“.'), alternatives: ['One ticket to Boston, please.'] },
    ]),
    lesson('train-ticket', 'Einfach oder hin und zurück?', 'star', [
      choice(w.oneWay, ['hin und zurück', 'nur Rückfahrt'], '„One-way“ heißt wörtlich „ein Weg“: eine einfache Fahrt ohne Rückfahrt.'),
      choice(w.roundTrip, ['einfache Fahrt', 'zwei Fahrten'], 'Bei einem „round trip“ fährst du hin und wieder zurück. Briten sagen dazu „return“.'),
      choice(w.today, ['morgen', 'gestern'], '„Today“ heißt „heute“. Betont wird die zweite Silbe: „tu-DEJ“.'),
      listen(pair('Today or tomorrow?', 'Heute oder morgen?'), ['and', 'at'], 'Das kleine „or“ heißt „oder“. „Tomorrow“ kennst du schon aus „See you tomorrow!“.'),
      choice(w.subway, ['der Zug', 'der Bus'], 'In New York fährst du mit der „subway“, der U-Bahn. In London heißt sie „underground“ oder „tube“. Dort ist ein „subway“ eine Unterführung.'),
      bank(pair('Round trip to Boston, please.', 'Hin und zurück nach Boston, bitte.'), ['from', 'at'], 'Erst sagst du, welche Fahrt du möchtest: „round trip“. Das Ziel nennst du wie immer mit „to“.'),
    ]),
    lesson('train-clock', 'Hör auf die Uhrzeit', 'headphones', [
      choice(w.leave, ['Wo fährt der Zug ab?', 'Wann kommt der Zug an?'], '„When“ fragt nach der Zeit. „Leave“ heißt hier „abfahren“.'),
      choice(w.seven, ['um sechs', 'um acht'], '„At“ vor der Uhrzeit heißt „um“: „at seven“.'),
      listen(pair('The train leaves at seven.', 'Der Zug fährt um sieben ab.'), ['leave', 'arrives'], '„The train“ ist ein „it“. Darum hörst du „leaves“ mit -s.'),
      choice(w.arrive, ['Wann fährt der Zug ab?', 'Wo kommt der Zug an?'], '„Arrive“ heißt „ankommen“. Du fragst also nach der Ankunftszeit.'),
      choice(w.eightThirty, ['um halb acht', 'um acht'], 'Vorsicht: „eight thirty“ ist 8:30 Uhr, auf Deutsch also „halb neun“. Englisch zählt die Minuten nach der vollen Stunde.'),
      listen(pair('It arrives at eight thirty.', 'Er kommt um halb neun an.'), ['leaves', 'seven'], 'Hör hinter „eight“ noch auf „thirty“: dreißig Minuten nach acht.'),
    ]),
    lesson('train-subway', 'Unterwegs in New York', 'book', [
      choice(w.nextStop, ['letzte Haltestelle', 'nächster Zug'], '„Next stop“ hörst du in jeder U-Bahn. „Stop“ ist die Haltestelle.'),
      scene('story', [
        pair('Lena is on the subway in New York.', 'Lena sitzt in der U-Bahn in New York.'),
        pair('She wants to go to Central Park.', 'Sie möchte zum Central Park.'),
        pair('Next stop: Columbus Circle.', 'Nächste Haltestelle: Columbus Circle.'),
        pair('Lena gets off. The park is close!', 'Lena steigt aus. Der Park ist ganz nah!'),
      ], 'An welcher Haltestelle steigt Lena aus?', 'Columbus Circle.', ['Central Park.', 'Times Square.'], 'Lena möchte zum Central Park, steigt aber an der Haltestelle „Columbus Circle“ aus. Von dort ist der Park ganz nah.'),
      choice(w.onTime, ['verspätet', 'morgen'], '„On time“ heißt „pünktlich“. Kommt der Zug zu spät, ist er „late“.'),
      scene('story', [
        pair('Emma’s train leaves at eight thirty.', 'Emmas Zug fährt um halb neun ab.'),
        pair('It’s eight twenty-five, and Emma is still at the coffee shop!', 'Es ist acht Uhr fünfundzwanzig, und Emma ist noch im Coffee Shop!'),
        pair('She runs to track 3 with her suitcase.', 'Sie rennt mit ihrem Koffer zu Gleis 3.'),
        pair('The train is on time, and Emma is too!', 'Der Zug ist pünktlich, und Emma auch!'),
      ], 'Wie viel Zeit hat Emma noch bis zur Abfahrt?', 'Fünf Minuten.', ['Zwanzig Minuten.', 'Eine halbe Stunde.'], '„Eight thirty“ ist die Abfahrt, „eight twenty-five“ die aktuelle Uhrzeit. Dazwischen liegen fünf Minuten.'),
      gap(pair('Emma’s train leaves at eight thirty.', 'Emmas Zug fährt um halb neun ab.'), 'leaves', ['leave', 'leaving'], '„Emma’s train“ ist ein „it“. Darum hängt an „leave“ ein -s.'),
      match([w.seven, w.eightThirty, w.tenMinutes, w.onTime], '„At“ vor einer Zahl nennt eine Uhrzeit. „Minutes“ hinter einer Zahl gibt eine Dauer an.'),
    ]),
    lesson('train-seat', 'Finde einen Sitzplatz', 'talk', [
      choice(w.seat, ['der Koffer', 'das Gleis'], '„Seat“ ist ein Sitzplatz. Das ea klingt wie ein langes i: „siit“.'),
      choice(w.window, ['der Gangplatz', 'die Tür'], '„Window seat“ ist der Fensterplatz. Den Platz am Gang nennt man „aisle seat“.'),
      listen(pair('A window seat, please.', 'Einen Fensterplatz, bitte.'), ['seven', 'track'], 'Du hörst zuerst „window“, dann „seat“. Zusammen ergeben sie den Fensterplatz.'),
      scene('dialogue', [
        pair('Look, Pino! There’s an empty seat by the window.', 'Schau, Pino! Da ist ein freier Platz am Fenster.'),
        pair('But there’s a jacket on it.', 'Aber da liegt eine Jacke drauf.'),
      ], 'Frag den Mann daneben, ob der Platz besetzt ist.', w.taken.phrase, ['Is the train late?', 'Is this your train?'], '„Taken“ heißt hier „besetzt“. Die Jacke könnte jemandem gehören, darum fragst du höflich.'),
      scene('dialogue', [
        w.taken,
        pair('Oh, sorry! That’s my jacket. I’m getting off here. Have a good trip!', 'Oh, Entschuldigung! Das ist meine Jacke. Ich steige hier aus. Gute Reise!'),
      ], 'Bedank dich und wünsch dem Mann einen schönen Tag.', 'Thanks! Have a nice day!', ['You’re welcome! Good night!', 'Thanks! See you tomorrow!'], '„Have a good trip!“ heißt „Gute Reise!“. Der Mann steigt aus, du fährst weiter. Darum wünschst du ihm einen schönen Tag.'),
      { ...speak(w.trip, 'Das amerikanische r rollst du nicht. Die Zungenspitze berührt dabei nichts.'), alternatives: ['Have a nice trip!', 'Have a safe trip!'] },
    ]),
    lesson('train-review', 'Deine Zugfahrt', 'trophy', [
      match([w.suitcase, w.window, w.seat, w.ticket], '„Suitcase“ ist dein Koffer, „seat“ der Platz, auf dem du sitzt.'),
      listen(pair('Tomorrow at seven.', 'Morgen um sieben.'), ['today', 'ten'], 'Erst hörst du den Tag „tomorrow“, dann die Uhrzeit „at seven“.'),
      bank(pair('The train arrives at eight thirty.', 'Der Zug kommt um halb neun an.'), ['leaves', 'seven'], 'Für die Ankunft brauchst du „arrives“ mit -s. Die Uhrzeit kann auch vorne stehen.', 'At eight thirty the train arrives.'),
      gap(pair('The train is ten minutes late.', 'Der Zug hat zehn Minuten Verspätung.'), 'minutes', ['minute', 'time'], 'Nach „ten“ steht die Mehrzahl: „minutes“ mit -s.'),
      write(w.boston, '„To Boston“ ist dein Ziel. Ebenso natürlich: „I’d like a ticket to Boston, please.“',
        'One ticket to Boston, please.', 'I’d like a ticket to Boston, please.', 'I’d like one ticket to Boston, please.',
        'Can I get a ticket to Boston, please?', 'Can I have a ticket to Boston, please?',
        'Could I get a ticket to Boston, please?', 'Could I have a ticket to Boston, please?'),
      { ...speak(pair('Round trip, please.', 'Hin und zurück, bitte.'), '„Round“ klingt wie „raund“. So buchst du die Rückfahrt gleich mit.'), alternatives: ['A round trip, please.'] },
    ]),
  ],
}
