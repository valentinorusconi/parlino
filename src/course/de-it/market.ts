import { bank, choice, gap, image, lesson, listen, match, pair, scene, speak, write } from '../author'
import type { Unit } from '../types'

const w = {
  apple: pair('la mela', 'der Apfel'),
  pear: pair('la pera', 'die Birne'),
  bread: pair('il pane', 'das Brot'),
  cheese: pair('il formaggio', 'der Käse'),
  tomato: pair('il pomodoro', 'die Tomate'),
  one: pair('una mela', 'ein Apfel'),
  two: pair('due mele', 'zwei Äpfel'),
  three: pair('tre pere', 'drei Birnen'),
  four: pair('quattro pomodori', 'vier Tomaten'),
  kilo: pair('un chilo', 'ein Kilo'),
  half: pair('mezzo chilo', 'ein halbes Kilo'),
  hundred: pair('un etto', 'hundert Gramm'),
  piece: pair('un pezzo di pane', 'ein Stück Brot'),
  market: pair('il mercato', 'der Markt'),
  bag: pair('la borsa', 'die Tasche'),
  change: pair('il resto', 'das Wechselgeld'),
  price: pair('Quanto costano?', 'Wie viel kosten sie?'),
  five: pair('cinque euro', 'fünf Euro'),
  six: pair('sei euro', 'sechs Euro'),
  more: pair('Altro?', 'Sonst noch etwas?'),
  enough: pair('Basta così, grazie.', 'Das ist alles, danke.'),
  cash: pair('in contanti', 'in bar'),
}

export const market: Unit = {
  id: 'market',
  title: 'Kauf auf dem Markt ein',
  tips: [
    { title: 'Aus eins mach zwei', text: 'Bei vielen Wörtern wird am Ende aus a ein e und aus o ein i: „una mela, due mele“ und „un pomodoro, due pomodori“.' },
    { title: 'Von der Waage', text: 'Zwischen Menge und Lebensmittel steht „di“: „un chilo di mele“. Für hundert Gramm Käse bestell „un etto di formaggio“.' },
    { title: 'Der Preis', text: 'Bei einer Sache fragst du „Quanto costa?“, bei mehreren „Quanto costano?“. „Euro“ bleibt immer gleich: „un euro“, „due euro“.' },
  ],
  words: Object.values(w),
  lessons: [
    lesson('market-stalls', 'Am Marktstand', 'star', [
      image('apple', w.apple, ['la pera', 'il pane'], '„Mela“ heißt „Apfel“. Lern „la“ mit, auch wenn es auf Deutsch „der Apfel“ heißt.'),
      choice(w.pear, ['der Apfel', 'die Tomate'], '„La pera“ ist die Birne. Wie bei „la mela“ endet das Wort auf a.'),
      image('bread', w.bread, ['il formaggio', 'la mela'], '„Pane“ ist Brot. Das e am Ende wird mitgesprochen.'),
      choice(w.cheese, ['das Brot', 'die Birne'], '„Formaggio“ heißt „Käse“. Beim doppelten g hörst du einen kräftigen dsch-Laut.'),
      match([w.apple, w.pear, w.bread, w.cheese], 'Obst mit „la“: „la mela“ und „la pera“. Brot und Käse haben hier „il“.'),
      bank(pair('Vorrei pane e formaggio.', 'Ich hätte gern Brot und Käse.'), ['latte', 'senza'], 'Du kannst mit „vorrei“ auch zwei Dinge bestellen. Verbinde sie mit „e“.', 'Vorrei formaggio e pane.'),
    ]),
    lesson('market-count', 'Zähle bis vier', 'star', [
      choice(w.one, ['eine Birne', 'zwei Äpfel'], '„Una“ ist die weibliche Form für „ein“. Sie passt zum italienischen Wort „mela“.'),
      choice(w.two, ['zwei Birnen', 'drei Äpfel'], 'Ein Apfel endet auf a, mehrere enden auf e: „mela“, „mele“.'),
      gap(w.three, 'pere', ['pera', 'pero'], '„Tre“ heißt „drei“. Auch „pera“ wechselt in der Mehrzahl von a zu e.'),
      choice(w.tomato, ['der Apfel', 'das Brot'], '„Pomodoro“ ist im Italienischen männlich. In der Mehrzahl wird daraus „pomodori“.'),
      listen(w.four, ['tre', 'pomodoro'], '„Quattro“ heißt „vier“. Bei „pomodori“ hörst du am Ende ein i.'),
      match([w.one, w.two, w.three, w.four], 'Gezählt wird „uno, due, tre, quattro“. Vor „mela“ wird „uno“ zu „una“. Achte also auch auf das Wort dahinter.'),
      speak(w.three, 'Das kurze „tre“ hat nur eine Silbe. „Pere“ hat zwei.'),
    ]),
    lesson('market-weight', 'Bestelle nach Gewicht', 'headphones', [
      choice(w.kilo, ['hundert Gramm', 'ein Stück'], '„Chilo“ klingt fast wie „Kilo“. Das h sorgt vor i für den k-Laut.'),
      choice(w.half, ['ein halbes Pfund', 'zwei Kilo'], '„Mezzo“ halbiert die Menge: „mezzo chilo“ sind 500 Gramm.'),
      listen(pair('Mezzo chilo di mele.', 'Ein halbes Kilo Äpfel.'), ['pere', 'con'], 'Nach „mezzo chilo“ kommt „di“ vor dem Obst.'),
      choice(w.hundred, ['ein Kilo', 'zehn Gramm'], 'An der Käsetheke ist „un etto“ eine übliche Menge: genau 100 Gramm.'),
      listen(pair('Un etto di formaggio.', 'Hundert Gramm Käse.'), ['chilo', 'pane'], '„Un etto“ sind hundert Gramm. Hör auf das doppelte t in „etto“ und auf das „di“ vor „formaggio“.'),
      bank(pair('Vorrei un chilo di pere.', 'Ich hätte gern ein Kilo Birnen.'), ['a', 'mela'], 'Nenne erst die Menge und häng „di pere“ an: ein Kilo wovon?'),
    ]),
    lesson('market-list', 'Lucas Einkaufszettel', 'book', [
      choice(w.market, ['die Tasche', 'die Rechnung'], '„Il mercato“ ist der Markt. „Al mercato“ heißt „auf dem Markt“ oder „zum Markt“.'),
      scene('story', [
        pair('Luca è al mercato.', 'Luca ist auf dem Markt.'),
        pair('Sulla lista: due mele, tre pere e un pezzo di pane.', 'Auf dem Zettel: zwei Äpfel, drei Birnen und ein Stück Brot.'),
        pair('Le mele e le pere sono già nella borsa.', 'Die Äpfel und die Birnen sind schon in der Tasche.'),
      ], 'Was fehlt Luca noch von seiner Liste?', 'Brot.', ['Birnen.', 'Äpfel.'], '„Già“ heißt „schon“. Das Obst ist schon eingepackt, „un pezzo di pane“ fehlt noch.'),
      choice(w.bag, ['das Wechselgeld', 'der Markt'], '„La borsa“ ist die Tasche. „Nella borsa“ bedeutet „in der Tasche“.'),
      scene('story', [
        pair('Il pane costa due euro.', 'Das Brot kostet zwei Euro.'),
        pair('Luca paga con cinque euro.', 'Luca bezahlt mit fünf Euro.'),
        pair('Ecco il resto: tre euro.', 'Hier ist das Wechselgeld: drei Euro.'),
      ], 'Wie viel Geld bekommt Luca zurück?', 'Drei Euro.', ['Zwei Euro.', 'Fünf Euro.'], 'Nach „il resto“ hörst du den zurückgegebenen Betrag: „tre euro“.'),
      match([w.piece, w.bag, w.change, w.five], 'Ein „pezzo“ ist ein Stück. Wie bei den Gewichten folgt „di“ vor dem Lebensmittel.'),
    ]),
    lesson('market-sales', 'An der Kasse', 'talk', [
      choice(w.price, ['Wie viel kostet das?', 'Wie viele sind es?'], 'Die Endung „-ano“ in „costano“ verrät, dass du nach mehreren Dingen fragst.'),
      scene('dialogue', [
        pair('Buongiorno! Vorrei quattro pomodori.', 'Guten Tag! Ich hätte gern vier Tomaten.'),
        pair('Ecco i pomodori. Altro?', 'Hier sind die Tomaten. Sonst noch etwas?'),
      ], 'Sag freundlich, dass das alles ist.', w.enough.phrase, ['Anche due mele, grazie.', 'Quanto costano?'], '„Basta così“ bedeutet hier „Das ist alles“. Mit „grazie“ klingt es freundlich.'),
      choice(w.six, ['fünf Euro', 'drei Euro'], '„Sei“ vor „euro“ ist die Zahl sechs. In „tu sei“ bedeutet es dagegen „du bist“.'),
      scene('dialogue', [
        pair('Quanto costano le pere?', 'Wie viel kosten die Birnen?'),
        pair('Sei euro in tutto. Paga con la carta?', 'Insgesamt sechs Euro. Zahlen Sie mit Karte?'),
      ], 'Du zahlst bar. Was sagst du?', 'No, in contanti.', ['Sì, con la carta.', 'No, basta così.'], '„Contanti“ ist Bargeld. „In contanti“ bedeutet „in bar“.'),
      speak(w.enough, 'Bei „così“ liegt die Betonung ganz am Ende. Lass vor „grazie“ eine kleine Pause.'),
    ]),
    lesson('market-review', 'Dein Einkauf', 'trophy', [
      match([w.cash, w.more, w.half, w.hundred], '„Altro?“ ist die kurze Frage, ob du noch etwas möchtest. „In contanti“ beschreibt, wie du zahlst.'),
      gap(pair('Quanto costano due mele?', 'Wie viel kosten zwei Äpfel?'), 'costano', ['costa', 'costi'], '„Due mele“ ist Mehrzahl, also brauchst du „costano“.'),
      listen(pair('Tre pere e quattro mele.', 'Drei Birnen und vier Äpfel.'), ['due', 'pomodori'], 'Die erste Zahl gehört zu den Birnen, die zweite zu den Äpfeln.'),
      bank(pair('Un pezzo di pane, per favore.', 'Ein Stück Brot, bitte.'), ['con', 'la'], '„Di“ verbindet „un pezzo“ mit „pane“.', 'Per favore, un pezzo di pane.'),
      write(w.enough, 'Als Antwort auf „Altro?“ passt „Basta così, grazie“. Auch „È tutto, grazie“ ist üblich.', 'Grazie, basta così.', 'È tutto, grazie.', 'Grazie, è tutto.', "Nient'altro, grazie.", 'Basta, grazie.', 'Va bene così, grazie.', 'Questo è tutto, grazie.'),
      speak(pair('Vorrei due mele.', 'Ich hätte gern zwei Äpfel.'), 'Sprich das e von „due“ und das e von „mele“ beide deutlich.'),
    ]),
  ],
}
