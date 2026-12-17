import { retry, say } from '../author'
import type { Scenario, Turn } from '../types'

function served(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} Für hier oder zum Mitnehmen?`, meaning: `${meaning} For here or to go?`,
    task: 'Say if you’ll have it here or take it with you.',
    hint: '“Für hier” means “for here.” “Zum Mitnehmen” means “to go.”',
    options: [
      say('here', 'Für hier, bitte.', 'For here, please.',
        { phrase: 'Gern! Setzen Sie sich, ich bringe ihn Ihnen.', meaning: 'Sure! Have a seat, I’ll bring it over.' },
        'Hier', 'Zum Hiertrinken', 'Hier trinken', 'Ich trinke hier', 'Ich trinke ihn hier', 'Ich bleibe hier'),
      retry('Ohne Zucker, bitte.', 'Without sugar, please.', 'That’s about your drink. Pino wants to know if you’re staying or taking it with you.'),
      say('toGo', 'Zum Mitnehmen, bitte.', 'To go, please.',
        { phrase: 'Bitte schön! Das macht drei Euro. Schönen Tag noch!', meaning: 'Here you go! That’s three euros. Have a nice day!' },
        'Mitnehmen', 'Ich nehme ihn mit', 'Ich möchte ihn mitnehmen'),
    ],
  }
}

export const cafe: Scenario = {
  id: 'cafe', icon: 'cafe', title: 'At the café', goal: 'Order a hot drink', length: 3,
  turns: {
    start: {
      phrase: 'Guten Tag! Was darf es sein?', meaning: 'Hello! What can I get you?',
      task: 'Order a coffee or a tea.',
      hint: '“Ich hätte gern …” means “I’d like.” Add “einen Kaffee” or “einen Tee.”',
      options: [
        say('coffee', 'Ich hätte gern einen Kaffee.', 'I’d like a coffee.', 'coffee',
          'Einen Kaffee', 'Kaffee', 'Ein Kaffee', 'Ich nehme einen Kaffee', 'Ich möchte einen Kaffee', 'Ich hätte gerne einen Kaffee',
          'Ich möchte gern einen Kaffee', 'Ich möchte gerne einen Kaffee', 'Einen Kaffee hätte ich gern'),
        retry('Zahlen, bitte!', 'The check, please!', '“Zahlen” means “to pay.” Order your drink first.'),
        say('tea', 'Einen Tee, bitte.', 'A tea, please.', 'tea',
          'Tee', 'Ein Tee', 'Ich hätte gern einen Tee', 'Ich hätte gerne einen Tee', 'Ich nehme einen Tee', 'Ich möchte einen Tee',
          'Ich möchte gern einen Tee', 'Ich möchte gerne einen Tee', 'Einen Tee hätte ich gern'),
      ],
    },
    coffee: {
      phrase: 'Gern! Mit Milch oder schwarz?', meaning: 'Sure! With milk or black?',
      task: 'Say if you’d like milk in your coffee.',
      hint: '“Mit” means “with” and “ohne” means “without.” Black coffee is “schwarz.”',
      options: [
        say('milk', 'Mit Milch, bitte.', 'With milk, please.', 'withMilk',
          'Milch', 'Mit etwas Milch', 'Mit ein bisschen Milch', 'Mit Milch und Zucker', 'Mit Milch ohne Zucker', 'Ja mit Milch'),
        retry('Mit Karte, bitte.', 'By card, please.', '“Mit Karte” is about paying. Pino is asking about milk.'),
        say('black', 'Schwarz, bitte.', 'Black, please.', 'black',
          'Lieber schwarz', 'Ohne Milch', 'Ohne alles', 'Ohne Milch und Zucker', 'Schwarz ohne Zucker'),
      ],
    },
    tea: {
      phrase: 'Gern! Schwarzen Tee oder Pfefferminztee?', meaning: 'Sure! Black tea or peppermint tea?',
      task: 'Choose black tea or peppermint tea.',
      hint: 'Just repeat the tea you want and add “bitte.”',
      options: [
        retry('Ein Glas Wasser, bitte.', 'A glass of water, please.', 'Water isn’t tea! Pick one of the two teas.'),
        say('black', 'Schwarzen Tee, bitte.', 'Black tea, please.', 'blackTea',
          'Schwarztee', 'Schwarz', 'Einen schwarzen Tee', 'Schwarzer Tee', 'Den schwarzen Tee',
          'Ich nehme schwarzen Tee', 'Ich hätte gern schwarzen Tee', 'Ich hätte gern einen schwarzen Tee'),
        say('mint', 'Pfefferminztee, bitte.', 'Peppermint tea, please.', 'mint',
          'Pfefferminz', 'Pfefferminze', 'Einen Pfefferminztee', 'Ein Pfefferminztee', 'Den Pfefferminztee', 'Minztee', 'Minze',
          'Ich nehme Pfefferminztee', 'Ich nehme einen Pfefferminztee', 'Ich hätte gern einen Pfefferminztee'),
      ],
    },
    withMilk: served('Ein Kaffee mit Milch, kommt sofort!', 'A coffee with milk, coming right up!'),
    black: served('Ein schwarzer Kaffee, kommt sofort!', 'A black coffee, coming right up!'),
    blackTea: served('Ein schwarzer Tee, kommt sofort!', 'A black tea, coming right up!'),
    mint: served('Ein Pfefferminztee, kommt sofort!', 'A peppermint tea, coming right up!'),
  },
}

function stall(phrase: string, meaning: string, [price, inEnglish]: [string, string]): Turn {
  return {
    phrase: `${phrase} Sonst noch etwas?`, meaning: `${meaning} Anything else?`,
    task: 'Say that’s all, or ask for a bag.',
    hint: '“Das ist alles” means “that’s all.” “Was macht das?” asks for the total. A bag is “eine Tüte.”',
    options: [
      say('done', 'Nein, danke. Das ist alles.', 'No, thanks. That’s all.',
        { phrase: `Gut, das macht ${price} Euro. Schönen Tag noch!`, meaning: `Okay, that’s ${inEnglish} euros. Have a nice day!` },
        'Das ist alles', 'Nein das ist alles', 'Nein danke', 'Das wäre alles', "Das war's", "Das wär's"),
      say('price', 'Was macht das?', 'How much is that?',
        { phrase: `Das macht ${price} Euro. Schönen Tag noch!`, meaning: `That’s ${inEnglish} euros. Have a nice day!` },
        'Was kostet das', 'Wie viel kostet das', 'Was macht das zusammen', 'Wie viel macht das', 'Was kostet das zusammen',
        'Wie viel kostet das zusammen'),
      retry('Was bekommen Sie?', 'What can I get you?', 'That’s what the seller says. You’re the customer!'),
      say('bag', 'Haben Sie eine Tüte?', 'Do you have a bag?',
        { phrase: 'Klar, hier ist eine Tüte. Schönen Tag noch!', meaning: 'Sure, here’s a bag. Have a nice day!' },
        'Eine Tüte', 'Ich brauche eine Tüte', 'Ich hätte gern eine Tüte', 'Kann ich eine Tüte haben', 'Kann ich bitte eine Tüte haben',
        'Haben Sie eine Tüte für mich'),
    ],
  }
}

const market: Scenario = {
  id: 'market', icon: 'market', title: 'At the market', goal: 'Buy fruit or vegetables', length: 3,
  turns: {
    start: {
      phrase: 'Guten Morgen! Heute habe ich frische Erdbeeren und Kartoffeln. Was bekommen Sie?',
      meaning: 'Good morning! Today I have fresh strawberries and potatoes. What can I get you?',
      task: 'Buy strawberries or potatoes.',
      hint: '“Erdbeeren” are strawberries and “Kartoffeln” are potatoes. Start with “Ich hätte gern …”',
      options: [
        retry('Ich hätte gern Tomaten.', 'I’d like tomatoes.', 'Pino only has strawberries and potatoes today.'),
        say('berries', 'Ich hätte gern Erdbeeren.', 'I’d like strawberries.', 'berries',
          'Erdbeeren', 'Die Erdbeeren', 'Ich nehme Erdbeeren', 'Ich nehme die Erdbeeren', 'Ich möchte Erdbeeren', 'Ich hätte gerne Erdbeeren'),
        say('potatoes', 'Kartoffeln, bitte.', 'Potatoes, please.', 'potatoes',
          'Ich hätte gern Kartoffeln', 'Ich hätte gerne Kartoffeln', 'Die Kartoffeln', 'Ich nehme Kartoffeln', 'Ich nehme die Kartoffeln',
          'Ich möchte Kartoffeln'),
      ],
    },
    berries: {
      phrase: 'Die Erdbeeren sind super süß! Eine Schale oder zwei?', meaning: 'The strawberries are super sweet! One basket or two?',
      task: 'Take one basket or two.',
      hint: '“Eine” is one and “zwei” is two. The number alone is enough.',
      options: [
        say('one', 'Eine, bitte.', 'One, please.', 'one', 'Eine Schale', '1', 'Nur eine', 'Eine reicht', 'Eine Schale Erdbeeren'),
        say('two', 'Zwei Schalen, bitte.', 'Two baskets, please.', 'two', 'Zwei', '2', 'Zwei Schalen Erdbeeren'),
        retry('Zwei Euro.', 'Two euros.', 'That’s a price. Pino wants to know how many baskets you’d like.'),
      ],
    },
    potatoes: {
      phrase: 'Gern! Sind die Kartoffeln für Salat oder für Pommes?', meaning: 'Sure! Are the potatoes for salad or for fries?',
      task: 'Say if the potatoes are for salad or for fries.',
      hint: '“Für” means “for.” “Pommes” are fries.',
      options: [
        say('salad', 'Für Kartoffelsalat.', 'For potato salad.', 'salad', 'Für Salat', 'Salat', 'Kartoffelsalat', 'Für einen Kartoffelsalat'),
        retry('Ich hätte gern Salat.', 'I’d like salad.', 'Pino doesn’t sell salad. Say what the potatoes are for.'),
        say('fries', 'Für Pommes!', 'For fries!', 'fries', 'Pommes', 'Für Pommes frites', 'Pommes frites'),
      ],
    },
    one: stall('Hier ist eine Schale Erdbeeren.', 'Here’s a basket of strawberries.', ['drei', 'three']),
    two: stall('Hier sind zwei Schalen Erdbeeren.', 'Here are two baskets of strawberries.', ['sechs', 'six']),
    salad: stall('Diese Kartoffeln sind perfekt für Salat.', 'These potatoes are perfect for salad.', ['zwei', 'two']),
    fries: stall('Diese hier sind super für Pommes.', 'These are great for fries.', ['zwei', 'two']),
  },
}

function ticketType(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} Einfach oder hin und zurück?`, meaning: `${meaning} One-way or round trip?`,
    task: 'Buy a one-way or a round-trip ticket.',
    hint: '“Einfach” is one-way. “Hin und zurück” is a round trip.',
    options: [
      say('single', 'Einfach, bitte.', 'One-way, please.', 'single', 'Nur hin', 'Nur die Hinfahrt', 'Einfache Fahrt', 'Eine einfache Fahrt',
        'Einfach nur hin'),
      retry('Zweite Klasse.', 'Second class.', 'That’s the class. Pino wants to know if you’re coming back.'),
      say('return', 'Hin und zurück.', 'Round trip.', 'roundTrip', 'Mit Rückfahrt', 'Hin- und Rückfahrt', 'Hin und Rückfahrt',
        'Eine Rückfahrkarte', 'Hin und zurück fahren'),
    ],
  }
}

function questions(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} Haben Sie noch Fragen?`, meaning: `${meaning} Any other questions?`,
    task: 'Ask which track the train leaves from, or if it’s on time.',
    hint: '“Von welchem Gleis …?” means “From which track …?” “Pünktlich” means “on time.”',
    options: [
      retry('Wo ist der Bahnhof?', 'Where is the train station?', 'You’re already at the station! Ask about the track or the time.'),
      say('track', 'Von welchem Gleis fährt der Zug?', 'Which track does the train leave from?',
        { phrase: 'Von Gleis vier. Gute Reise!', meaning: 'From track four. Have a good trip!' },
        'Welches Gleis', 'Von welchem Gleis', 'Auf welchem Gleis', 'Auf welchem Gleis fährt der Zug', 'Von welchem Gleis fährt er',
        'Welches Gleis ist es', 'Wo fährt der Zug ab'),
      say('late', 'Ist der Zug pünktlich?', 'Is the train on time?',
        { phrase: 'Heute leider nicht: zehn Minuten Verspätung. Gute Reise!', meaning: 'Not today, sorry: it’s ten minutes late. Have a good trip!' },
        'Ist er pünktlich', 'Pünktlich', 'Hat der Zug Verspätung', 'Hat er Verspätung', 'Kommt der Zug pünktlich', 'Kommt er pünktlich',
        'Fährt der Zug pünktlich'),
    ],
  }
}

const station: Scenario = {
  id: 'station', icon: 'station', title: 'At the station', goal: 'Buy a train ticket', length: 4,
  turns: {
    start: {
      phrase: 'Guten Tag! Wohin möchten Sie fahren?', meaning: 'Hello! Where would you like to go?',
      task: 'Travel to Munich or to Hamburg.',
      hint: 'Use “nach” with cities: “nach München” or “nach Hamburg.”',
      options: [
        say('munich', 'Nach München, bitte.', 'To Munich, please.', 'munich',
          'München', 'Ich möchte nach München', 'Ich möchte nach München fahren', 'Ich fahre nach München',
          'Eine Fahrkarte nach München', 'Einmal nach München'),
        retry('Ich komme aus Hamburg.', 'I’m from Hamburg.', '“Aus” tells where you’re from. Pino wants to know where you’re going.'),
        say('hamburg', 'Ich möchte nach Hamburg.', 'I’d like to go to Hamburg.', 'hamburg',
          'Nach Hamburg', 'Hamburg', 'Ich möchte nach Hamburg fahren', 'Ich fahre nach Hamburg', 'Eine Fahrkarte nach Hamburg',
          'Einmal nach Hamburg'),
      ],
    },
    munich: {
      phrase: 'Nach München fährt ein Zug um acht und einer um zehn. Welchen nehmen Sie?',
      meaning: 'There’s a train to Munich at eight and another one at ten. Which one would you like?',
      task: 'Take the train at eight or the one at ten.',
      hint: '“Um acht” means “at eight.” “Den um zehn” means “the one at ten.”',
      options: [
        say('eight', 'Den um acht, bitte.', 'The one at eight, please.', 'eight', 'Um acht', 'Um 8', 'Den um 8', 'Um acht Uhr', 'Den Zug um acht'),
        retry('Morgen um acht.', 'Tomorrow at eight.', 'Pino is talking about today’s trains. Pick eight or ten.'),
        say('ten', 'Um zehn, bitte.', 'At ten, please.', 'ten', 'Um 10', 'Den um zehn', 'Den um 10', 'Um zehn Uhr', 'Den Zug um zehn'),
      ],
    },
    hamburg: {
      phrase: 'Nach Hamburg gibt es einen direkten Zug und einen mit Umsteigen. Mit Umsteigen ist es billiger.',
      meaning: 'To Hamburg there’s a direct train and one with a change. With a change, it’s cheaper.',
      task: 'Choose the direct train or the cheaper one with a change.',
      hint: '“Direkt” means “direct.” “Mit Umsteigen” means you change trains once.',
      options: [
        say('direct', 'Direkt, bitte.', 'Direct, please.', 'direct', 'Den direkten Zug', 'Den direkten', 'Ohne Umsteigen', 'Lieber direkt'),
        say('change', 'Mit Umsteigen.', 'With a change.', 'change', 'Den mit Umsteigen', 'Umsteigen ist okay', 'Den billigen', 'Den billigeren', 'Lieber billiger'),
        retry('Hin und zurück.', 'Round trip.', 'That’s about the trip back. Pino wants to know: direct or with a change?'),
      ],
    },
    eight: ticketType('Gut, der Zug um acht.', 'Okay, the train at eight.'),
    ten: ticketType('Gut, der Zug um zehn.', 'Okay, the train at ten.'),
    direct: ticketType('Gut, der direkte Zug nach Hamburg.', 'Okay, the direct train to Hamburg.'),
    change: ticketType('Gut, Sie steigen in Hannover um.', 'Okay, you change trains in Hanover.'),
    single: questions('Hier ist Ihre Fahrkarte.', 'Here’s your ticket.'),
    roundTrip: questions('Hier ist Ihre Fahrkarte, hin und zurück.', 'Here’s your round-trip ticket.'),
  },
}

function breakfast(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} Das Frühstück ist inklusive.`, meaning: `${meaning} Breakfast is included.`,
    task: 'Ask when or where breakfast is.',
    hint: '“Wann” asks “when” and “wo” asks “where.” “Gibt es” means “is there.”',
    options: [
      say('time', 'Wann gibt es Frühstück?', 'When is breakfast?', 'time',
        'Wann', 'Wann ist das Frühstück', 'Wann ist Frühstück', 'Wann gibt es das Frühstück', 'Ab wann gibt es Frühstück',
        'Von wann bis wann gibt es Frühstück', 'Um wie viel Uhr gibt es Frühstück'),
      retry('Ich habe Hunger.', 'I’m hungry.', 'Breakfast isn’t until tomorrow! Ask when or where it is.'),
      say('place', 'Wo gibt es Frühstück?', 'Where is breakfast?', 'place',
        'Wo', 'Wo ist das Frühstück', 'Wo ist Frühstück', 'Wo gibt es das Frühstück', 'Wo ist der Frühstücksraum', 'Wo frühstückt man'),
    ],
  }
}

function key(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} Hier ist Ihr Schlüssel für Zimmer zwölf.`, meaning: `${meaning} Here’s your key for room twelve.`,
    task: 'Thank Pino, or ask where the elevator is.',
    hint: '“Vielen Dank!” means “Thanks a lot!” The elevator is “der Aufzug.”',
    options: [
      say('thanks', 'Vielen Dank!', 'Thanks a lot!',
        { phrase: 'Gern geschehen! Einen schönen Aufenthalt!', meaning: 'You’re welcome! Enjoy your stay!' },
        'Danke', 'Danke schön', 'Dankeschön', 'Danke sehr', 'Vielen lieben Dank', 'Herzlichen Dank'),
      say('lift', 'Wo ist der Aufzug?', 'Where is the elevator?',
        { phrase: 'Gleich hier links. Einen schönen Aufenthalt!', meaning: 'Right here on the left. Enjoy your stay!' },
        'Wo ist der Lift', 'Wo ist der Fahrstuhl', 'Wo ist hier der Aufzug', 'Gibt es einen Aufzug', 'Gibt es einen Lift',
        'Gibt es einen Fahrstuhl', 'Aufzug'),
      retry('Ich habe eine Reservierung.', 'I have a reservation.', 'You’re already checked in. Say thanks or ask about the elevator.'),
    ],
  }
}

const hotel: Scenario = {
  id: 'hotel', icon: 'hotel', title: 'At the hotel', goal: 'Check in and ask about breakfast', length: 4,
  turns: {
    start: {
      phrase: 'Guten Abend! Willkommen im Hotel Sonne. Haben Sie eine Reservierung?',
      meaning: 'Good evening! Welcome to Hotel Sonne. Do you have a reservation?',
      task: 'Give the name Smith, or ask for a free room.',
      hint: '“Auf den Namen Smith” means “under the name Smith.” “Haben Sie ein Zimmer frei?” asks for a free room.',
      options: [
        say('booked', 'Ja, auf den Namen Smith.', 'Yes, under the name Smith.', 'nights',
          'Auf den Namen Smith', 'Ja Smith', 'Smith', 'Auf Smith', 'Ja auf Smith', 'Ich heiße Smith', 'Ja ich heiße Smith',
          'Mein Name ist Smith', 'Ja mein Name ist Smith', 'Ja ich habe eine Reservierung auf den Namen Smith'),
        retry('Ja, ich habe einen Schlüssel.', 'Yes, I have a key.', 'You get the key after you check in. Pino needs the name on your booking.'),
        say('walkIn', 'Nein. Haben Sie ein Zimmer frei?', 'No. Do you have a room available?', 'room',
          'Haben Sie ein Zimmer frei', 'Haben Sie noch ein Zimmer frei', 'Nein haben Sie noch ein Zimmer frei', 'Ist noch ein Zimmer frei',
          'Haben Sie noch ein Zimmer', 'Nein haben Sie noch ein Zimmer', 'Ich hätte gern ein Zimmer', 'Nein ich hätte gern ein Zimmer'),
      ],
    },
    nights: {
      phrase: 'Smith, ja, hier! Zwei Nächte, richtig?', meaning: 'Smith, yes, here it is! Two nights, right?',
      task: 'Confirm two nights, or change it to three.',
      hint: '“Genau” means “exactly.” For three nights, say “drei Nächte.”',
      options: [
        retry('Zwei Zimmer.', 'Two rooms.', 'Pino is asking about nights, not rooms.'),
        say('two', 'Ja, genau.', 'Yes, exactly.', 'two', 'Ja', 'Genau', 'Richtig', 'Ja richtig', 'Stimmt', 'Ja das stimmt',
          'Zwei Nächte', 'Ja zwei Nächte'),
        say('three', 'Nein, drei Nächte.', 'No, three nights.', 'three', 'Drei Nächte', 'Drei', 'Für drei Nächte', 'Nein für drei Nächte', 'Nein drei'),
      ],
    },
    room: {
      phrase: 'Ja, wir haben noch Zimmer frei. Ein Einzelzimmer oder ein Doppelzimmer?',
      meaning: 'Yes, we still have rooms. A single or a double room?',
      task: 'Choose a single or a double room.',
      hint: '“Ein Einzelzimmer” is a single room, and “ein Doppelzimmer” is a double room.',
      options: [
        say('single', 'Ein Einzelzimmer, bitte.', 'A single room, please.', 'single',
          'Einzelzimmer', 'Ich hätte gern ein Einzelzimmer', 'Ich möchte ein Einzelzimmer', 'Ich nehme ein Einzelzimmer',
          'Ein Einzelzimmer für eine Nacht'),
        retry('Mit Frühstück?', 'With breakfast?', 'Good question, but first choose the room: single or double.'),
        say('double', 'Ein Doppelzimmer.', 'A double room.', 'double',
          'Doppelzimmer', 'Ich hätte gern ein Doppelzimmer', 'Ich möchte ein Doppelzimmer', 'Ich nehme ein Doppelzimmer',
          'Ein Doppelzimmer für eine Nacht'),
      ],
    },
    two: breakfast('Gut, zwei Nächte.', 'Okay, two nights.'),
    three: breakfast('Kein Problem, dann drei Nächte.', 'No problem, three nights then.'),
    single: breakfast('Das Einzelzimmer kostet achtzig Euro pro Nacht.', 'The single room is eighty euros a night.'),
    double: breakfast('Das Doppelzimmer kostet hundertzwanzig Euro pro Nacht.', 'The double room is a hundred and twenty euros a night.'),
    time: key('Von sieben bis zehn Uhr.', 'From seven to ten.'),
    place: key('Im Frühstücksraum im Erdgeschoss.', 'In the breakfast room on the ground floor.'),
  },
}

function distance(phrase: string, meaning: string): Turn {
  return {
    phrase, meaning,
    task: 'Ask if it’s far, or if there’s a bus.',
    hint: '“Ist es weit?” asks about the distance. “Gibt es einen Bus?” asks about a bus.',
    options: [
      say('far', 'Ist es weit?', 'Is it far?', 'walk', 'Ist das weit', 'Wie weit ist es', 'Wie weit ist das', 'Ist es weit zu Fuß',
        'Wie lange zu Fuß', 'Wie lange dauert es zu Fuß'),
      say('bus', 'Gibt es einen Bus?', 'Is there a bus?', 'bus', 'Fährt ein Bus', 'Fährt da ein Bus', 'Fährt ein Bus dorthin',
        'Gibt es hier einen Bus', 'Gibt es einen Bus dorthin', 'Kann ich den Bus nehmen'),
      retry('Was kostet das?', 'How much is that?', 'Directions are free! Ask about the distance or a bus.'),
    ],
  }
}

function offer(phrase: string, meaning: string): Turn {
  return {
    phrase, meaning,
    task: 'Accept Pino’s help, or politely say no.',
    hint: '“Ja, gern!” accepts. “Nein, danke.” politely says no.',
    options: [
      retry('Gern geschehen!', 'You’re welcome!', 'You say that after someone thanks you. Pino is offering help: accept it or say no.'),
      say('yes', 'Ja, gern!', 'Yes, please!', { phrase: 'Dann kommen Sie mit!', meaning: 'Then come with me!' },
        'Ja', 'Gern', 'Gerne', 'Ja gerne', 'Sehr gern', 'Ja das wäre super'),
      say('no', 'Nein, danke.', 'No, thanks.', { phrase: 'Alles klar. Einen schönen Tag noch!', meaning: 'All right. Have a nice day!' },
        'Nicht nötig', 'Nein nicht nötig', 'Nein das geht schon', 'Nein danke das geht schon', 'Danke das geht schon'),
    ],
  }
}

const directions: Scenario = {
  id: 'directions', icon: 'directions', title: 'In town', goal: 'Ask for directions', length: 4,
  turns: {
    start: {
      phrase: 'Hallo! Kann ich Ihnen helfen?', meaning: 'Hi! Can I help you?',
      task: 'Ask the way to the museum or the train station.',
      hint: '“Wie komme ich zum …?” means “How do I get to the …?” You can also ask “Wo ist …?”',
      options: [
        say('museum', 'Wie komme ich zum Museum?', 'How do I get to the museum?', 'museum',
          'Wo ist das Museum', 'Wo ist hier das Museum', 'Ich suche das Museum', 'Zum Museum', 'Das Museum',
          'Ja wie komme ich zum Museum', 'Ja bitte wie komme ich zum Museum', 'Ja ich suche das Museum', 'Ja wo ist das Museum'),
        retry('Das Museum ist schön.', 'The museum is beautiful.', 'That’s a nice comment, but ask Pino how to get there.'),
        say('station', 'Wo ist der Bahnhof?', 'Where is the train station?', 'station',
          'Wie komme ich zum Bahnhof', 'Wo ist hier der Bahnhof', 'Ich suche den Bahnhof', 'Zum Bahnhof', 'Der Bahnhof',
          'Ja wo ist der Bahnhof', 'Ja bitte wo ist der Bahnhof', 'Ja ich suche den Bahnhof', 'Ja wie komme ich zum Bahnhof'),
      ],
    },
    museum: {
      phrase: 'Zum Museum? Gehen Sie hier geradeaus und dann an der Ampel links.',
      meaning: 'To the museum? Go straight ahead here and then left at the traffic light.',
      task: 'Repeat the direction to check it, or ask Pino to say it again.',
      hint: '“Links” means “left.” “Wie bitte?” asks someone to repeat.',
      options: [
        retry('An der Ampel rechts?', 'Right at the traffic light?', '“Rechts” is right. Pino said “links,” left.'),
        say('left', 'An der Ampel links?', 'Left at the traffic light?', 'left', 'Links', 'Also links', 'Dann links', 'An der Ampel nach links',
          'Also an der Ampel links', 'Geradeaus und dann links', 'Geradeaus und dann an der Ampel links'),
        say('repeat', 'Wie bitte?', 'Pardon?', 'again', 'Noch einmal bitte', 'Bitte noch einmal', 'Noch mal bitte', 'Können Sie das wiederholen', 'Langsamer bitte'),
      ],
    },
    station: {
      phrase: 'Zum Bahnhof? Gehen Sie über die Brücke und dann rechts.', meaning: 'To the station? Go over the bridge and then right.',
      task: 'Repeat the direction to check it, or ask Pino to speak more slowly.',
      hint: '“Rechts” means “right.” “Langsamer, bitte” asks for slower speech.',
      options: [
        say('right', 'Nach der Brücke rechts?', 'Right after the bridge?', 'right', 'Rechts', 'Also rechts', 'Dann rechts',
          'Also nach der Brücke rechts', 'Über die Brücke und dann rechts'),
        say('slow', 'Langsamer, bitte.', 'Slower, please.', 'slow', 'Bitte langsamer', 'Können Sie langsamer sprechen',
          'Können Sie bitte langsamer sprechen', 'Wie bitte', 'Noch einmal bitte', 'Bitte noch einmal', 'Können Sie das wiederholen'),
        retry('Nach der Brücke links?', 'Left after the bridge?', '“Links” is left. Pino said “rechts,” right.'),
      ],
    },
    left: distance('Genau! Dann sehen Sie das Museum.', 'Exactly! Then you’ll see the museum.'),
    again: distance('Kein Problem: geradeaus, dann an der Ampel links.', 'No problem: straight ahead, then left at the traffic light.'),
    right: distance('Richtig! Dann sehen Sie den Bahnhof.', 'That’s right! Then you’ll see the station.'),
    slow: distance('Gern: über die Brücke … und dann … rechts.', 'Sure: over the bridge … and then … right.'),
    walk: offer('Nicht weit, nur zehn Minuten zu Fuß. Soll ich mitkommen?', 'Not far, only ten minutes on foot. Should I come with you?'),
    bus: offer('Ja, der Bus Nummer drei. Soll ich Ihnen die Haltestelle zeigen?', 'Yes, bus number three. Should I show you the stop?'),
  },
}

function meetingTime(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} Treffen wir uns um drei oder um vier?`, meaning: `${meaning} Should we meet at three or at four?`,
    task: 'Pick three or four o’clock.',
    hint: 'Use “um” before the time: “um drei,” “um vier.”',
    options: [
      say('three', 'Um drei passt gut.', 'Three works for me.', 'three', 'Um drei', 'Um 3', 'Um drei Uhr', 'Um 3 Uhr', 'Lieber um drei',
        'Um drei passt mir gut', 'Drei passt gut'),
      retry('Am Freitag.', 'On Friday.', 'Pino wants to meet today. Pick a time: “um drei” or “um vier.”'),
      say('four', 'Lieber um vier.', 'I’d rather meet at four.', 'four', 'Um vier', 'Um 4', 'Um vier Uhr', 'Um 4 Uhr', 'Um vier passt gut'),
    ],
  }
}

function meetingPlace(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} Wo treffen wir uns?`, meaning: `${meaning} Where should we meet?`,
    task: 'Meet Pino at the train station or at your place.',
    hint: '“Am Bahnhof” means “at the station.” “Bei mir” means “at my place.”',
    options: [
      say('station', 'Am Bahnhof.', 'At the train station.',
        { phrase: 'Super, ich warte am Bahnhof. Bis später!', meaning: 'Great, I’ll wait at the station. See you later!' },
        'Wir treffen uns am Bahnhof', 'Treffen wir uns am Bahnhof', 'Am Bahnhof treffen wir uns', 'Vor dem Bahnhof', 'Beim Bahnhof'),
      say('home', 'Bei mir.', 'At my place.',
        { phrase: 'Gut, ich komme zu dir. Bis später!', meaning: 'Okay, I’ll come to your place. See you later!' },
        'Bei mir zu Hause', 'Bei mir zuhause', 'Wir treffen uns bei mir', 'Treffen wir uns bei mir', 'Komm zu mir', 'Zu mir'),
      retry('Um vier.', 'At four.', 'That’s a time, and you already picked one. Now say where to meet.'),
    ],
  }
}

const plans: Scenario = {
  id: 'plans', icon: 'plans', title: 'Plans with Pino', goal: 'Plan a sunny afternoon', length: 4,
  turns: {
    start: {
      phrase: 'Hallo! Die Sonne scheint. Was machen wir heute?', meaning: 'Hi! The sun is shining. What should we do today?',
      task: 'Suggest getting ice cream or going to the park.',
      hint: '“Gehen wir …?” means “Shall we go …?” “Eis essen” means “to eat ice cream.”',
      options: [
        say('ice', 'Gehen wir Eis essen?', 'Shall we go get ice cream?', 'ice',
          'Eis essen', 'Eis essen gehen', 'Eis', 'Gehen wir ein Eis essen', 'Lass uns Eis essen gehen', 'Lass uns ein Eis essen gehen',
          'Wollen wir Eis essen gehen', 'Wollen wir ein Eis essen gehen'),
        retry('Ich esse ein Eis.', 'I’m eating an ice cream.', 'That says what you’re doing right now. Make a suggestion with “Gehen wir …?”'),
        say('park', 'Gehen wir in den Park?', 'Shall we go to the park?', 'park',
          'In den Park', 'In den Park gehen', 'Park', 'Lass uns in den Park gehen', 'Wollen wir in den Park gehen'),
      ],
    },
    ice: {
      phrase: 'Gute Idee! Welche Sorte magst du: Schokolade oder Erdbeere?', meaning: 'Good idea! Which flavor do you like: chocolate or strawberry?',
      task: 'Pick chocolate or strawberry.',
      hint: '“Ich mag …” means “I like.” “Schokolade” is chocolate and “Erdbeere” is strawberry.',
      options: [
        say('chocolate', 'Ich mag Schokolade.', 'I like chocolate.', 'chocolate', 'Schokolade', 'Schoko', 'Lieber Schokolade',
          'Ich nehme Schokolade', 'Schokoladeneis', 'Schokoeis'),
        say('strawberry', 'Erdbeere!', 'Strawberry!', 'strawberry', 'Ich mag Erdbeere', 'Lieber Erdbeere', 'Ich nehme Erdbeere', 'Erdbeer',
          'Erdbeereis'),
        retry('Ich mag Pizza.', 'I like pizza.', 'Pizza isn’t an ice cream flavor! Pick chocolate or strawberry.'),
      ],
    },
    park: {
      phrase: 'Super! Machen wir ein Picknick oder spielen wir Fußball?', meaning: 'Great! Should we have a picnic or play soccer?',
      task: 'Choose a picnic or soccer.',
      hint: '“Picknick” sounds just like “picnic.” “Fußball” is soccer.',
      options: [
        say('picnic', 'Ein Picknick!', 'A picnic!', 'picnic', 'Picknick', 'Machen wir ein Picknick', 'Lass uns ein Picknick machen',
          'Lieber ein Picknick'),
        retry('Im Park.', 'In the park.', 'You’re already going to the park. Now pick a picnic or soccer.'),
        say('soccer', 'Spielen wir Fußball!', 'Let’s play soccer!', 'soccer', 'Fußball', 'Lieber Fußball', 'Fußball spielen',
          'Lass uns Fußball spielen', 'Wir spielen Fußball'),
      ],
    },
    chocolate: meetingTime('Schokolade mag ich auch am liebsten!', 'Chocolate is my favorite too!'),
    strawberry: meetingTime('Lecker, Erdbeere ist super!', 'Yum, strawberry is great!'),
    picnic: meetingTime('Ich bringe Brötchen mit!', 'I’ll bring some rolls!'),
    soccer: meetingTime('Ich bringe den Ball mit!', 'I’ll bring the ball!'),
    three: meetingPlace('Gut, um drei!', 'Okay, at three!'),
    four: meetingPlace('Abgemacht, um vier!', 'It’s a deal, at four!'),
  },
}

export const talks: Scenario[] = [cafe, market, station, hotel, directions, plans]
