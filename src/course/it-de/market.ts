import { bank, choice, gap, image, lesson, listen, match, pair, scene, speak, write } from '../author'
import type { Unit } from '../types'

const w = {
  apple: pair('der Apfel', 'la mela'),
  pear: pair('die Birne', 'la pera'),
  tomato: pair('die Tomate', 'il pomodoro'),
  potato: pair('die Kartoffel', 'la patata'),
  cheese: pair('der Käse', 'il formaggio'),
  one: pair('ein Apfel', 'una mela'),
  two: pair('zwei Äpfel', 'due mele'),
  three: pair('drei Birnen', 'tre pere'),
  four: pair('vier Tomaten', 'quattro pomodori'),
  kilo: pair('ein Kilo', 'un chilo'),
  half: pair('ein halbes Kilo', 'mezzo chilo'),
  grams: pair('hundert Gramm', 'un etto'),
  market: pair('der Markt', 'il mercato'),
  asparagus: pair('der Spargel', 'gli asparagi'),
  bag: pair('die Tüte', 'il sacchetto'),
  change: pair('das Wechselgeld', 'il resto'),
  five: pair('fünf Euro', 'cinque euro'),
  price: pair('Was kosten die Äpfel?', 'Quanto costano le mele?'),
  more: pair('Sonst noch etwas?', 'Altro?'),
  enough: pair('Das ist alles, danke.', 'È tutto, grazie.'),
  cash: pair('bar', 'in contanti'),
}

export const market: Unit = {
  id: 'market',
  title: 'Fai la spesa al mercato',
  tips: [
    { title: 'Il plurale', text: 'In tedesco il plurale si forma in tanti modi: «Birne → Birnen», «Tomate → Tomaten», «Apfel → Äpfel». Impara il plurale insieme alla parola.' },
    { title: 'Pesi senza «di»', text: 'Dopo una quantità non serve nessun «di»: «ein Kilo Tomaten», «hundert Gramm Käse». In Germania non si parla di etti: si dice «hundert Gramm». Al mercato sentirai anche «ein Pfund», cioè mezzo chilo.' },
    { title: 'Bar vuol dire contanti', text: 'Falso amico: «bar» vuol dire «in contanti», per esempio «Ich zahle bar». Il nostro bar, quello del caffè, è «das Café».' },
  ],
  words: Object.values(w),
  lessons: [
    lesson('market-stalls', 'Al banco della frutta', 'star', [
      image('apple', w.apple, ['das Brot', 'der Kuchen'], 'Attenzione al genere: «la mela» è femminile, ma «der Apfel» è maschile.'),
      choice(w.pear, ['la mela', 'il pomodoro'], '«Die Birne» è la pera. La stessa parola indica anche la lampadina!'),
      choice(w.tomato, ['la patata', 'la mela'], '«Die Tomate» è femminile, mentre «il pomodoro» è maschile. Si legge «tomàte».'),
      choice(w.cheese, ['il pane', 'la pera'], 'La ä di «Käse» si legge come una e aperta e lunga: «kèse».'),
      match([w.apple, w.pear, w.tomato, w.cheese], 'Con «die» trovi «Birne» e «Tomate», con «der» trovi «Apfel» e «Käse».'),
      bank(pair('Ich hätte gern Brot und Käse.', 'Vorrei pane e formaggio.'), ['Milch', 'ohne'], 'Con «Ich hätte gern» puoi ordinare anche due cose, unite da «und».', 'Ich hätte gern Käse und Brot.'),
    ]),
    lesson('market-count', 'Conta fino a quattro', 'star', [
      choice(w.one, ['una pera', 'due mele'], '«Ein» va con le parole maschili e neutre: «ein Apfel», «ein Brot».'),
      choice(w.two, ['due pere', 'tre mele'], 'Il plurale di «Apfel» prende l’Umlaut: «zwei Äpfel».'),
      gap(w.three, 'Birnen', ['Birne', 'Apfel'], '«Drei» vuol dire «tre». Dopo un numero serve il plurale: «Birne» diventa «Birnen».'),
      choice(w.four, ['quattro patate', 'tre pomodori'], '«Vier» si legge «fir». Il plurale di «Tomate» è «Tomaten».'),
      listen(pair('Zwei Äpfel und drei Birnen.', 'Due mele e tre pere.'), ['vier', 'Apfel'], 'Il primo numero va con le mele, il secondo con le pere.'),
      match([w.one, w.two, w.three, w.four], '«Ein, zwei, drei, vier»: ogni numero dopo l’uno vuole il plurale.'),
      speak(w.three, '«Drei» si legge «drai». La r tedesca si fa in gola, ma anche una r italiana si capisce.'),
    ]),
    lesson('market-weight', 'Compra a peso', 'headphones', [
      choice(w.kilo, ['un etto', 'un pezzo'], '«Kilo» è facile: è come in italiano, ma con la k.'),
      choice(w.half, ['mezzo litro', 'due chili'], '«Halb» vuol dire «mezzo». Davanti a «Kilo» diventa «ein halbes Kilo».'),
      listen(pair('Ein halbes Kilo Tomaten, bitte.', 'Mezzo chilo di pomodori, per favore.'), ['Birnen', 'zwei'], 'Dopo «ein halbes Kilo» viene direttamente «Tomaten», senza «di».'),
      choice(w.grams, ['un chilo', 'dieci grammi'], 'In Germania non si usa l’etto: per 100 grammi chiedi «hundert Gramm».'),
      listen(pair('Hundert Gramm Käse, bitte.', 'Un etto di formaggio, per favore.'), ['Kilo', 'Brot'], '«Hundert» vuol dire «cento». La h iniziale si sente come un soffio.'),
      bank(pair('Ich hätte gern ein Kilo Tomaten.', 'Vorrei un chilo di pomodori.'), ['halbes', 'Birne'], 'Prima la quantità, poi la merce al plurale: «ein Kilo Tomaten».', 'Ein Kilo Tomaten hätte ich gern.'),
    ]),
    lesson('market-list', 'La lista di Jonas', 'book', [
      choice(w.market, ['il sacchetto', 'il conto'], '«Der Markt» è il mercato. «Auf dem Markt» vuol dire «al mercato».'),
      scene('story', [
        pair('Jonas ist auf dem Markt in Freiburg.', 'Jonas è al mercato di Friburgo.'),
        pair('Auf seiner Liste stehen Äpfel, Kartoffeln und Spargel.', 'Sulla sua lista ci sono mele, patate e asparagi.'),
        pair('Die Äpfel und die Kartoffeln sind schon in der Tüte.', 'Le mele e le patate sono già nel sacchetto.'),
      ], 'Che cosa manca ancora a Jonas?', 'Gli asparagi.', ['Le mele.', 'Le patate.'], '«Schon» vuol dire «già»: mele e patate sono nel sacchetto, gli asparagi no.'),
      choice(w.asparagus, ['le patate', 'le fragole'], 'In tedesco «der Spargel» è singolare, anche quando in italiano diciamo «gli asparagi». In primavera in Germania è dappertutto.'),
      scene('story', [
        pair('Der Spargel kostet sechs Euro.', 'Gli asparagi costano sei euro.'),
        pair('Jonas zahlt mit zehn Euro.', 'Jonas paga con dieci euro.'),
        pair('Hier ist Ihr Wechselgeld: vier Euro.', 'Ecco il suo resto: quattro euro.'),
      ], 'Quanto resto riceve Jonas?', 'Quattro euro.', ['Sei euro.', 'Dieci euro.'], 'Dopo «Wechselgeld» senti la cifra che Jonas riceve indietro: «vier Euro».'),
      match([w.potato, w.bag, w.change, w.five], '«Die Tüte» è il sacchetto della spesa, «das Wechselgeld» il resto.'),
      bank(pair('Die Äpfel sind in der Tüte.', 'Le mele sono nel sacchetto.'), ['Birnen', 'auf'], '«In der Tüte» vuol dire «nel sacchetto». «Sind» è il plurale di «ist».', 'In der Tüte sind die Äpfel.'),
    ]),
    lesson('market-stand', 'Alla bancarella', 'talk', [
      choice(w.price, ['Quanto costa la mela?', 'Quante mele sono?'], 'Per più cose il verbo è al plurale: «Was kosten …?». Per una cosa sola: «Was kostet …?».'),
      choice(w.enough, ['È troppo, grazie.', 'È buono, grazie.'], '«Alles» vuol dire «tutto». È la risposta tipica quando il venditore chiede «Sonst noch etwas?», cioè «Altro?».'),
      scene('dialogue', [
        pair('Guten Tag! Ich hätte gern vier Tomaten.', 'Buongiorno! Vorrei quattro pomodori.'),
        pair('Bitte schön. Sonst noch etwas?', 'Ecco a lei. Altro?'),
      ], 'Di’ gentilmente che è tutto.', 'Das ist alles, danke.', ['Auch zwei Äpfel, bitte.', 'Was kosten die Äpfel?'], '«Sonst noch etwas?» chiede se vuoi altro. «Das ist alles» vuol dire «è tutto».'),
      choice(w.cash, ['con la carta', 'in tutto'], 'Falso amico: «bar» non è il locale, ma vuol dire «in contanti».'),
      scene('dialogue', [
        pair('Das macht fünf Euro.', 'Sono cinque euro.'),
        pair('Zahlen Sie mit Karte?', 'Paga con la carta?'),
      ], 'Paghi in contanti. Che cosa dici?', 'Nein, bar.', ['Ja, mit Karte.', 'Nein, das ist alles.'], 'Al mercato si paga spesso in contanti: «bar».'),
      speak(w.enough, '«Alles» si legge con la a breve e la s finale sorda: «àles».'),
    ]),
    lesson('market-review', 'La tua spesa', 'trophy', [
      match([w.cash, w.more, w.half, w.grams], '«Sonst noch etwas?» è la domanda tipica del venditore. «Bar» dice come paghi.'),
      gap(pair('Was kosten die Tomaten?', 'Quanto costano i pomodori?'), 'kosten', ['kostet', 'koste'], '«Die Tomaten» è plurale, quindi il verbo è «kosten».'),
      listen(pair('Vier Tomaten und ein Kilo Kartoffeln.', 'Quattro pomodori e un chilo di patate.'), ['zwei', 'Äpfel'], 'Ascolta bene i numeri: prima «vier», poi «ein Kilo».'),
      bank(pair('Ein Stück Käse, bitte.', 'Un pezzo di formaggio, per favore.'), ['Kilo', 'mit'], '«Ein Stück» funziona per il formaggio come per la torta.', 'Bitte ein Stück Käse.'),
      write(w.enough, 'È la risposta classica a «Sonst noch etwas?». Va bene anche «Das wär’s, danke».',
        'Danke, das ist alles.', 'Das ist alles.', 'Das wär’s, danke.', 'Das war’s, danke.', 'Nein, danke, das ist alles.'),
      speak(pair('Ich hätte gern zwei Äpfel.', 'Vorrei due mele.'), 'In «Äpfel» la ä è una e aperta: «èpfel». La pf si pronuncia tutta insieme.'),
    ]),
  ],
}
