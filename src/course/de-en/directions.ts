import { bank, choice, gap, image, lesson, listen, match, pair, scene, speak, write } from '../author'
import type { Unit } from '../types'

const w = {
  museum: pair('museum', 'das Museum'),
  pharmacy: pair('pharmacy', 'die Apotheke'),
  postOffice: pair('post office', 'die Post'),
  book: pair('book', 'das Buch'),
  bookstore: pair('bookstore', 'die Buchhandlung'),
  library: pair('library', 'die Bibliothek'),
  excuse: pair('Excuse me!', 'Entschuldigung!'),
  where: pair('Where’s the museum?', 'Wo ist das Museum?'),
  looking: pair('I’m looking for the pharmacy.', 'Ich suche die Apotheke.'),
  far: pair('Is it far?', 'Ist es weit?'),
  close: pair('It’s close.', 'Es ist in der Nähe.'),
  left: pair('left', 'links'),
  right: pair('right', 'rechts'),
  straight: pair('straight ahead', 'geradeaus'),
  turn: pair('turn left', 'links abbiegen'),
  light: pair('traffic light', 'die Ampel'),
  blocks: pair('two blocks', 'zwei Blocks'),
  corner: pair('on the corner', 'an der Ecke'),
  across: pair('across from the museum', 'gegenüber dem Museum'),
  foot: pair('on foot', 'zu Fuß'),
  minutes: pair('five minutes', 'fünf Minuten'),
  thanks: pair('Thanks a lot!', 'Vielen Dank!'),
}

export const directions: Unit = {
  id: 'directions',
  title: 'Frag nach dem Weg',
  tips: [
    { title: 'Excuse me oder Sorry?', text: 'Mit „Excuse me!“ sprichst du Fremde an, bevor du etwas fragst. „Sorry!“ sagst du, wenn du dich entschuldigst, etwa nach einem Rempler.' },
    { title: 'Du oder Sie?', text: 'Englisch hat nur „you“. „Turn left!“ kann „Bieg links ab!“ oder „Biegen Sie links ab!“ heißen. Höflich klingst du mit „please“ und einem freundlichen Ton.' },
    { title: 'In Blocks denken', text: 'Viele amerikanische Städte sind wie ein Gitter gebaut. Wege beschreibt man dort in Häuserblocks: „Go two blocks and turn left.“' },
  ],
  words: Object.values(w),
  lessons: [
    lesson('directions-places', 'Orte in der Stadt', 'star', [
      choice(w.museum, ['die Bibliothek', 'die Post'], '„Museum“ schreibst du wie im Deutschen. Betont wird aber das e: „mju-SII-em“.'),
      choice(w.pharmacy, ['die Post', 'die Buchhandlung'], 'In der „pharmacy“ bekommst du Medikamente. In den USA heißt sie oft auch „drugstore“.'),
      choice(w.postOffice, ['die Apotheke', 'das Museum'], '„Post office“ ist die Post. Briefe und Pakete heißen in den USA „mail“.'),
      image('book', w.book, ['bread', 'cheese'], 'Das oo in „book“ ist kurz, wie das u in „Bus“.'),
      choice(w.bookstore, ['die Bibliothek', 'die Post'], 'Ein „store“ ist ein Laden. Im „bookstore“ kannst du Bücher kaufen.'),
      match([w.museum, w.pharmacy, w.postOffice, w.bookstore], '„Post office“ schreibst du in zwei Wörtern, „bookstore“ dagegen in einem.'),
    ]),
    lesson('directions-ask', 'Wo ist das Museum?', 'star', [
      choice(w.excuse, ['Vielen Dank!', 'Gern geschehen!'], 'Mit „Excuse me!“ sprichst du Fremde höflich an. „Sorry!“ sagst du eher, wenn dir etwas leidtut.'),
      choice(w.where, ['Wie weit ist das Museum?', 'Wo ist die Post?'], '„Where’s“ ist die Kurzform von „where is“: „wo ist“.'),
      choice(w.looking, ['Ich finde die Apotheke.', 'Ich suche die Post.'], '„I’m looking for“ heißt „ich suche“. Vergiss das kleine „for“ nicht.'),
      bank(pair('Excuse me, I’m looking for the museum.', 'Entschuldigung, ich suche das Museum.'), ['where', 'a'], '„Excuse me“ holt die Aufmerksamkeit, „I’m looking for“ leitet deine Suche ein.'),
      choice(w.far, ['Ist es teuer?', 'Ist es in der Nähe?'], '„Far“ heißt „weit“. Wie im Deutschen beginnt die Frage mit dem Verb: „Is it …?“'),
      { ...speak(w.close, 'Sprich das s in „close“ scharf wie in „Bus“. Mit summendem s hieße das Wort „schließen“.'), alternatives: ['It’s nearby.', 'It’s close by.'] },
    ]),
    lesson('directions-turns', 'Links oder rechts?', 'headphones', [
      choice(w.right, ['links', 'geradeaus'], '„Right“ heißt hier „rechts“. Das Wort kann aber auch „richtig“ bedeuten.'),
      choice(w.left, ['rechts', 'zurück'], '„Left“ ist links. Ein Trick: Daumen und Zeigefinger der linken Hand formen ein L.'),
      choice(w.turn, ['rechts abbiegen', 'geradeaus gehen'], '„Turn“ heißt „abbiegen“. Die Richtung steht direkt dahinter: „turn left“.'),
      listen(pair('Turn left at the post office.', 'Bieg an der Post links ab.'), ['right', 'on'], 'Erst kommt die Anweisung „turn left“, dann der Ort: „at the post office“.'),
      choice(w.light, ['die Ecke', 'der Bahnhof'], '„Traffic“ ist der Verkehr, „light“ das Licht. Zusammen ergeben sie die Ampel.'),
      choice(w.straight, ['zurück', 'um die Ecke'], '„Straight“ heißt „gerade“, „ahead“ heißt „nach vorn“. Zusammen ergeben sie „geradeaus“. Das gh in „straight“ sprichst du nicht.'),
      listen(pair('Go straight ahead, then turn right.', 'Geh geradeaus und bieg dann rechts ab.'), ['left', 'at'], 'Erst geht es geradeaus, dann nach rechts. „Then“ heißt „dann“.'),
    ]),
    lesson('directions-museum', 'Montags geschlossen', 'book', [
      choice(w.library, ['die Buchhandlung', 'die Apotheke'], 'In der „library“ leihst du Bücher aus. Kaufen kannst du sie im „bookstore“.'),
      scene('story', [
        pair('Lena is in Boston. She’s looking for the museum.', 'Lena ist in Boston. Sie sucht das Museum.'),
        pair('A woman helps her.', 'Eine Frau hilft ihr.'),
        pair('Go straight ahead for two blocks.', 'Gehen Sie zwei Blocks geradeaus.'),
        pair('The museum is on the corner.', 'Das Museum ist an der Ecke.'),
      ], 'Wo ist das Museum?', 'An der Ecke.', ['Neben dem Bahnhof.', 'Gegenüber der Post.'], '„On the corner“ heißt „an der Ecke“. Bis dahin sind es zwei Blocks geradeaus.'),
      choice(w.corner, ['an der Ampel', 'neben der Post'], '„Corner“ ist die Ecke. An einer Straßenecke heißt es „on the corner“.'),
      scene('story', [
        pair('Today is Monday, and the museum is closed.', 'Heute ist Montag, und das Museum ist geschlossen.'),
        pair('Across from the museum, there’s a library.', 'Gegenüber dem Museum gibt es eine Bibliothek.'),
        pair('It’s open, and Lena reads a book.', 'Sie hat geöffnet, und Lena liest ein Buch.'),
      ], 'Was macht Lena am Ende?', 'Sie liest in der Bibliothek.', ['Sie besucht das Museum.', 'Sie kauft ein Buch.'], '„Across from“ heißt „gegenüber“. Das Museum ist zu, aber die Bibliothek gegenüber hat geöffnet.'),
      gap(w.across, 'from', ['of', 'at'], '„Across from“ heißt „gegenüber“. Die beiden Wörter gehören fest zusammen.'),
      match([w.blocks, w.corner, w.across, w.light], 'Ein „block“ ist ein Häuserblock zwischen zwei Querstraßen. „Two blocks“ sind also zwei Straßen weiter.'),
    ]),
    lesson('directions-walk', 'Zu Fuß durch die Stadt', 'talk', [
      choice(w.blocks, ['zwei Ecken', 'zwei Ampeln'], 'In amerikanischen Städten zählst du Wege in Häuserblocks: „two blocks“ heißt zwei Querstraßen weiter.'),
      choice(w.foot, ['mit dem Zug', 'mit dem Auto'], '„Foot“ ist der Fuß. „On foot“ heißt „zu Fuß“.'),
      scene('dialogue', [
        pair('Excuse me, I’m looking for the pharmacy.', 'Entschuldigung, ich suche die Apotheke.'),
        pair('Turn left at the traffic light.', 'Biegen Sie an der Ampel links ab.'),
      ], 'Frag, ob es weit ist.', w.far.phrase, ['Is it open?', 'How much is it?'], 'Die Richtung kennst du jetzt. Mit „Is it far?“ fragst du nach der Entfernung.'),
      scene('dialogue', [
        w.far,
        pair('No, it’s about five minutes on foot.', 'Nein, es sind etwa fünf Minuten zu Fuß.'),
      ], 'Bedanke dich mit „Vielen Dank!“.', w.thanks.phrase, ['You’re welcome!', 'Excuse me!'], '„Thanks a lot!“ ist ein herzlicher Dank. „You’re welcome!“ wäre die Antwort darauf.'),
      listen(pair('Thanks a lot! Have a nice day!', 'Vielen Dank! Einen schönen Tag noch!'), ['welcome', 'night'], 'Nach dem Dank hörst du einen typisch amerikanischen Gruß: „Have a nice day!“'),
      // Speech recognition often writes numbers as digits.
      { ...speak(pair('Five minutes on foot.', 'Fünf Minuten zu Fuß.'), 'Das oo in „foot“ ist kurz wie das u in „Futter“.'), alternatives: ['5 minutes on foot.'] },
    ]),
    lesson('directions-review', 'Zeig den Weg', 'trophy', [
      match([w.left, w.right, w.straight, w.foot], '„Left“ und „right“ sind Richtungen, „straight ahead“ heißt geradeaus. „On foot“ sagt, wie du unterwegs bist.'),
      listen(pair('The post office is on the corner.', 'Die Post ist an der Ecke.'), ['in', 'left'], 'Achte auf das kleine „on“: An der Straßenecke heißt es „on the corner“.'),
      gap(pair('I’m looking for the post office.', 'Ich suche die Post.'), 'looking', ['look', 'looks'], 'Nach „I’m“ steht die -ing-Form: „I’m looking“. So sagst du, was du gerade tust.'),
      write(w.where, '„Where’s“ ist kurz für „where is“. Auch „Where can I find the museum?“ ist eine natürliche Frage.', 'Where can I find the museum?'),
      bank(pair('Turn right at the traffic light.', 'Bieg an der Ampel rechts ab.'), ['left', 'on'], 'Du kannst „at the traffic light“ auch an den Anfang stellen.', 'At the traffic light turn right.'),
      speak(pair('Excuse me, where’s the bookstore?', 'Entschuldigung, wo ist die Buchhandlung?'), 'Sprich „where’s“ in einem Zug, etwa „wärs“. Am Ende der Frage geht die Stimme nach unten.'),
    ]),
  ],
}
