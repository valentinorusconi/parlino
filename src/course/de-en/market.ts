import { bank, choice, gap, image, lesson, listen, match, pair, scene, speak, write } from '../author'
import type { Unit } from '../types'

const w = {
  store: pair('grocery store', 'der Supermarkt'),
  apple: pair('an apple', 'ein Apfel'),
  banana: pair('a banana', 'eine Banane'),
  bread: pair('bread', 'das Brot'),
  cheese: pair('cheese', 'der Käse'),
  tomato: pair('a tomato', 'eine Tomate'),
  orange: pair('an orange', 'eine Orange'),
  two: pair('two apples', 'zwei Äpfel'),
  three: pair('three bananas', 'drei Bananen'),
  four: pair('four tomatoes', 'vier Tomaten'),
  pound: pair('a pound', 'ein Pfund'),
  half: pair('half a pound', 'ein halbes Pfund'),
  eggs: pair('a dozen eggs', 'ein Dutzend Eier'),
  strawberries: pair('strawberries', 'die Erdbeeren'),
  market: pair('farmers’ market', 'der Bauernmarkt'),
  bag: pair('a bag', 'eine Tüte'),
  change: pair('change', 'das Wechselgeld'),
  price: pair('How much are they?', 'Wie viel kosten sie?'),
  five: pair('five dollars', 'fünf Dollar'),
  more: pair('Anything else?', 'Sonst noch etwas?'),
  enough: pair('That’s all, thanks.', 'Das ist alles, danke.'),
  cash: pair('cash', 'das Bargeld'),
}

export const market: Unit = {
  id: 'market',
  title: 'Kauf Lebensmittel ein',
  tips: [
    { title: 'A oder an?', text: 'Vor einem Vokal-Laut wird „a“ zu „an“: „a banana“, aber „an apple“ und „an orange“. Es zählt der Klang, nicht der Buchstabe.' },
    { title: 'Aus eins mach zwei', text: 'Die Mehrzahl bildest du fast immer mit -s: „one apple, two apples“. Manche Wörter auf o bekommen -es: „tomatoes“.' },
    { title: 'Pfund und Dutzend', text: 'In den USA wiegt man in „pounds“. Ein „pound“ sind etwa 450 Gramm, also etwas weniger als ein deutsches Pfund. Eier kaufst du meist im Dutzend: „a dozen eggs“ sind zwölf Stück.' },
  ],
  words: Object.values(w),
  lessons: [
    lesson('market-store', 'Im Supermarkt', 'star', [
      choice(w.store, ['der Bauernmarkt', 'die Bäckerei'], 'Im „grocery store“ kaufst du Lebensmittel. Die Einkäufe selbst heißen „groceries“.'),
      image('apple', w.apple, ['a banana', 'bread'], 'Vor dem Vokal-Laut von „apple“ steht „an“ statt „a“: „an apple“.'),
      choice(w.banana, ['ein Apfel', 'eine Tomate'], 'Bei „banana“ liegt die Betonung in der Mitte: „ba-NÄ-na“.'),
      image('bread', w.bread, ['cheese', 'an apple'], '„Bread“ ist Brot. Das ea klingt hier wie ein kurzes e: „bred“.'),
      match([w.apple, w.banana, w.bread, w.cheese], '„An apple“, aber „a banana“: Es kommt auf den ersten Laut des nächsten Wortes an.'),
      bank(pair('I’d like bread and cheese.', 'Ich hätte gern Brot und Käse.'), ['milk', 'an'], 'Mit „I’d like“ kannst du auch zwei Dinge bestellen. Verbinde sie mit „and“.', 'I’d like cheese and bread.'),
    ]),
    lesson('market-count', 'Zähle bis vier', 'star', [
      choice(w.two, ['zwei Bananen', 'drei Äpfel'], 'Für mehrere Äpfel hängst du ein -s an: „apple“, „apples“.'),
      choice(w.three, ['drei Äpfel', 'zwei Bananen'], 'Für das th in „three“ legst du die Zungenspitze leicht zwischen die Zähne. Es klingt weder wie s noch wie f.'),
      choice(w.tomato, ['ein Apfel', 'eine Orange'], 'Amerikaner sagen „to-MEJ-to“. In Großbritannien klingt die Mitte eher wie „mah“.'),
      listen(w.four, ['three', 'tomato'], '„Four“ klingt genau wie „for“. Bei „tomatoes“ hörst du am Ende ein summendes s.'),
      choice(w.orange, ['ein Apfel', 'eine Banane'], '„Orange“ beginnt mit einem Vokal-Laut. Darum heißt es „an orange“.'),
      match([w.two, w.three, w.four, w.orange], 'Die Zahl steht wie im Deutschen vorne. Hinten hängt das -s der Mehrzahl, bei „tomato“ sogar -es.'),
    ]),
    lesson('market-weight', 'Kauf nach Gewicht', 'headphones', [
      choice(w.pound, ['ein Kilo', 'hundert Gramm'], 'In den USA wiegt man in „pounds“. Ein „pound“ sind etwa 450 Gramm.'),
      choice(w.half, ['ein halbes Kilo', 'zwei Pfund'], '„Half“ steht vor „a“: „half a pound“. Im Deutschen ist es umgekehrt: „ein halbes Pfund“.'),
      listen(pair('Half a pound of cheese.', 'Ein halbes Pfund Käse.'), ['an', 'bread'], 'Zwischen Menge und Lebensmittel steht „of“: „a pound of cheese“.'),
      choice(w.eggs, ['zwei Eier', 'ein Pfund Käse'], 'Ein „dozen“ sind zwölf Stück. Eier kaufst du in den USA meist im Dutzend.'),
      choice(w.strawberries, ['die Tomaten', 'die Bananen'], 'Im Sommer gibt es frische „strawberries“. Aus y wird in der Mehrzahl -ies: „strawberry“, „strawberries“.'),
      bank(pair('I’d like a pound of strawberries.', 'Ich hätte gern ein Pfund Erdbeeren.'), ['an', 'half'], 'Erst die Menge, dann „of“ und das Lebensmittel: „a pound of strawberries“.'),
    ]),
    lesson('market-farmers', 'Auf dem Bauernmarkt', 'book', [
      choice(w.market, ['der Supermarkt', 'die Tüte'], 'Auf dem „farmers’ market“ verkaufen Bauern ihr Obst und Gemüse direkt.'),
      scene('story', [
        pair('It’s Saturday at the farmers’ market.', 'Es ist Samstag auf dem Bauernmarkt.'),
        pair('Pino wants strawberries.', 'Pino möchte Erdbeeren.'),
        pair('Sorry, no more strawberries today!', 'Tut mir leid, heute gibt es keine Erdbeeren mehr!'),
        pair('But we have apples and tomatoes.', 'Aber wir haben Äpfel und Tomaten.'),
      ], 'Warum bekommt Pino keine Erdbeeren?', 'Sie sind ausverkauft.', ['Sie sind zu teuer.', 'Er hat kein Geld dabei.'], '„No more strawberries“ heißt „keine Erdbeeren mehr“. Der Stand hat heute nur noch Äpfel und Tomaten.'),
      choice(w.bag, ['das Wechselgeld', 'der Markt'], '„A bag“ ist eine Tüte. An der Kasse hörst du oft: „Do you need a bag?“'),
      scene('story', [
        pair('Pino buys four tomatoes and an apple.', 'Pino kauft vier Tomaten und einen Apfel.'),
        pair('Do you have a bag?', 'Haben Sie eine Tüte?'),
        pair('No, but I have a big hat!', 'Nein, aber ich habe einen großen Hut!'),
        pair('The tomatoes go in Pino’s hat.', 'Die Tomaten kommen in Pinos Hut.'),
      ], 'Wie trägt Pino die Tomaten nach Hause?', 'In seinem Hut.', ['In einer Tüte.', 'In Emmas Tasche.'], '„Pino’s hat“ ist Pinos Hut. Im Englischen zeigt ein Apostroph mit s, wem etwas gehört.'),
      gap(pair('Pino buys an apple.', 'Pino kauft einen Apfel.'), 'buys', ['buy', 'buying'], 'Bei Pino, also „he“, hängst du ein -s an das Verb: „he buys“.'),
      match([w.store, w.market, w.bag, w.strawberries], 'Der „grocery store“ ist der Supermarkt, der „farmers’ market“ ein Markt unter freiem Himmel.'),
    ]),
    lesson('market-checkout', 'An der Kasse', 'talk', [
      choice(w.price, ['Wie viele möchtest du?', 'Wie viele sind es?'], 'Bei mehreren Dingen fragst du „How much are they?“, bei einem Ding „How much is it?“. „How many“ fragt nach der Anzahl, nicht nach dem Preis.'),
      scene('dialogue', [
        pair('Hi! Four tomatoes and an orange, please.', 'Hallo! Vier Tomaten und eine Orange, bitte.'),
        pair('Here you go. Anything else?', 'Bitte schön. Sonst noch etwas?'),
      ], 'Sag freundlich, dass das alles ist.', w.enough.phrase, ['Three bananas, please.', 'How much are they?'], '„That’s all“ heißt „Das ist alles“. Mit „thanks“ klingt es freundlich.'),
      choice(w.five, ['fünfzehn Dollar', 'neun Dollar'], '„Five“ sprichst du „faiv“. Das v am Ende klingt wie ein deutsches w.'),
      scene('dialogue', [
        pair('How much are the strawberries?', 'Wie viel kosten die Erdbeeren?'),
        pair('Five dollars. Cash or card?', 'Fünf Dollar. Bar oder mit Karte?'),
      ], 'Du zahlst bar. Was sagst du?', 'Cash, please.', ['Card, please.', 'That’s all, thanks.'], '„Cash“ ist Bargeld. So sagst du, dass du bar bezahlst.'),
      choice(w.change, ['die Tüte', 'der Preis'], '„Change“ ist das Wechselgeld, also das Geld, das du an der Kasse zurückbekommst.'),
      { ...speak(w.enough, 'Das a in „all“ klingt dunkel, fast wie ein o. „That’s“ beginnt mit dem weichen th.'),
        alternatives: ['That’s all, thank you.', 'That’s it, thanks.', 'That’s it, thank you.'] },
    ]),
    lesson('market-review', 'Dein Einkauf', 'trophy', [
      match([w.cash, w.more, w.half, w.eggs], '„Anything else?“ fragt, ob du noch etwas möchtest. „Cash“ sagt, wie du bezahlst.'),
      gap(pair('How much are the apples?', 'Wie viel kosten die Äpfel?'), 'are', ['is', 'am'], '„The apples“ sind mehrere. Darum brauchst du „are“, nicht „is“.'),
      listen(pair('Three bananas and an apple.', 'Drei Bananen und ein Apfel.'), ['a', 'two'], 'Die Zahl gehört zu den Bananen. Vor „apple“ hörst du „an“.'),
      bank(pair('A dozen eggs, please.', 'Ein Dutzend Eier, bitte.'), ['of', 'an'], '„A dozen“ steht direkt vor „eggs“, ganz ohne „of“.'),
      write(w.enough, 'Auf „Anything else?“ passt „That’s all, thanks“. Auch „That’s it, thanks“ hörst du oft.',
        'That’s all, thank you.', 'That’s it, thanks.', 'That’s it, thank you.', 'That’s everything, thanks.', 'That’s everything, thank you.'),
      // Speech recognition often writes small numbers as digits.
      { ...speak(pair('I’d like two apples.', 'Ich hätte gern zwei Äpfel.'), 'Das s am Ende von „apples“ summt weich wie eine Biene.'), alternatives: ['I’d like 2 apples.'] },
    ]),
  ],
}
