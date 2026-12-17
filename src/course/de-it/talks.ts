import { retry, say } from '../author'
import type { Pair, Scenario, Turn } from '../types'

function payment(phrase: string, meaning: string): Turn {
  return {
    phrase, meaning,
    task: 'Sag, ob du mit Karte oder bar zahlst.',
    hint: '„Con la carta“ heißt „mit Karte“, „in contanti“ heißt „bar“.',
    options: [
      retry('Quanto costa?', 'Wie viel kostet das?', 'Du fragst nach dem Preis. Pino möchte wissen, wie du bezahlst.'),
      say('card', 'Con la carta, grazie.', 'Mit Karte, danke.',
        { phrase: 'Perfetto, grazie! Buona giornata!', meaning: 'Perfekt, danke! Einen schönen Tag!' },
        'Pago con la carta', 'Pago con carta', 'Con carta', 'Carta', 'Posso pagare con la carta'),
      say('cash', 'In contanti, per favore.', 'Bar, bitte.',
        { phrase: 'Ecco il resto. Buona giornata!', meaning: 'Hier ist das Wechselgeld. Einen schönen Tag!' },
        'Pago in contanti', 'Contanti', 'Posso pagare in contanti'),
    ],
  }
}

export const cafe: Scenario = {
  id: 'cafe', icon: 'cafe', title: 'Im Café', goal: 'Ein Getränk bestellen und bezahlen', length: 3,
  turns: {
    start: {
      phrase: 'Buongiorno! Cosa prende?', meaning: 'Guten Tag! Was nehmen Sie?',
      task: 'Bestell einen Kaffee oder einen Tee.',
      hint: '„Vorrei …“ heißt „Ich hätte gern …“. Ergänze „un caffè“ oder „un tè“.',
      options: [
        say('coffee', 'Vorrei un caffè.', 'Ich hätte gern einen Kaffee.', 'sugar',
          'Un caffè', 'Prendo un caffè', 'Un espresso', 'Vorrei un espresso', 'Per me un caffè', 'Un caffè per me'),
        retry('Il conto, per favore.', 'Die Rechnung, bitte.', '„Il conto“ ist die Rechnung. Bestell zuerst dein Getränk.'),
        say('tea', 'Un tè, per favore.', 'Einen Tee, bitte.', 'tea', 'Vorrei un tè', 'Prendo un tè', 'Per me un tè', 'Un tè per me'),
      ],
    },
    sugar: {
      phrase: 'Ecco il caffè! Vuole lo zucchero?', meaning: 'Hier ist der Kaffee! Möchten Sie Zucker?',
      task: 'Nimm den Zucker an oder lehne höflich ab.',
      hint: 'Sag „sì“ für ja oder „no“ für nein. „Grazie“ passt zu beiden.',
      options: [
        say('yes', 'Sì, grazie.', 'Ja, danke.', 'paySugar', 'Con zucchero', 'Con lo zucchero', 'Sì, con lo zucchero', 'Sì, un po’'),
        say('no', 'No, grazie.', 'Nein, danke.', 'payBlack', 'Senza zucchero', 'No grazie senza zucchero', 'No, senza zucchero'),
        retry('Un cucchiaino, per favore.', 'Einen Teelöffel, bitte.', '„Un cucchiaino“ ist ein Teelöffel. Willst du Zucker dazu?'),
      ],
    },
    tea: {
      phrase: 'Preferisce il tè al limone o al latte?', meaning: 'Möchten Sie den Tee lieber mit Zitrone oder mit Milch?',
      task: 'Wähle Zitrone oder Milch für deinen Tee.',
      hint: 'Übernimm „al limone“ oder „al latte“ aus Pinos Frage.',
      options: [
        retry('Un limone intero.', 'Eine ganze Zitrone.', 'So bestellst du eine ganze Frucht. „Al limone“ beschreibt den Tee.'),
        say('lemon', 'Al limone, grazie.', 'Mit Zitrone, danke.', 'payLemon',
          'Con limone', 'Con il limone', 'Col limone', 'Limone', 'Un tè al limone'),
        say('milk', 'Al latte, per favore.', 'Mit Milch, bitte.', 'payMilk',
          'Con latte', 'Con il latte', 'Col latte', 'Latte', 'Un tè al latte', 'Un tè con latte'),
      ],
    },
    paySugar: payment('Ecco lo zucchero! Come paga?', 'Hier ist der Zucker! Wie bezahlen Sie?'),
    payBlack: payment('Va bene, senza zucchero. Come paga?', 'Gut, ohne Zucker. Wie bezahlen Sie?'),
    payLemon: payment('Ecco il tè al limone! Come paga?', 'Hier ist der Tee mit Zitrone! Wie bezahlen Sie?'),
    payMilk: payment('Ecco il tè al latte! Come paga?', 'Hier ist der Tee mit Milch! Wie bezahlen Sie?'),
  },
}

function atStall(phrase: string, meaning: string, price: 'due' | 'tre'): Turn {
  return {
    phrase, meaning,
    task: 'Frag nach dem Preis oder bitte um eine Tüte.',
    hint: '„Quanto costa?“ fragt nach dem Preis. „Un sacchetto“ ist eine Tüte.',
    options: [
      say('price', 'Quanto costa in tutto?', 'Was kostet alles zusammen?',
        { phrase: `Sono ${price} euro.`, meaning: `Das macht ${price === 'due' ? 'zwei' : 'drei'} Euro.` },
        'Quanto costa', 'Quanto pago', 'Quant’è', 'Quanto viene', 'Quanto fa', 'Quanto costano',
        'Quanto costa tutto', 'Quant’è in tutto', 'Quanto le devo'),
      retry('Quanto pesa?', 'Wie viel wiegt das?', '„Pesa“ bezieht sich auf das Gewicht. Für den Preis brauchst du „costa“.'),
      say('bag', 'Posso avere un sacchetto?', 'Kann ich eine Tüte haben?',
        { phrase: 'Certo, ecco il sacchetto!', meaning: 'Klar, hier ist die Tüte!' },
        'Un sacchetto', 'Vorrei un sacchetto', 'Mi dà un sacchetto', 'Una busta', 'Posso avere una busta'),
    ],
  }
}

const market: Scenario = {
  id: 'market', icon: 'market', title: 'Auf dem Markt', goal: 'Obst oder Gemüse kaufen', length: 3,
  turns: {
    start: {
      phrase: 'Oggi ho pesche e pomodori del mio orto. Cosa desidera?',
      meaning: 'Heute habe ich Pfirsiche und Tomaten aus meinem Garten. Was möchten Sie?',
      task: 'Kauf Pfirsiche oder Tomaten.',
      hint: '„Delle pesche“ und „dei pomodori“ bedeuten „ein paar Pfirsiche“ und „ein paar Tomaten“.',
      options: [
        retry('Un chilo, per favore.', 'Ein Kilo, bitte.', 'Die Menge ist klar. Pino muss noch wissen, wovon du ein Kilo möchtest.'),
        say('peaches', 'Vorrei delle pesche.', 'Ich hätte gern ein paar Pfirsiche.', 'quantity',
          'Delle pesche', 'Pesche', 'Le pesche', 'Vorrei le pesche', 'Prendo le pesche', 'Prendo delle pesche'),
        say('tomatoes', 'Dei pomodori, grazie.', 'Ein paar Tomaten, danke.', 'recipe',
          'Vorrei dei pomodori', 'Pomodori', 'I pomodori', 'Vorrei i pomodori', 'Prendo i pomodori', 'Prendo dei pomodori'),
      ],
    },
    quantity: {
      phrase: 'Le pesche sono dolcissime! Quante ne vuole?', meaning: 'Die Pfirsiche sind sehr süß! Wie viele möchten Sie?',
      task: 'Nimm drei oder vier Pfirsiche.',
      hint: 'Drei heißt „tre“, vier heißt „quattro“. Die Zahl allein reicht.',
      options: [
        say('three', 'Tre, grazie.', 'Drei, danke.', 'three', '3', 'Tre pesche', '3 pesche', 'Ne vorrei tre', 'Vorrei tre pesche'),
        say('four', 'Quattro pesche, per favore.', 'Vier Pfirsiche, bitte.', 'four',
          '4', 'Quattro', '4 pesche', 'Ne vorrei quattro', 'Vorrei quattro pesche'),
        retry('Tre euro.', 'Drei Euro.', 'Das ist ein Preis. Mit „quante“ fragt Pino nach der Anzahl.'),
      ],
    },
    recipe: {
      phrase: 'I pomodori sono per il sugo o per l’insalata?', meaning: 'Sind die Tomaten für die Soße oder für den Salat?',
      task: 'Sag, ob du Soße oder Salat machst.',
      hint: '„Per“ heißt „für“. Bei „insalata“ wird „la“ vor dem Vokal zu „l’“.',
      options: [
        say('sauce', 'Per il sugo.', 'Für die Soße.', 'sauce', 'Il sugo', 'Per fare il sugo', 'Faccio il sugo'),
        retry('Vorrei del sugo.', 'Ich hätte gern etwas Soße.', 'So kaufst du fertige Soße. Sag, wofür du die Tomaten brauchst.'),
        say('salad', 'Per l’insalata.', 'Für den Salat.', 'salad', 'L’insalata', 'Per fare l’insalata', 'Faccio un’insalata'),
      ],
    },
    three: atStall('Ecco tre pesche. Altro?', 'Hier sind drei Pfirsiche. Sonst noch etwas?', 'due'),
    four: atStall('Ecco quattro pesche. Altro?', 'Hier sind vier Pfirsiche. Sonst noch etwas?', 'tre'),
    sauce: atStall('Questi sono perfetti per il sugo. Altro?', 'Die hier sind perfekt für die Soße. Sonst noch etwas?', 'tre'),
    salad: atStall('Questi sono ottimi in insalata. Altro?', 'Die hier sind toll im Salat. Sonst noch etwas?', 'due'),
  },
}

function tickets(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} Quanti biglietti le servono?`, meaning: `${meaning} Wie viele Fahrkarten brauchen Sie?`,
    task: 'Kauf eine oder zwei Fahrkarten.',
    hint: '„Uno“ steht für eine Karte. Bei zwei wird „biglietto“ zu „biglietti“.',
    options: [
      say('one', 'Uno, per favore.', 'Eine, bitte.', 'one', '1', 'Un biglietto', 'Vorrei un biglietto', 'Uno solo'),
      retry('Alle due.', 'Um zwei Uhr.', '„Alle due“ ist eine Uhrzeit. Für die Anzahl reicht „due“.'),
      say('two', 'Due biglietti, grazie.', 'Zwei Fahrkarten, danke.', 'two', 'Due', '2', '2 biglietti', 'Vorrei due biglietti'),
    ],
  }
}

function atStation(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} Altre domande?`, meaning: `${meaning} Noch Fragen?`,
    task: 'Frag nach dem Abfahrtsgleis oder nach dem Café.',
    hint: '„Da quale binario …?“ heißt „Von welchem Gleis …?“. Ein italienisches Café heißt oft „bar“.',
    options: [
      retry('Da dove viene il treno?', 'Woher kommt der Zug?', '„Viene“ fragt hier nach der Herkunft. „Parte“ bedeutet „fährt ab“.'),
      say('platform', 'Da quale binario parte il treno?', 'Von welchem Gleis fährt der Zug ab?',
        { phrase: 'Dal binario tre. Buon viaggio!', meaning: 'Von Gleis drei. Gute Reise!' },
        'Da quale binario parte', 'Da quale binario', 'Quale binario', 'Da che binario parte il treno', 'Da che binario parte',
        'Da che binario', 'Che binario'),
      say('bar', 'Dov’è il bar?', 'Wo ist das Café?',
        { phrase: 'È accanto all’uscita. Buon viaggio!', meaning: 'Es ist neben dem Ausgang. Gute Reise!' },
        'Dove si trova il bar', 'Dove è il bar', 'C’è un bar', 'Dov’è il caffè', 'Dove posso prendere un caffè'),
    ],
  }
}

const station: Scenario = {
  id: 'station', icon: 'station', title: 'Am Bahnhof', goal: 'Eine Zugfahrt planen', length: 4,
  turns: {
    start: {
      phrase: 'Buongiorno! Dove va oggi?', meaning: 'Guten Tag! Wohin fahren Sie heute?',
      task: 'Fahr nach Rom oder Florenz.',
      hint: 'Bei Städten sagst du „a“: „a Roma“ oder „a Firenze“. „Vado“ bedeutet „ich fahre“.',
      options: [
        say('rome', 'Vado a Roma.', 'Ich fahre nach Rom.', 'rome',
          'A Roma', 'Roma', 'Per Roma', 'Vorrei andare a Roma', 'Un biglietto per Roma'),
        say('florence', 'A Firenze, grazie.', 'Nach Florenz, danke.', 'florence',
          'Vado a Firenze', 'Firenze', 'Per Firenze', 'Vorrei andare a Firenze', 'Un biglietto per Firenze'),
        retry('Vengo da Roma.', 'Ich komme aus Rom.', '„Da“ gibt an, woher du kommst. Sag Pino dein Ziel.'),
      ],
    },
    rome: {
      phrase: 'Per Roma vuole il treno diretto o quello con un cambio?', meaning: 'Möchten Sie nach Rom direkt fahren oder einmal umsteigen?',
      task: 'Wähle den direkten Zug oder den mit Umstieg.',
      hint: '„Diretto“ heißt „direkt“. „Con un cambio“ bedeutet „mit einem Umstieg“.',
      options: [
        retry('Vorrei cambiare il biglietto.', 'Ich möchte die Fahrkarte umtauschen.', 'Das wäre ein Umtausch. Pino fragt, ob du umsteigen willst.'),
        say('direct', 'Il diretto, grazie.', 'Den direkten, danke.', 'direct',
          'Diretto', 'Il treno diretto', 'Senza cambio', 'Vorrei il diretto', 'Quello diretto'),
        say('change', 'Quello con un cambio.', 'Den mit einem Umstieg.', 'change', 'Con un cambio', 'Il treno con un cambio'),
      ],
    },
    florence: {
      phrase: 'Per Firenze c’è un treno alle otto e uno alle dieci. Quale prende?',
      meaning: 'Nach Florenz fährt ein Zug um acht und einer um zehn. Welchen nehmen Sie?',
      task: 'Nimm den Zug um acht oder um zehn.',
      hint: '„Alle otto“ heißt „um acht“. „Quello delle dieci“ ist „der um zehn“.',
      options: [
        say('eight', 'Quello delle otto.', 'Den um acht.', 'eight', 'Alle otto', 'Alle 8', 'Quello delle 8', 'Il treno delle otto'),
        retry('Sono le dieci.', 'Es ist zehn Uhr.', 'Das ist die aktuelle Uhrzeit. Mit „alle“ sagst du, wann du fahren willst.'),
        say('ten', 'Alle dieci, grazie.', 'Um zehn, danke.', 'ten', 'Alle 10', 'Quello delle dieci', 'Quello delle 10', 'Il treno delle dieci'),
      ],
    },
    direct: tickets('Bene, il diretto per Roma.', 'Gut, der direkte Zug nach Rom.'),
    change: tickets('Si cambia a Bologna.', 'Sie steigen in Bologna um.'),
    eight: tickets('Firenze alle otto.', 'Florenz um acht.'),
    ten: tickets('Firenze alle dieci.', 'Florenz um zehn.'),
    one: atStation('Ecco il suo biglietto.', 'Hier ist Ihre Fahrkarte.'),
    two: atStation('Ecco i suoi biglietti.', 'Hier sind Ihre Fahrkarten.'),
  },
}

function breakfast(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} La colazione è inclusa.`, meaning: `${meaning} Das Frühstück ist inklusive.`,
    task: 'Frag, wann oder wo es Frühstück gibt.',
    hint: '„A che ora“ fragt nach der Uhrzeit, „dove“ nach dem Ort. „Si fa colazione“ heißt „man frühstückt“.',
    options: [
      say('time', 'A che ora si fa colazione?', 'Um wie viel Uhr frühstückt man?', 'time',
        'A che ora', 'Quando', 'A che ora è la colazione', 'Quando si fa colazione', 'Quando è la colazione', 'A che ora inizia la colazione'),
      retry('Quanto costa la colazione?', 'Was kostet das Frühstück?', 'Es ist schon im Preis enthalten. Frag nach der Uhrzeit oder dem Ort.'),
      say('place', 'Dove si fa colazione?', 'Wo frühstückt man?', 'place',
        'Dove', 'Dov’è la sala colazioni', 'Dove posso fare colazione', 'Dov’è la colazione', 'Dove faccio colazione'),
    ],
  }
}

function key(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} Ecco la chiave della camera dodici.`, meaning: `${meaning} Hier ist der Schlüssel für Zimmer zwölf.`,
    task: 'Bedank dich oder frag nach dem Aufzug.',
    hint: '„Grazie mille“ heißt „Vielen Dank“. Der Aufzug heißt „l’ascensore“, und „Wo ist …?“ heißt „Dov’è …?“.',
    options: [
      say('thanks', 'Grazie mille!', 'Vielen Dank!',
        { phrase: 'Prego, buon soggiorno!', meaning: 'Gern geschehen, einen schönen Aufenthalt!' },
        'Grazie', 'La ringrazio', 'Grazie buonanotte', 'Grazie buona serata'),
      say('lift', 'Dov’è l’ascensore?', 'Wo ist der Aufzug?',
        { phrase: 'In fondo a destra. Buon soggiorno!', meaning: 'Ganz hinten rechts. Einen schönen Aufenthalt!' },
        'Dove è l’ascensore', 'Dove si trova l’ascensore', 'Grazie dov’è l’ascensore', 'C’è un ascensore'),
      retry('Dov’è la chiave?', 'Wo ist der Schlüssel?', 'Die „chiave“ hast du gerade bekommen. Du kannst dich jetzt bedanken.'),
    ],
  }
}

const hotel: Scenario = {
  id: 'hotel', icon: 'hotel', title: 'Im Hotel', goal: 'Einchecken und nachfragen', length: 4,
  turns: {
    start: {
      phrase: 'Buonasera! Ha una prenotazione?', meaning: 'Guten Abend! Haben Sie eine Reservierung?',
      task: 'Sag, dass du auf den Namen Rossi reserviert hast, oder frag nach einem freien Zimmer.',
      hint: '„A nome di Rossi“ bedeutet „auf den Namen Rossi“. „Avete una camera libera?“ fragt nach einem freien Zimmer.',
      options: [
        say('booked', 'Sì, a nome di Rossi.', 'Ja, auf den Namen Rossi.', 'nights',
          'A nome di Rossi', 'A nome Rossi', 'Sì a nome Rossi', 'Ho una prenotazione a nome di Rossi',
          'Ho una prenotazione a nome Rossi', 'Sì, ho una prenotazione a nome Rossi', 'Ho prenotato a nome di Rossi',
          'Ho prenotato a nome Rossi', 'Sì sono Rossi'),
        retry('Sì, ho un biglietto.', 'Ja, ich habe eine Fahrkarte.', 'Ein „biglietto“ ist ein Ticket. Im Hotel brauchst du eine „prenotazione“.'),
        say('walkIn', 'No, avete una camera libera?', 'Nein, haben Sie ein Zimmer frei?', 'room',
          'Avete una camera libera', 'Ha una camera libera', 'No ha una camera libera', 'C’è una camera libera', 'No c’è una camera libera',
          'Avete camere libere', 'No, avete camere libere', 'Vorrei una camera', 'No, vorrei una camera'),
      ],
    },
    nights: {
      phrase: 'Rossi, ecco! Per due notti, giusto?', meaning: 'Rossi, hier ist es! Für zwei Nächte, richtig?',
      task: 'Bestätige zwei Nächte oder korrigiere auf drei.',
      hint: '„Esatto“ heißt „genau“. Für drei Nächte sagst du „per tre notti“.',
      options: [
        retry('Per tre persone.', 'Für drei Personen.', '„Persone“ sind Gäste. Pino fragt, wie viele Nächte du bleibst.'),
        say('two', 'Sì, esatto.', 'Ja, genau.', 'two',
          'Sì', 'Esatto', 'Giusto', 'Sì, giusto', 'Due notti', 'Per due notti', 'Sì per due notti', 'Sì due notti'),
        say('three', 'No, per tre notti.', 'Nein, für drei Nächte.', 'three', 'Tre notti', 'Per tre notti', 'No tre notti', 'Per 3 notti'),
      ],
    },
    room: {
      phrase: 'Sì! Preferisce una singola o una doppia?', meaning: 'Ja! Möchten Sie lieber ein Einzel- oder ein Doppelzimmer?',
      task: 'Wähle ein Einzel- oder ein Doppelzimmer.',
      hint: '„Una singola“ ist ein Einzelzimmer, „una doppia“ ein Doppelzimmer.',
      options: [
        say('single', 'Una singola, grazie.', 'Ein Einzelzimmer, danke.', 'single',
          'Una camera singola', 'Camera singola', 'Vorrei una singola', 'Vorrei una camera singola', 'Singola'),
        retry('Due camere, per favore.', 'Zwei Zimmer, bitte.', 'Zwei Zimmer sind mehr als ein Doppelzimmer. „Una doppia“ ist ein Zimmer für zwei.'),
        say('double', 'Una camera doppia.', 'Ein Doppelzimmer.', 'double',
          'Una doppia', 'Camera doppia', 'Vorrei una doppia', 'Vorrei una camera doppia', 'Doppia'),
      ],
    },
    two: breakfast('Bene, due notti.', 'Gut, zwei Nächte.'),
    three: breakfast('Va bene, aggiungo una notte.', 'Gut, ich füge eine Nacht hinzu.'),
    single: breakfast('La singola costa sessanta euro.', 'Das Einzelzimmer kostet sechzig Euro.'),
    double: breakfast('La doppia costa novanta euro.', 'Das Doppelzimmer kostet neunzig Euro.'),
    time: key('Dalle sette alle dieci.', 'Von sieben bis zehn Uhr.'),
    place: key('Nella sala al piano terra.', 'Im Frühstücksraum im Erdgeschoss.'),
  },
}

function route(phrase: string, meaning: string): Turn {
  return {
    phrase, meaning,
    task: 'Frag nach der Gehzeit oder nach einem Bus.',
    hint: '„Quanto ci vuole?“ heißt „Wie lange dauert es?“. „C’è …?“ fragt, ob es etwas gibt.',
    options: [
      say('walk', 'Quanto ci vuole a piedi?', 'Wie lange dauert es zu Fuß?', 'walk',
        'Quanto ci vuole', 'Quanto tempo ci vuole', 'Quanto tempo ci vuole a piedi', 'Quanto ci metto a piedi', 'Quanto dista a piedi',
        'È lontano', 'È lontano a piedi', 'Quanto è lontano'),
      say('bus', 'C’è un autobus?', 'Gibt es einen Bus?', 'bus',
        'C’è un bus', 'Posso prendere l’autobus', 'C’è un autobus per arrivare lì', 'Passa un autobus'),
      retry('Quanto costa?', 'Wie viel kostet das?', '„Costa“ fragt nach einem Preis. Frag nach der Dauer oder einem Verkehrsmittel.'),
    ],
  }
}

function accompany(phrase: string, meaning: string, goodbye: Pair): Turn {
  return {
    phrase, meaning,
    task: 'Nimm Pinos Hilfe an oder lehne freundlich ab.',
    hint: '„Volentieri“ heißt „gern“. Mit „no, grazie“ lehnst du höflich ab.',
    options: [
      retry('Ti accompagno io!', 'Ich begleite dich!', 'Damit bietest du selbst Hilfe an. Pino möchte dich begleiten.'),
      say('yes', 'Sì, volentieri!', 'Ja, gern!',
        { phrase: 'Allora andiamo insieme!', meaning: 'Dann gehen wir zusammen!' },
        'Sì', 'Volentieri', 'Sì grazie mille', 'Certo', 'Va bene'),
      say('no', 'No, grazie.', 'Nein, danke.', goodbye, 'No grazie mille', 'No non serve', 'No grazie non serve'),
    ],
  }
}

const directions: Scenario = {
  id: 'directions', icon: 'directions', title: 'In der Stadt', goal: 'Nach dem Weg fragen', length: 4,
  turns: {
    start: {
      phrase: 'Ciao! Ti serve una mano?', meaning: 'Hallo! Brauchst du Hilfe?',
      task: 'Frag nach dem Weg zum Museum oder zum Platz.',
      hint: '„Come arrivo …?“ heißt „Wie komme ich …?“. Sag „al museo“ oder „alla piazza“.',
      options: [
        say('museum', 'Come arrivo al museo?', 'Wie komme ich zum Museum?', 'museum',
          'Dov’è il museo', 'Dove si trova il museo', 'Cerco il museo', 'Sì, cerco il museo', 'Vorrei andare al museo',
          'Come posso arrivare al museo', 'Come si arriva al museo', 'Per il museo'),
        retry('Vengo dal museo.', 'Ich komme vom Museum.', '„Dal museo“ heißt „vom Museum“. Du suchst aber den Weg dorthin.'),
        say('square', 'Dov’è la piazza?', 'Wo ist der Platz?', 'square',
          'Come arrivo alla piazza', 'Dove si trova la piazza', 'Cerco la piazza', 'Sì, cerco la piazza', 'Vorrei andare in piazza',
          'Come arrivo in piazza', 'Come si arriva alla piazza', 'Come si arriva in piazza', 'Per la piazza'),
      ],
    },
    museum: {
      phrase: 'Per il museo, gira a destra dopo il ponte.', meaning: 'Zum Museum biegst du nach der Brücke rechts ab.',
      task: 'Wiederhole die richtige Richtung oder bitte um Wiederholung.',
      hint: '„A destra“ heißt „nach rechts“. Mit „Puoi ripetere?“ bittest du Pino, es noch einmal zu sagen.',
      options: [
        retry('A sinistra, giusto?', 'Nach links, richtig?', '„Sinistra“ ist links. Nach der Brücke musst du rechts abbiegen.'),
        say('right', 'A destra, giusto?', 'Nach rechts, richtig?', 'right', 'A destra', 'Giro a destra', 'Dopo il ponte a destra'),
        say('repeat', 'Puoi ripetere?', 'Kannst du das wiederholen?', 'bridge',
          'Ripeti', 'Puoi ripeterlo', 'Come', 'Scusa puoi ripetere', 'Può ripetere'),
      ],
    },
    square: {
      phrase: 'Per la piazza, gira a sinistra dopo la farmacia.', meaning: 'Zum Platz biegst du nach der Apotheke links ab.',
      task: 'Wiederhole die richtige Richtung oder bitte um Wiederholung.',
      hint: '„A sinistra“ heißt „nach links“. „Puoi ripetere?“ bedeutet „Kannst du das wiederholen?“',
      options: [
        say('repeat', 'Puoi ripetere, per favore?', 'Kannst du das bitte wiederholen?', 'pharmacy',
          'Ripeti', 'Puoi ripeterlo', 'Come', 'Scusa puoi ripetere', 'Può ripetere'),
        retry('A destra, giusto?', 'Nach rechts, richtig?', '„Destra“ ist rechts. Nach der Apotheke geht es links weiter.'),
        say('left', 'A sinistra, giusto?', 'Nach links, richtig?', 'left', 'A sinistra', 'Giro a sinistra', 'Dopo la farmacia a sinistra'),
      ],
    },
    right: route('Esatto! Il museo è sulla destra.', 'Genau! Das Museum ist auf der rechten Seite.'),
    bridge: route('Certo! Prima il ponte, poi a destra.', 'Klar! Erst die Brücke, dann nach rechts.'),
    left: route('Sì! La piazza è sulla sinistra.', 'Ja! Der Platz ist auf der linken Seite.'),
    pharmacy: route('Certo! Dopo la farmacia, a sinistra.', 'Klar! Nach der Apotheke nach links.'),
    walk: accompany('Dieci minuti a piedi. Ti accompagno?', 'Zehn Minuten zu Fuß. Soll ich dich begleiten?',
      { phrase: 'Va bene, buona passeggiata!', meaning: 'Alles klar, viel Spaß beim Spaziergang!' }),
    bus: accompany('Sì, il numero tre. Ti accompagno alla fermata?', 'Ja, die Linie drei. Soll ich dich zur Haltestelle begleiten?',
      { phrase: 'Va bene, buona giornata!', meaning: 'Alles klar, einen schönen Tag!' }),
  },
}

function meetingTime(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} Ci vediamo alle cinque o alle sei?`, meaning: `${meaning} Treffen wir uns um fünf oder um sechs?`,
    task: 'Schlag fünf oder sechs Uhr vor.',
    hint: '„Alle“ steht vor der Uhrzeit. Fünf heißt „cinque“, sechs heißt „sei“.',
    options: [
      say('five', 'Alle cinque va bene.', 'Um fünf passt es.', 'five', 'Alle cinque', 'Alle 5', 'Alle 5 va bene', 'Ci vediamo alle cinque'),
      retry('Tra sei ore.', 'In sechs Stunden.', '„Tra sei ore“ gibt die Wartezeit an. „Alle sei“ bedeutet um sechs Uhr.'),
      say('six', 'Alle sei!', 'Um sechs!', 'six', 'Alle 6', 'Alle sei va bene', 'Alle 6 va bene', 'Ci vediamo alle sei'),
    ],
  }
}

function meetingPlace(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} Dove ci incontriamo?`, meaning: `${meaning} Wo treffen wir uns?`,
    task: 'Triff Pino an der Bushaltestelle oder vor deinem Haus.',
    hint: 'Haltestelle heißt „fermata“. „Davanti a casa mia“ bedeutet „vor meinem Haus“.',
    options: [
      say('stop', 'Alla fermata dell’autobus.', 'An der Bushaltestelle.',
        { phrase: 'Perfetto! Ti aspetto alla fermata. A dopo!', meaning: 'Perfekt! Ich warte an der Haltestelle auf dich. Bis später!' },
        'Alla fermata', 'Alla fermata del bus', 'Ci vediamo alla fermata', 'Ci vediamo alla fermata dell’autobus'),
      say('home', 'Davanti a casa mia.', 'Vor meinem Haus.',
        { phrase: 'Allora passo da te. A dopo!', meaning: 'Dann komme ich bei dir vorbei. Bis später!' },
        'Ci vediamo davanti a casa mia', 'Davanti a casa mia va bene', 'Da me', 'A casa mia'),
      retry('Torno a casa.', 'Ich gehe nach Hause.', 'Du sagst nur, wohin du gehst. Nenne Pino einen Treffpunkt.'),
    ],
  }
}

const plans: Scenario = {
  id: 'plans', icon: 'plans', title: 'Mit Pino verabreden', goal: 'Einen Nachmittag planen', length: 4,
  turns: {
    start: {
      phrase: 'Ciao! Che facciamo oggi pomeriggio?', meaning: 'Hallo! Was machen wir heute Nachmittag?',
      task: 'Schlag vor, ins Kino oder in den Park zu gehen.',
      hint: 'Mit „Andiamo …?“ schlägst du etwas vor. Ergänze „al cinema“ oder „al parco“.',
      options: [
        retry('Sono al cinema.', 'Ich bin im Kino.', 'Damit sagst du, wo du gerade bist. „Andiamo …?“ ist ein Vorschlag.'),
        say('cinema', 'Andiamo al cinema?', 'Gehen wir ins Kino?', 'cinema',
          'Al cinema', 'Ti va di andare al cinema', 'Possiamo andare al cinema', 'Vuoi andare al cinema'),
        say('park', 'Andiamo al parco?', 'Gehen wir in den Park?', 'park',
          'Al parco', 'Ti va di andare al parco', 'Possiamo andare al parco', 'Vuoi andare al parco'),
      ],
    },
    cinema: {
      phrase: 'Ottima idea! Preferisci una commedia o un film d’azione?', meaning: 'Gute Idee! Lieber eine Komödie oder einen Actionfilm?',
      task: 'Such eine Komödie oder einen Actionfilm aus.',
      hint: '„Preferisco“ heißt „Ich hätte lieber“. Ergänze die Filmart aus Pinos Frage.',
      options: [
        say('comedy', 'Preferisco una commedia.', 'Ich hätte lieber eine Komödie.', 'comedy',
          'Una commedia', 'Commedia', 'Una commedia va bene'),
        say('action', 'Un film d’azione!', 'Einen Actionfilm!', 'action',
          'Film d’azione', 'Preferisco un film d’azione', 'Un film d’azione va bene'),
        retry('È un cinema.', 'Das ist ein Kino.', '„Cinema“ ist der Ort. Pino fragt nach der Art des Films.'),
      ],
    },
    park: {
      phrase: 'Volentieri! Porto il pallone o le carte?', meaning: 'Gern! Soll ich den Ball oder die Spielkarten mitbringen?',
      task: 'Bitte Pino, den Ball oder die Karten mitzubringen.',
      hint: '„Porta …“ heißt „Bring … mit“. „Il pallone“ ist der Ball, „le carte“ sind die Karten.',
      options: [
        say('ball', 'Porta il pallone!', 'Bring den Ball mit!', 'ball', 'Il pallone', 'Puoi portare il pallone'),
        retry('Porto il pallone.', 'Ich bringe den Ball mit.', '„Porto“ heißt „ich bringe“. Mit „porta“ bittest du Pino darum.'),
        say('cards', 'Le carte, per favore.', 'Die Karten, bitte.', 'cards', 'Porta le carte', 'Puoi portare le carte'),
      ],
    },
    comedy: meetingTime('Allora una commedia!', 'Dann eine Komödie!'),
    action: meetingTime('Adoro i film d’azione!', 'Ich liebe Actionfilme!'),
    ball: meetingTime('Prendo il pallone!', 'Ich hole den Ball!'),
    cards: meetingTime('Ho le carte nello zaino!', 'Die Karten sind in meinem Rucksack!'),
    five: meetingPlace('Va bene, alle cinque!', 'Gut, um fünf!'),
    six: meetingPlace('D’accordo, alle sei!', 'Abgemacht, um sechs!'),
  },
}

export const talks: Scenario[] = [cafe, market, station, hotel, directions, plans]
