import { retry, say } from '../author'
import type { Scenario, Turn } from '../types'

function payment(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} Mit Karte oder bar?`, meaning: `${meaning} Con la carta o in contanti?`,
    task: 'Di’ se paghi con la carta o in contanti.',
    hint: '«Mit Karte» vuol dire «con la carta», «bar» vuol dire «in contanti».',
    options: [
      retry('Zusammen, bitte.', 'Insieme, per favore.', '«Zusammen» risponde alla domanda «Zusammen oder getrennt?». Qui Pino vuole sapere come paghi.'),
      say('card', 'Mit Karte, bitte.', 'Con la carta, per favore.',
        { phrase: 'Danke! Schönen Tag noch!', meaning: 'Grazie! Buona giornata!' },
        'Karte', 'Ich zahle mit Karte', 'Mit der Karte', 'Mit EC-Karte', 'Kartenzahlung'),
      say('cash', 'Bar, bitte.', 'In contanti, per favore.',
        { phrase: 'Danke! Hier ist Ihr Wechselgeld. Schönen Tag noch!', meaning: 'Grazie! Ecco il suo resto. Buona giornata!' },
        'Bar', 'Ich zahle bar', 'In bar', 'Mit Bargeld'),
    ],
  }
}

export const cafe: Scenario = {
  id: 'cafe', icon: 'cafe', title: 'Al caffè', goal: 'Ordinare qualcosa e pagare', length: 3,
  turns: {
    start: {
      phrase: 'Guten Tag! Was darf es sein?', meaning: 'Buongiorno! Cosa desidera?',
      task: 'Ordina un caffè o un pretzel.',
      hint: '«Ich hätte gern …» vuol dire «Vorrei …». Aggiungi «einen Kaffee» o «eine Brezel».',
      options: [
        say('coffee', 'Ich hätte gern einen Kaffee.', 'Vorrei un caffè.', 'milk',
          'Einen Kaffee', 'Ein Kaffee', 'Kaffee', 'Ich möchte einen Kaffee', 'Ich nehme einen Kaffee', 'Ich hätte gerne einen Kaffee',
          'Ich möchte gern einen Kaffee', 'Ich möchte gerne einen Kaffee'),
        retry('Ich möchte zahlen.', 'Vorrei pagare.', 'Così chiedi il conto. Prima ordina qualcosa!'),
        say('pretzel', 'Eine Brezel, bitte.', 'Un pretzel, per favore.', 'here',
          'Brezel', 'Ich hätte gern eine Brezel', 'Ich möchte eine Brezel', 'Ich nehme eine Brezel', 'Ich hätte gerne eine Brezel', 'Eine Breze', 'Eine Brezn'),
      ],
    },
    milk: {
      phrase: 'Gern! Mit Milch und Zucker?', meaning: 'Certo! Con latte e zucchero?',
      task: 'Di’ se vuoi il caffè con latte o nero.',
      hint: '«Mit Milch» vuol dire «con latte». «Schwarz» vuol dire «nero», senza latte né zucchero.',
      options: [
        say('withMilk', 'Mit Milch, bitte.', 'Con latte, per favore.', 'payMilk',
          'Nur mit Milch', 'Mit Milch ohne Zucker', 'Nur Milch', 'Milch', 'Ja', 'Ja gern', 'Mit Milch und Zucker', 'Ja mit Milch'),
        say('black', 'Schwarz, bitte.', 'Nero, per favore.', 'payBlack',
          'Schwarz', 'Ohne Milch und Zucker', 'Ohne alles', 'Ohne Milch ohne Zucker', 'Nein', 'Ohne Milch', 'Nein schwarz'),
        retry('Mit Kohlensäure, bitte.', 'Frizzante, per favore.', '«Mit Kohlensäure» si dice dell’acqua frizzante. Qui si parla di latte e zucchero.'),
      ],
    },
    here: {
      phrase: 'Gern! Für hier oder zum Mitnehmen?', meaning: 'Certo! Per qui o da portare via?',
      task: 'Di’ se mangi il pretzel qui o lo porti via.',
      hint: '«Für hier» vuol dire «per qui». «Zum Mitnehmen» vuol dire «da portare via».',
      options: [
        retry('Mit Milch, bitte.', 'Con latte, per favore.', 'Il latte va nel caffè, non nel pretzel! Di’ se resti o lo porti via.'),
        say('here', 'Für hier, bitte.', 'Per qui, per favore.', 'payHere',
          'Für hier', 'Hier', 'Ich esse hier', 'Zum Hieressen', 'Zum hier Essen'),
        say('away', 'Zum Mitnehmen, bitte.', 'Da portare via, per favore.', 'payAway',
          'Zum Mitnehmen', 'Mitnehmen', 'Ich nehme sie mit', 'Ich nehme die Brezel mit'),
      ],
    },
    payMilk: payment('Bitte schön, ein Kaffee mit Milch. Das macht drei Euro.', 'Ecco a lei, un caffè con latte. Sono tre euro.'),
    payBlack: payment('Bitte schön, ein schwarzer Kaffee. Das macht zwei Euro fünfzig.', 'Ecco a lei, un caffè nero. Sono due euro e cinquanta.'),
    payHere: payment('Hier ist Ihre Brezel. Das macht zwei Euro.', 'Ecco il suo pretzel. Sono due euro.'),
    payAway: payment('Hier ist Ihre Brezel in der Tüte. Das macht zwei Euro.', 'Ecco il suo pretzel nel sacchetto. Sono due euro.'),
  },
}

function atStall(phrase: string, meaning: string, price: string, prezzo: string): Turn {
  return {
    phrase: `${phrase} Sonst noch etwas?`, meaning: `${meaning} Altro?`,
    task: 'Chiedi il prezzo o un sacchetto.',
    hint: '«Was kostet das?» chiede il prezzo. «Eine Tüte» è un sacchetto.',
    options: [
      say('price', 'Was kostet das?', 'Quanto costa?',
        { phrase: `Das macht ${price} Euro. Schönen Tag noch!`, meaning: `Sono ${prezzo} euro. Buona giornata!` },
        'Was macht das', 'Wie viel kostet das', 'Was kostet das zusammen', 'Wie viel macht das',
        'Nein danke was kostet das', 'Das ist alles was kostet das'),
      retry('Wie viel wiegt das?', 'Quanto pesa?', '«Wiegen» vuol dire «pesare». Per il prezzo chiedi «Was kostet das?».'),
      say('bag', 'Haben Sie eine Tüte?', 'Ha un sacchetto?',
        { phrase: `Natürlich, hier ist eine Tüte. Das macht ${price} Euro. Schönen Tag noch!`, meaning: `Certo, ecco un sacchetto. Sono ${prezzo} euro. Buona giornata!` },
        'Eine Tüte', 'Kann ich eine Tüte haben', 'Ich hätte gern eine Tüte', 'Ich brauche eine Tüte', 'Nein danke haben Sie eine Tüte'),
    ],
  }
}

const market: Scenario = {
  id: 'market', icon: 'market', title: 'Al mercato', goal: 'Comprare frutta e verdura', length: 3,
  turns: {
    start: {
      phrase: 'Guten Morgen! Heute habe ich Erdbeeren und Spargel. Was möchten Sie?',
      meaning: 'Buongiorno! Oggi ho fragole e asparagi. Cosa desidera?',
      task: 'Compra fragole o asparagi.',
      hint: 'Le fragole sono «Erdbeeren», gli asparagi «Spargel». «Ich hätte gern …» va sempre bene.',
      options: [
        retry('Ein Kilo, bitte.', 'Un chilo, per favore.', 'La quantità va bene, ma prima di’ che cosa vuoi: fragole o asparagi?'),
        say('berries', 'Ich hätte gern Erdbeeren.', 'Vorrei delle fragole.', 'berries',
          'Erdbeeren', 'Die Erdbeeren', 'Ich nehme Erdbeeren', 'Ich nehme die Erdbeeren', 'Ich möchte Erdbeeren', 'Ich hätte gerne Erdbeeren'),
        say('asparagus', 'Spargel, bitte.', 'Asparagi, per favore.', 'asparagus',
          'Den Spargel', 'Ich hätte gern Spargel', 'Ich nehme Spargel', 'Ich nehme den Spargel', 'Ich möchte Spargel', 'Ich hätte gerne Spargel'),
      ],
    },
    berries: {
      phrase: 'Die Erdbeeren sind ganz frisch! Wie viel möchten Sie?', meaning: 'Le fragole sono freschissime! Quante ne vuole?',
      task: 'Prendi mezzo chilo o un chilo di fragole.',
      hint: '«Ein halbes Kilo» è mezzo chilo, «ein Kilo» è un chilo.',
      options: [
        say('half', 'Ein halbes Kilo, bitte.', 'Mezzo chilo, per favore.', 'halfKilo',
          'Ein halbes Kilo Erdbeeren', 'Ein Pfund', '500 Gramm', 'Fünfhundert Gramm'),
        say('kilo', 'Ein Kilo Erdbeeren.', 'Un chilo di fragole.', 'oneKilo', 'Ein Kilo', '1 Kilo', 'Ein ganzes Kilo'),
        retry('Fünf Euro.', 'Cinque euro.', 'Questo è un prezzo. Pino ti chiede la quantità.'),
      ],
    },
    asparagus: {
      phrase: 'Weißen oder grünen Spargel?', meaning: 'Asparagi bianchi o verdi?',
      task: 'Scegli gli asparagi bianchi o quelli verdi.',
      hint: '«Weiß» vuol dire «bianco», «grün» vuol dire «verde».',
      options: [
        say('white', 'Weißen Spargel, bitte.', 'Asparagi bianchi, per favore.', 'white',
          'Weißen', 'Weißer', 'Weiß', 'Den weißen', 'Weißer Spargel', 'Den weißen Spargel'),
        retry('Ein Kilo, bitte.', 'Un chilo, per favore.', 'Prima scegli il colore: «weiß» (bianco) o «grün» (verde).'),
        say('green', 'Grünen, bitte.', 'Verdi, per favore.', 'green',
          'Grün', 'Grüner', 'Den grünen', 'Grünen Spargel', 'Grüner Spargel', 'Den grünen Spargel'),
      ],
    },
    halfKilo: atStall('Bitte schön, ein halbes Kilo Erdbeeren.', 'Ecco a lei, mezzo chilo di fragole.', 'drei', 'tre'),
    oneKilo: atStall('Bitte schön, ein Kilo Erdbeeren.', 'Ecco a lei, un chilo di fragole.', 'sechs', 'sei'),
    white: atStall('Der weiße Spargel ist heute besonders gut.', 'Gli asparagi bianchi oggi sono buonissimi.', 'acht', 'otto'),
    green: atStall('Der grüne Spargel kommt direkt vom Feld.', 'Gli asparagi verdi arrivano direttamente dal campo.', 'fünf', 'cinque'),
  },
}

function tickets(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} Wie viele Fahrkarten brauchen Sie?`, meaning: `${meaning} Quanti biglietti le servono?`,
    task: 'Compra uno o due biglietti.',
    hint: '«Eine» è un biglietto solo. Per due di’ «zwei Fahrkarten».',
    options: [
      say('one', 'Eine, bitte.', 'Uno, per favore.', 'one', 'Eine Fahrkarte', '1', 'Nur eine', 'Eine für mich', 'Einmal'),
      retry('Um zwei Uhr.', 'Alle due.', '«Um zwei Uhr» è un orario. Per il numero di biglietti basta «zwei».'),
      say('two', 'Zwei Fahrkarten, bitte.', 'Due biglietti, per favore.', 'two', 'Zwei', 'Zweimal', 'Für zwei Personen'),
    ],
  }
}

function atPlatform(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} Haben Sie noch eine Frage?`, meaning: `${meaning} Ha ancora una domanda?`,
    task: 'Chiedi da quale binario parte il treno o dove trovi un caffè.',
    hint: '«Von welchem Gleis …?» vuol dire «Da quale binario …?». Il bar si dice «das Café».',
    options: [
      retry('Wo kommt der Zug an?', 'Dove arriva il treno?', 'Così chiedi dove arriva. Tu vuoi sapere da dove parte.'),
      say('track', 'Von welchem Gleis fährt der Zug ab?', 'Da quale binario parte il treno?',
        { phrase: 'Von Gleis sieben. Gute Reise!', meaning: 'Dal binario sette. Buon viaggio!' },
        'Von welchem Gleis', 'Welches Gleis', 'Von welchem Gleis fährt der Zug', 'Wo fährt der Zug ab', 'Auf welchem Gleis',
        'Auf welchem Gleis fährt der Zug ab', 'Welcher Bahnsteig'),
      say('cafe', 'Wo ist hier ein Café?', 'Dove c’è un bar qui?',
        { phrase: 'Gleich neben dem Reisezentrum. Gute Reise!', meaning: 'Proprio accanto alla biglietteria. Buon viaggio!' },
        'Wo ist ein Café', 'Wo ist das Café', 'Gibt es hier ein Café', 'Wo kann ich einen Kaffee trinken', 'Wo gibt es Kaffee'),
    ],
  }
}

const station: Scenario = {
  id: 'station', icon: 'station', title: 'In stazione', goal: 'Comprare un biglietto del treno', length: 4,
  turns: {
    start: {
      phrase: 'Guten Tag! Wohin möchten Sie fahren?', meaning: 'Buongiorno! Dove vuole andare?',
      task: 'Vai a Monaco o ad Amburgo.',
      hint: 'Con le città si usa «nach»: «nach München» o «nach Hamburg».',
      options: [
        say('munich', 'Nach München, bitte.', 'A Monaco, per favore.', 'munich',
          'München', 'Ich möchte nach München', 'Ich fahre nach München', 'Eine Fahrkarte nach München', 'Einmal nach München'),
        say('hamburg', 'Ich fahre nach Hamburg.', 'Vado ad Amburgo.', 'hamburg',
          'Nach Hamburg', 'Hamburg', 'Ich möchte nach Hamburg', 'Eine Fahrkarte nach Hamburg', 'Einmal nach Hamburg'),
        retry('Ich komme aus München.', 'Vengo da Monaco.', '«Aus» dice da dove vieni. Per la meta del viaggio usa «nach».'),
      ],
    },
    munich: {
      phrase: 'Nach München. Einfach oder hin und zurück?', meaning: 'Per Monaco. Solo andata o andata e ritorno?',
      task: 'Scegli solo andata o andata e ritorno.',
      hint: '«Einfach» è solo andata, «hin und zurück» è andata e ritorno.',
      options: [
        retry('Zweite Klasse, bitte.', 'Seconda classe, per favore.', 'Della classe si parla dopo. Adesso scegli tra «einfach» e «hin und zurück».'),
        say('single', 'Einfach, bitte.', 'Solo andata, per favore.', 'single', 'Nur hin', 'Nur einfach', 'Eine einfache Fahrt', 'Einfache Fahrt'),
        say('return', 'Hin und zurück.', 'Andata e ritorno.', 'return', 'Mit Rückfahrt', 'Hin- und Rückfahrt'),
      ],
    },
    hamburg: {
      phrase: 'Nach Hamburg fährt ein Zug um acht Uhr und einer um halb zehn. Welchen möchten Sie?',
      meaning: 'Per Amburgo c’è un treno alle otto e uno alle nove e mezza. Quale vuole?',
      task: 'Prendi il treno delle otto o quello delle nove e mezza.',
      hint: '«Um acht Uhr» sono le otto. Ricorda: «halb zehn» sono le 9:30.',
      options: [
        say('eight', 'Um acht Uhr, bitte.', 'Alle otto, per favore.', 'eight',
          'Um acht', 'Den um acht', 'Den Zug um acht', 'Acht Uhr'),
        retry('Um halb neun.', 'Alle otto e mezza.', 'Alle 8:30 non c’è nessun treno. Scegli le otto oppure «halb zehn», le 9:30.'),
        say('halfTen', 'Um halb zehn.', 'Alle nove e mezza.', 'halfTen', 'Den um halb zehn', 'Halb zehn', 'Um 9:30', 'Den Zug um halb zehn'),
      ],
    },
    single: tickets('Einfach nach München.', 'Solo andata per Monaco.'),
    return: tickets('Hin und zurück nach München.', 'Andata e ritorno per Monaco.'),
    eight: tickets('Der Zug um acht Uhr nach Hamburg.', 'Il treno delle otto per Amburgo.'),
    halfTen: tickets('Der Zug um halb zehn nach Hamburg.', 'Il treno delle nove e mezza per Amburgo.'),
    one: atPlatform('Hier ist Ihre Fahrkarte.', 'Ecco il suo biglietto.'),
    two: atPlatform('Hier sind Ihre Fahrkarten.', 'Ecco i suoi biglietti.'),
  },
}

function breakfast(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} Das Frühstück ist inklusive.`, meaning: `${meaning} La colazione è inclusa.`,
    task: 'Chiedi quando o dove si fa colazione.',
    hint: '«Wann» chiede l’ora, «wo» il luogo. «Das Frühstück» è la colazione.',
    options: [
      say('time', 'Wann gibt es Frühstück?', 'A che ora c’è la colazione?', 'time',
        'Wann ist das Frühstück', 'Um wie viel Uhr gibt es Frühstück', 'Ab wann gibt es Frühstück', 'Wann',
        'Um wie viel Uhr ist das Frühstück', 'Wann gibt es das Frühstück'),
      retry('Was kostet das Frühstück?', 'Quanto costa la colazione?', 'La colazione è già inclusa nel prezzo. Chiedi quando o dove si fa.'),
      say('place', 'Wo gibt es Frühstück?', 'Dove si fa colazione?', 'place',
        'Wo ist das Frühstück', 'Wo', 'Wo ist der Frühstücksraum', 'Wo gibt es das Frühstück', 'Wo kann ich frühstücken'),
    ],
  }
}

function key(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} Hier ist Ihr Schlüssel für Zimmer zwölf.`, meaning: `${meaning} Ecco la sua chiave della camera dodici.`,
    task: 'Ringrazia oppure chiedi dov’è l’ascensore.',
    hint: '«Vielen Dank!» vuol dire «Grazie mille!». L’ascensore è «der Aufzug»: chiedi «Wo ist …?».',
    options: [
      say('thanks', 'Vielen Dank!', 'Grazie mille!',
        { phrase: 'Gern geschehen! Einen schönen Aufenthalt!', meaning: 'Prego! Buon soggiorno!' },
        'Danke', 'Danke schön', 'Dankeschön', 'Danke sehr', 'Herzlichen Dank'),
      say('lift', 'Wo ist der Aufzug?', 'Dov’è l’ascensore?',
        { phrase: 'Gleich hier links. Einen schönen Aufenthalt!', meaning: 'Qui subito a sinistra. Buon soggiorno!' },
        'Wo ist hier der Aufzug', 'Gibt es einen Aufzug', 'Wo ist der Lift', 'Wo ist der Fahrstuhl', 'Danke wo ist der Aufzug', 'Vielen Dank wo ist der Aufzug'),
      retry('Wo ist der Schlüssel?', 'Dov’è la chiave?', 'La chiave te l’hanno appena data! Puoi ringraziare o chiedere dell’ascensore.'),
    ],
  }
}

const hotel: Scenario = {
  id: 'hotel', icon: 'hotel', title: 'In albergo', goal: 'Fare il check-in e chiedere informazioni', length: 4,
  turns: {
    start: {
      phrase: 'Guten Abend! Willkommen im Hotel Alpenblick. Haben Sie reserviert?',
      meaning: 'Buonasera! Benvenuti all’hotel Alpenblick. Ha prenotato?',
      task: 'Di’ che hai prenotato a nome Rossi oppure chiedi una camera libera.',
      hint: '«Ja, auf den Namen Rossi» conferma la prenotazione. «Haben Sie ein Zimmer frei?» chiede una camera libera.',
      options: [
        say('booked', 'Ja, auf den Namen Rossi.', 'Sì, a nome Rossi.', 'nights',
          'Auf den Namen Rossi', 'Ja auf Rossi', 'Ja ich heiße Rossi', 'Ich habe eine Reservierung auf den Namen Rossi',
          'Ja Rossi', 'Ja mein Name ist Rossi', 'Ich habe auf den Namen Rossi reserviert', 'Ja ich habe auf den Namen Rossi reserviert'),
        retry('Ja, ich habe eine Fahrkarte.', 'Sì, ho un biglietto.', '«Die Fahrkarte» è il biglietto del treno. In albergo conta la prenotazione: «die Reservierung».'),
        say('walkIn', 'Nein. Haben Sie ein Zimmer frei?', 'No. Ha una camera libera?', 'room',
          'Haben Sie ein Zimmer frei', 'Haben Sie noch ein Zimmer frei', 'Nein haben Sie noch ein Zimmer frei',
          'Ist noch ein Zimmer frei', 'Nein ich brauche ein Zimmer', 'Ich brauche ein Zimmer', 'Gibt es ein freies Zimmer'),
      ],
    },
    nights: {
      phrase: 'Rossi, ja, hier ist die Reservierung. Für zwei Nächte, richtig?', meaning: 'Rossi, sì, ecco la prenotazione. Per due notti, giusto?',
      task: 'Conferma le due notti oppure correggi: sono tre.',
      hint: '«Ja, genau» vuol dire «sì, esatto». Per tre notti di’ «Nein, für drei Nächte».',
      options: [
        retry('Für drei Personen.', 'Per tre persone.', '«Personen» sono gli ospiti. Ti chiedono per quante notti resti.'),
        say('two', 'Ja, genau.', 'Sì, esatto.', 'two',
          'Ja', 'Genau', 'Richtig', 'Ja richtig', 'Zwei Nächte', 'Für zwei Nächte', 'Ja für zwei Nächte', 'Ja zwei Nächte', 'Stimmt', 'Ja stimmt'),
        say('three', 'Nein, für drei Nächte.', 'No, per tre notti.', 'three',
          'Drei Nächte', 'Für drei Nächte', 'Nein drei Nächte', 'Nein drei'),
      ],
    },
    room: {
      phrase: 'Ja, wir haben noch Zimmer frei. Ein Einzelzimmer oder ein Doppelzimmer?', meaning: 'Sì, abbiamo ancora camere libere. Una singola o una doppia?',
      task: 'Scegli una camera singola o doppia.',
      hint: '«Ein Einzelzimmer» è una singola, «ein Doppelzimmer» una doppia.',
      options: [
        say('single', 'Ein Einzelzimmer, bitte.', 'Una camera singola, per favore.', 'single',
          'Einzelzimmer', 'Ich hätte gern ein Einzelzimmer', 'Ich möchte ein Einzelzimmer', 'Ich nehme ein Einzelzimmer', 'Das Einzelzimmer'),
        retry('Zwei Zimmer, bitte.', 'Due camere, per favore.', 'Due camere sono troppe! Un «Doppelzimmer» è una sola camera per due persone.'),
        say('double', 'Ein Doppelzimmer.', 'Una camera doppia.', 'double',
          'Doppelzimmer', 'Ich hätte gern ein Doppelzimmer', 'Ich möchte ein Doppelzimmer', 'Ich nehme ein Doppelzimmer', 'Das Doppelzimmer'),
      ],
    },
    two: breakfast('Gut, zwei Nächte.', 'Bene, due notti.'),
    three: breakfast('Kein Problem, dann drei Nächte.', 'Nessun problema, allora tre notti.'),
    single: breakfast('Das Einzelzimmer kostet achtzig Euro pro Nacht.', 'La singola costa ottanta euro a notte.'),
    double: breakfast('Das Doppelzimmer kostet hundertzehn Euro pro Nacht.', 'La doppia costa centodieci euro a notte.'),
    time: key('Von sieben bis zehn Uhr.', 'Dalle sette alle dieci.'),
    place: key('Im Erdgeschoss, gleich neben der Rezeption.', 'Al piano terra, proprio accanto alla reception.'),
  },
}

function route(phrase: string, meaning: string): Turn {
  return {
    phrase, meaning,
    task: 'Chiedi quanto ci vuole a piedi o se c’è un autobus.',
    hint: '«Wie lange dauert das zu Fuß?» chiede il tempo a piedi. «Gibt es einen Bus?» chiede se c’è un autobus.',
    options: [
      say('walk', 'Wie lange dauert das zu Fuß?', 'Quanto ci vuole a piedi?', 'walk',
        'Wie lange dauert das', 'Wie lange zu Fuß', 'Ist das weit', 'Wie weit ist das', 'Wie lange brauche ich zu Fuß'),
      say('bus', 'Gibt es einen Bus?', 'C’è un autobus?', 'bus',
        'Gibt es hier einen Bus', 'Fährt ein Bus', 'Kann ich den Bus nehmen', 'Gibt es eine Buslinie', 'Mit dem Bus'),
      retry('Was kostet das?', 'Quanto costa?', '«Was kostet das?» chiede un prezzo. Chiedi quanto ci vuole o se passa un autobus.'),
    ],
  }
}

function accompany(phrase: string, meaning: string): Turn {
  return {
    phrase, meaning,
    task: 'Accetta l’aiuto di Pino o rifiuta con gentilezza.',
    hint: '«Ja, gern!» vuol dire «sì, volentieri!». Con «Nein, danke» rifiuti con gentilezza.',
    options: [
      retry('Ich bringe Sie hin!', 'La accompagno io!', 'Così sei tu a offrire aiuto. È Pino che vuole accompagnarti.'),
      say('yes', 'Ja, gern!', 'Sì, volentieri!',
        { phrase: 'Dann gehen wir zusammen!', meaning: 'Allora andiamo insieme!' },
        'Ja', 'Gern', 'Gerne', 'Ja gerne', 'Sehr gern', 'Das ist nett', 'Ja das ist nett'),
      say('no', 'Nein, danke.', 'No, grazie.',
        { phrase: 'Gut, dann viel Spaß in der Stadt!', meaning: 'Va bene, allora buon divertimento in città!' },
        'Nein', 'Nicht nötig', 'Nein das ist nicht nötig', 'Das ist nicht nötig'),
    ],
  }
}

const directions: Scenario = {
  id: 'directions', icon: 'directions', title: 'In città', goal: 'Chiedere la strada', length: 4,
  turns: {
    start: {
      phrase: 'Hallo! Suchen Sie etwas? Kann ich Ihnen helfen?', meaning: 'Salve! Cerca qualcosa? Posso aiutarla?',
      task: 'Chiedi la strada per il museo o per il duomo.',
      hint: '«Wo ist …?» vuol dire «Dov’è …?». Il museo è «das Museum», il duomo «der Dom».',
      options: [
        say('museum', 'Wo ist das Museum?', 'Dov’è il museo?', 'museum',
          'Ich suche das Museum', 'Wie komme ich zum Museum', 'Wo ist hier das Museum', 'Das Museum',
          'Wo finde ich das Museum', 'Ja wo ist das Museum', 'Ja ich suche das Museum'),
        retry('Ich komme vom Museum.', 'Vengo dal museo.', '«Vom Museum» vuol dire «dal museo». Tu invece vuoi sapere come arrivarci.'),
        say('cathedral', 'Ich suche den Dom.', 'Cerco il duomo.', 'cathedral',
          'Wo ist der Dom', 'Wie komme ich zum Dom', 'Wo ist hier der Dom', 'Der Dom', 'Wo finde ich den Dom',
          'Ja ich suche den Dom', 'Ja wo ist der Dom'),
      ],
    },
    museum: {
      phrase: 'Zum Museum? Gehen Sie über die Brücke und dann rechts.', meaning: 'Al museo? Attraversi il ponte e poi vada a destra.',
      task: 'Ripeti la direzione giusta o chiedi di ripetere.',
      hint: '«Rechts» vuol dire «a destra». Con «Wie bitte?» chiedi di ripetere.',
      options: [
        retry('Also links?', 'Quindi a sinistra?', '«Links» è a sinistra. Dopo il ponte devi andare a destra.'),
        say('right', 'Also über die Brücke und dann rechts?', 'Quindi attraverso il ponte e poi a destra?', 'right',
          'Rechts', 'Dann rechts', 'Also rechts', 'Über die Brücke und dann rechts', 'Nach der Brücke rechts', 'Rechts richtig'),
        say('repeat', 'Wie bitte?', 'Come, scusa?', 'bridge',
          'Können Sie das wiederholen', 'Noch einmal bitte', 'Noch mal bitte', 'Entschuldigung wie bitte', 'Bitte noch einmal', 'Langsamer bitte'),
      ],
    },
    cathedral: {
      phrase: 'Zum Dom? Gehen Sie geradeaus bis zur Ampel und dann links.', meaning: 'Al duomo? Vada dritto fino al semaforo e poi a sinistra.',
      task: 'Ripeti la direzione giusta o chiedi di ripetere.',
      hint: '«Links» vuol dire «a sinistra». «Können Sie das wiederholen?» vuol dire «Può ripetere?».',
      options: [
        say('repeat', 'Können Sie das wiederholen?', 'Può ripetere?', 'light',
          'Wie bitte', 'Noch einmal bitte', 'Noch mal bitte', 'Entschuldigung wie bitte', 'Bitte noch einmal', 'Langsamer bitte'),
        retry('Also rechts?', 'Quindi a destra?', '«Rechts» è a destra. Al semaforo devi girare a sinistra.'),
        say('left', 'An der Ampel links?', 'Al semaforo a sinistra?', 'left',
          'Links', 'Dann links', 'Also links', 'Geradeaus und dann links', 'Bis zur Ampel und dann links', 'Links richtig'),
      ],
    },
    right: route('Genau! Das Museum ist dann auf der rechten Seite.', 'Esatto! Il museo poi è sul lato destro.'),
    bridge: route('Natürlich: zuerst über die Brücke, dann rechts.', 'Certo: prima attraversi il ponte, poi vai a destra.'),
    left: route('Genau! Dann steht der Dom direkt vor Ihnen.', 'Esatto! Poi il duomo è proprio davanti a lei.'),
    light: route('Natürlich: geradeaus bis zur Ampel, dann links.', 'Certo: dritto fino al semaforo, poi a sinistra.'),
    walk: accompany('Etwa zehn Minuten. Ich gehe in die gleiche Richtung. Soll ich Sie begleiten?', 'Circa dieci minuti. Vado nella stessa direzione. Vuole che la accompagni?'),
    bus: accompany('Ja, die Linie drei. Soll ich Sie zur Haltestelle bringen?', 'Sì, la linea tre. Vuole che la accompagni alla fermata?'),
  },
}

function meetingTime(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} Treffen wir uns um drei oder um vier?`, meaning: `${meaning} Ci vediamo alle tre o alle quattro?`,
    task: 'Scegli le tre o le quattro.',
    hint: '«Um drei» vuol dire «alle tre», «um vier» vuol dire «alle quattro».',
    options: [
      say('three', 'Um drei passt gut.', 'Alle tre va bene.', 'three', 'Um drei', 'Um drei Uhr', 'Drei Uhr', 'Lieber um drei'),
      retry('In drei Stunden.', 'Tra tre ore.', '«In drei Stunden» dice quanto aspettare. Per l’ora si usa «um»: «um drei».'),
      say('four', 'Um vier!', 'Alle quattro!', 'four', 'Um vier Uhr', 'Vier Uhr', 'Lieber um vier', 'Um vier passt gut'),
    ],
  }
}

function meetingPlace(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} Wo treffen wir uns?`, meaning: `${meaning} Dove ci vediamo?`,
    task: 'Incontra Pino alla fermata dell’autobus o davanti a casa tua.',
    hint: '«An der Bushaltestelle» vuol dire «alla fermata dell’autobus». «Vor meinem Haus» vuol dire «davanti a casa mia».',
    options: [
      say('stop', 'An der Bushaltestelle.', 'Alla fermata dell’autobus.',
        { phrase: 'Perfekt! Ich warte an der Haltestelle. Bis später!', meaning: 'Perfetto! Ti aspetto alla fermata. A dopo!' },
        'An der Haltestelle', 'Bushaltestelle', 'Haltestelle', 'Wir treffen uns an der Bushaltestelle', 'Treffen wir uns an der Haltestelle'),
      say('home', 'Vor meinem Haus.', 'Davanti a casa mia.',
        { phrase: 'Gut, dann hole ich dich ab. Bis später!', meaning: 'Bene, allora passo a prenderti. A dopo!' },
        'Bei mir', 'Bei mir zu Hause', 'Wir treffen uns vor meinem Haus', 'Vor meiner Tür', 'Komm zu mir'),
      retry('Ich gehe nach Hause.', 'Vado a casa.', 'Così dici solo dove vai. Proponi a Pino un punto d’incontro.'),
    ],
  }
}

const plans: Scenario = {
  id: 'plans', icon: 'plans', title: 'Un pomeriggio con Pino', goal: 'Organizzare un’uscita tra amici', length: 4,
  turns: {
    start: {
      phrase: 'Hallo! Was machen wir heute Nachmittag?', meaning: 'Ciao! Cosa facciamo oggi pomeriggio?',
      task: 'Proponi di andare al cinema o al parco.',
      hint: 'Con «Gehen wir …?» fai una proposta: «ins Kino» o «in den Park».',
      options: [
        retry('Ich bin im Kino.', 'Sono al cinema.', 'Così dici dove sei adesso. Con «Gehen wir …?» fai una proposta.'),
        say('cinema', 'Gehen wir ins Kino?', 'Andiamo al cinema?', 'cinema',
          'Ins Kino', 'Kino', 'Lass uns ins Kino gehen', 'Wollen wir ins Kino gehen', 'Hast du Lust auf Kino', 'Wir gehen ins Kino'),
        say('park', 'Gehen wir in den Park?', 'Andiamo al parco?', 'park',
          'In den Park', 'Park', 'Lass uns in den Park gehen', 'Wollen wir in den Park gehen', 'Wir gehen in den Park', 'Hast du Lust auf den Park'),
      ],
    },
    cinema: {
      phrase: 'Super Idee! Lieber eine Komödie oder einen Krimi?', meaning: 'Ottima idea! Meglio una commedia o un giallo?',
      task: 'Scegli una commedia o un giallo.',
      hint: '«Eine Komödie» è una commedia, «ein Krimi» è un giallo. Puoi cominciare con «Lieber …».',
      options: [
        say('comedy', 'Lieber eine Komödie.', 'Meglio una commedia.', 'comedy',
          'Eine Komödie', 'Komödie', 'Die Komödie', 'Ich möchte eine Komödie sehen'),
        say('crime', 'Einen Krimi!', 'Un giallo!', 'crime', 'Lieber einen Krimi', 'Krimi', 'Den Krimi', 'Ein Krimi', 'Ich möchte einen Krimi sehen'),
        retry('Das Kino ist groß.', 'Il cinema è grande.', 'Pino ti chiede che film vuoi vedere, non com’è il cinema.'),
      ],
    },
    park: {
      phrase: 'Gern! Machen wir ein Picknick? Was bringst du mit?', meaning: 'Volentieri! Facciamo un picnic? Tu cosa porti?',
      task: 'Di’ che porti dei panini o della frutta.',
      hint: '«Ich bringe … mit» vuol dire «porto …». «Brötchen» sono panini, «Obst» è la frutta.',
      options: [
        say('rolls', 'Ich bringe Brötchen mit.', 'Porto dei panini.', 'rolls',
          'Brötchen', 'Ich bringe die Brötchen mit', 'Ich bringe Brötchen', 'Ein paar Brötchen', 'Ich nehme Brötchen mit'),
        retry('Bring Brötchen mit!', 'Porta dei panini!', 'Così chiedi a Pino di portarli. Lui vuole sapere che cosa porti tu: «Ich bringe … mit».'),
        say('fruit', 'Ich bringe Obst mit.', 'Porto della frutta.', 'fruit',
          'Obst', 'Ich bringe Äpfel mit', 'Äpfel', 'Ich bringe Obst', 'Ich nehme Obst mit', 'Etwas Obst'),
      ],
    },
    comedy: meetingTime('Eine Komödie, super!', 'Una commedia, fantastico!'),
    crime: meetingTime('Ich liebe Krimis!', 'Adoro i gialli!'),
    rolls: meetingTime('Lecker! Und ich bringe Saft mit.', 'Buono! E io porto il succo.'),
    fruit: meetingTime('Super! Und ich bringe Kuchen mit.', 'Fantastico! E io porto la torta.'),
    three: meetingPlace('Gut, um drei!', 'Bene, alle tre!'),
    four: meetingPlace('Abgemacht, um vier!', 'Fatto, alle quattro!'),
  },
}

export const talks: Scenario[] = [cafe, market, station, hotel, directions, plans]
