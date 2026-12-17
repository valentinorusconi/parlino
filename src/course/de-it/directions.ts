import { bank, choice, gap, image, lesson, listen, match, pair, scene, speak, write } from '../author'
import type { Unit } from '../types'

const w = {
  square: pair('la piazza', 'der Platz'),
  station: pair('la stazione', 'der Bahnhof'),
  pharmacy: pair('la farmacia', 'die Apotheke'),
  book: pair('il libro', 'das Buch'),
  bookshop: pair('la libreria', 'die Buchhandlung'),
  excuse: pair('Scusi!', 'Entschuldigen Sie!'),
  where: pair("Dov'è la stazione?", 'Wo ist der Bahnhof?'),
  looking: pair('Cerco la farmacia.', 'Ich suche die Apotheke.'),
  far: pair('È lontano?', 'Ist es weit?'),
  near: pair('È vicino.', 'Es ist in der Nähe.'),
  right: pair('a destra', 'rechts'),
  left: pair('a sinistra', 'links'),
  straight: pair('sempre dritto', 'immer geradeaus'),
  turn: pair('Gira a destra.', 'Bieg rechts ab.'),
  light: pair('il semaforo', 'die Ampel'),
  library: pair('la biblioteca', 'die Bibliothek'),
  inFront: pair('davanti alla farmacia', 'vor der Apotheke'),
  beside: pair('accanto alla libreria', 'neben der Buchhandlung'),
  bridge: pair('il ponte', 'die Brücke'),
  walk: pair('a piedi', 'zu Fuß'),
  time: pair('cinque minuti', 'fünf Minuten'),
  thanks: pair('Grazie mille!', 'Vielen Dank!'),
}

export const directions: Unit = {
  id: 'directions',
  title: 'Frag nach dem Weg',
  tips: [
    { title: 'Fremde ansprechen', text: 'Mit „Scusi!“ sprichst du eine Person an, die du siezt. „Scusa!“ passt zu Freunden. Frag dann zum Beispiel „Dov’è la stazione?“.' },
    { title: 'Wo ist …?', text: 'Aus „dove“ und „è“ wird „dov’è“. Der Apostroph ersetzt das letzte e von „dove“, der Akzent auf „è“ bleibt.' },
    { title: 'Zwei Wörter in einem', text: 'Aus „a“ und „la“ wird „alla“: „accanto alla farmacia“ heißt „neben der Apotheke“. Aus „a“ und „il“ wird „al“, etwa in „al semaforo“.' },
  ],
  words: Object.values(w),
  lessons: [
    lesson('directions-places', 'Orte in der Stadt', 'star', [
      choice(w.square, ['der Bahnhof', 'die Brücke'], '„Piazza“ ist ein Platz in der Stadt. Die beiden z klingen wie ein kräftiges „ts“.'),
      choice(w.station, ['die Apotheke', 'der Platz'], '„La stazione“ ist hier der Bahnhof. Die Endung „-zione“ klingt ähnlich wie „-tion“ in „Station“.'),
      choice(w.pharmacy, ['der Bahnhof', 'die Buchhandlung'], 'In einer „farmacia“ bekommst du Medikamente. Du erkennst sie in Italien oft am grünen Kreuz.'),
      image('book', w.book, ['il ponte', 'il pane'], '„Libro“ heißt „Buch“. Die Mehrzahl lautet „libri“.'),
      choice(w.bookshop, ['die Apotheke', 'der Bahnhof'], 'In einer „libreria“ kannst du „libri“ kaufen: Es ist eine Buchhandlung.'),
      match([w.square, w.station, w.pharmacy, w.bookshop], '„Farmacia“ und „libreria“ enden beide auf ein betontes i und ein kurzes a.'),
    ]),
    lesson('directions-ask', 'Wo ist der Bahnhof?', 'star', [
      choice(w.excuse, ['Entschuldige!', 'Gern geschehen!'], 'Das i in „Scusi!“ macht aus „Entschuldige!“ die höfliche Anrede „Entschuldigen Sie!“.'),
      choice(w.where, ['Wie weit ist es zum Bahnhof?', 'Wo ist der Platz?'], '„Dov’è“ ist die kurze Form von „dove è“ und bedeutet „wo ist“.'),
      choice(w.looking, ['Ich finde die Apotheke.', 'Ich suche den Bahnhof.'], '„Cerco“ heißt „ich suche“. Sag direkt dahinter, was du suchst.'),
      bank(pair('Scusi, cerco la stazione.', 'Entschuldigen Sie, ich suche den Bahnhof.'), ['farmacia', 'il'], '„Scusi“ gewinnt die Aufmerksamkeit, „cerco“ leitet deine Suche ein.', 'Cerco la stazione, scusi.'),
      choice(w.far, ['Ist es teuer?', 'Ist es in der Nähe?'], '„Lontano“ bedeutet „weit weg“. Die kurze Frage bezieht sich hier auf die Entfernung.'),
      speak(w.near, '„Vicino“ ist das Gegenteil von „lontano“. Das c vor i klingt wie „tsch“.'),
    ]),
    lesson('directions-turns', 'Links oder rechts?', 'headphones', [
      choice(w.right, ['links', 'geradeaus'], '„Destra“ ist die rechte Seite. Mit „a destra“ gibst du die Richtung an.'),
      choice(w.left, ['rechts', 'zurück'], '„A sinistra“ führt nach links. Achte auf den Anfang „si“.'),
      listen(w.turn, ['sinistra', 'di'], '„Gira“ heißt „bieg ab“. Diese Form verwendest du bei jemandem, den du duzt.'),
      choice(w.straight, ['gleich rechts', 'immer links'], '„Dritto“ heißt „geradeaus“. „Sempre“ betont, dass du auf dem Weg bleibst.'),
      choice(w.light, ['der Bahnhof', 'der Platz'], '„Il semaforo“ ist die Ampel. „Al semaforo“ bedeutet „an der Ampel“.'),
      listen(pair('Al semaforo gira a sinistra.', 'Bieg an der Ampel links ab.'), ['destra', 'sempre'], 'Zuerst hörst du den Orientierungspunkt, dann die Anweisung und zuletzt die Richtung.'),
    ]),
    lesson('directions-book', 'Ein Buch für Lea', 'book', [
      choice(w.library, ['die Buchhandlung', 'die Apotheke'], 'In der „biblioteca“ leihst du Bücher aus, in der „libreria“ kaufst du sie.'),
      scene('story', [
        pair('Pino vuole comprare un libro per Lea.', 'Pino möchte ein Buch für Lea kaufen.'),
        pair('Entra in biblioteca.', 'Er geht in die Bibliothek.'),
        pair('Scusi, quanto costa questo libro?', 'Entschuldigen Sie, wie viel kostet dieses Buch?'),
        pair('Qui non vendiamo libri!', 'Hier verkaufen wir keine Bücher!'),
      ], 'Warum kann Pino das Buch dort nicht kaufen?', 'Er ist in einer Bibliothek.', ['Er hat zu wenig Geld.', 'Das Geschäft ist geschlossen.'], '„Non vendiamo libri“ heißt „Wir verkaufen keine Bücher“. Pino braucht eine „libreria“.'),
      choice(w.inFront, ['in der Apotheke', 'neben der Apotheke'], '„Davanti a“ heißt „vor“. Aus „a“ und „la farmacia“ wird „alla farmacia“.'),
      scene('story', [
        pair("Dov'è la libreria?", 'Wo ist die Buchhandlung?'),
        pair('È davanti alla farmacia.', 'Sie ist vor der Apotheke.'),
        pair("Accanto alla libreria c'è un bar.", 'Neben der Buchhandlung ist ein Café.'),
        pair('Finalmente! Un libro per Lea e un caffè per me.', 'Endlich! Ein Buch für Lea und einen Kaffee für mich.'),
      ], 'Was ist direkt neben der Buchhandlung?', 'Ein Café.', ['Ein Bahnhof.', 'Eine Bibliothek.'], '„Accanto alla libreria“ heißt „neben der Buchhandlung“. In Italien ist „un bar“ ein Café.'),
      gap(w.beside, 'alla', ['al', 'ai'], '„Libreria“ hat den Artikel „la“. Nach „accanto“ wird „a la“ zu „alla“.'),
    ]),
    lesson('directions-walk', 'Zu Fuß durch die Stadt', 'talk', [
      choice(w.bridge, ['der Platz', 'die Ampel'], '„Il ponte“ ist die Brücke. Mit „dopo il ponte“ meinst du „nach der Brücke“.'),
      choice(w.walk, ['mit dem Zug', 'mit dem Auto'], '„Piedi“ sind Füße. In der Wendung „a piedi“ brauchst du keinen Artikel.'),
      scene('dialogue', [
        pair('Scusi, cerco la farmacia.', 'Entschuldigen Sie, ich suche die Apotheke.'),
        pair('Dopo il ponte giri a destra.', 'Biegen Sie nach der Brücke rechts ab.'),
      ], 'Frag, ob es weit ist.', w.far.phrase, ['È a destra?', 'Quanto costa?'], '„Giri“ ist die höfliche Form von „gira“. Die Richtung kennst du jetzt. „È lontano?“ fragt nach der Entfernung.'),
      scene('dialogue', [
        w.far,
        pair('No, sono cinque minuti a piedi.', 'Nein, es sind fünf Minuten zu Fuß.'),
      ], 'Bedanke dich mit „Vielen Dank!“.', w.thanks.phrase, ['Prego!', 'Scusi!'], '„Mille“ bedeutet „tausend“. „Grazie mille!“ ist ein besonders herzlicher Dank.'),
      listen(pair('Grazie mille e arrivederci!', 'Vielen Dank und auf Wiedersehen!'), ['scusi', 'prego'], '„Mille“ verstärkt den Dank. Danach hörst du noch einen höflichen Abschiedsgruß.'),
      speak(pair('Cinque minuti a piedi.', 'Fünf Minuten zu Fuß.'), '„Minuti“ hat die Betonung auf dem u. „A piedi“ verrät, wie du unterwegs bist.'),
    ]),
    lesson('directions-review', 'Weise den Weg', 'trophy', [
      match([w.left, w.right, w.straight, w.walk], '„A destra“ und „a sinistra“ sind Richtungen. „A piedi“ beschreibt die Art der Fortbewegung.'),
      listen(pair('Sempre dritto fino al ponte.', 'Immer geradeaus bis zur Brücke.'), ['destra', 'semaforo'], '„Fino a“ bedeutet „bis“. Mit „il ponte“ wird daraus „fino al ponte“.'),
      gap(pair("Dov'è la farmacia?", 'Wo ist die Apotheke?'), 'la', ['il', 'lo'], '„Farmacia“ ist weiblich und beginnt mit einem Konsonanten. Deshalb steht hier „la“.'),
      write(w.where, '„Dov’è“ und „Dove si trova“ sind beide natürliche Fragen nach dem Standort.', 'Dove è la stazione?', 'Dove si trova la stazione?', "La stazione dov'è?", 'La stazione dove si trova?'),
      bank(pair('Gira a sinistra al semaforo.', 'Bieg an der Ampel links ab.'), ['destra', 'alla'], 'Du kannst „al semaforo“ vor oder nach der Anweisung sagen.', 'Al semaforo gira a sinistra.', 'Gira al semaforo a sinistra.'),
      speak(pair("Scusi, dov'è la piazza?", 'Entschuldigen Sie, wo ist der Platz?'), 'Sprich „dov’è“ zusammen und betone das è am Ende.'),
    ]),
  ],
}
