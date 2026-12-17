import { retry, say } from '../author'
import type { Scenario, Turn } from '../types'

// Variants list other natural replies. Contractions (I’d = I would), letter case,
// punctuation and polite words around a reply (hi, please, thanks) are accepted automatically.

function payment(phrase: string, meaning: string): Turn {
  return {
    phrase, meaning,
    task: 'Sag, ob du mit Karte oder bar zahlst.',
    hint: '„Card“ ist die Karte, „cash“ ist Bargeld.',
    options: [
      retry('How much is it?', 'Wie viel kostet das?', 'Den Preis hat Pino schon genannt. Jetzt möchte er wissen, wie du bezahlst.'),
      say('card', 'Card, please.', 'Mit Karte, bitte.',
        { phrase: 'Thank you! Have a nice day!', meaning: 'Danke! Einen schönen Tag noch!' },
        'By card', 'With a card', 'With card', 'With my card', 'Card is fine', 'Credit card', 'By credit card',
        'With a credit card', 'I’ll pay by card', 'I’ll pay with a card', 'I’ll pay with card', 'I’d like to pay by card',
        'I’d like to pay with a card', 'Can I pay by card', 'Can I pay with a card'),
      say('cash', 'Cash, thanks.', 'Bar, danke.',
        { phrase: 'Here’s your change. Have a nice day!', meaning: 'Hier ist Ihr Wechselgeld. Einen schönen Tag noch!' },
        'In cash', 'With cash', 'Cash is fine', 'I’ll pay cash', 'I’ll pay in cash', 'I’ll pay with cash',
        'I’d like to pay cash', 'I’d like to pay in cash'),
    ],
  }
}

export const cafe: Scenario = {
  id: 'cafe', icon: 'cafe', title: 'Im Coffee Shop', goal: 'Ein Getränk bestellen und bezahlen', length: 3,
  turns: {
    start: {
      phrase: 'Hi! What can I get you?', meaning: 'Hallo! Was darf es sein?',
      task: 'Bestell einen Kaffee oder einen Tee.',
      hint: '„I’d like …“ heißt „Ich hätte gern …“. Ergänze „a coffee“ oder „a tea“.',
      options: [
        say('coffee', 'I’d like a coffee.', 'Ich hätte gern einen Kaffee.', 'size',
          'A coffee', 'Coffee', 'One coffee', 'Just a coffee', 'A cup of coffee', 'I’d like a cup of coffee', 'I’d like some coffee',
          'Can I get a coffee', 'Can I have a coffee', 'Could I get a coffee', 'Could I have a coffee', 'I’ll have a coffee', 'I’ll take a coffee'),
        retry('The check, please.', 'Die Rechnung, bitte.', '„The check“ ist die Rechnung. Bestell zuerst dein Getränk.'),
        say('tea', 'A tea, please.', 'Einen Tee, bitte.', 'tea',
          'Tea', 'One tea', 'Just a tea', 'A cup of tea', 'I’d like a tea', 'I’d like a cup of tea', 'I’d like some tea',
          'Can I get a tea', 'Can I have a tea', 'Could I get a tea', 'Could I have a tea', 'I’ll have a tea', 'I’ll take a tea'),
      ],
    },
    size: {
      phrase: 'Sure! Small or large?', meaning: 'Gern! Klein oder groß?',
      task: 'Wähle einen kleinen oder einen großen Kaffee.',
      hint: '„Small“ heißt „klein“, „large“ heißt „groß“. Ein Wort reicht.',
      options: [
        say('small', 'Small, please.', 'Klein, bitte.', 'paySmall',
          'A small', 'A small one', 'Small coffee', 'A small coffee', 'I’d like a small one', 'I’d like a small coffee',
          'I’ll have a small', 'I’ll have a small one'),
        retry('Two coffees, please.', 'Zwei Kaffee, bitte.', 'Damit bestellst du zwei Kaffee. Pino fragt nach der Größe: „small“ oder „large“?'),
        say('large', 'Large, please.', 'Groß, bitte.', 'payLarge',
          'A large', 'A large one', 'Large coffee', 'A large coffee', 'I’d like a large one', 'I’d like a large coffee',
          'I’ll have a large', 'I’ll have a large one'),
      ],
    },
    tea: {
      phrase: 'Do you want milk or lemon in your tea?', meaning: 'Möchten Sie Milch oder Zitrone in Ihren Tee?',
      task: 'Wähle Milch oder Zitrone für deinen Tee.',
      hint: '„With milk“ heißt „mit Milch“. „Lemon“ ist die Zitrone.',
      options: [
        retry('No sugar, please.', 'Ohne Zucker, bitte.', 'Nach Zucker hat Pino nicht gefragt. Wähle Milch oder Zitrone.'),
        say('lemon', 'With lemon, please.', 'Mit Zitrone, bitte.', 'payLemon',
          'Lemon', 'With a lemon', 'A slice of lemon', 'With a slice of lemon'),
        say('milk', 'With milk, thanks.', 'Mit Milch, danke.', 'payMilk',
          'Milk', 'Some milk', 'With some milk', 'A little milk', 'With a little milk'),
      ],
    },
    paySmall: payment('One small coffee! That’s three dollars. Cash or card?', 'Ein kleiner Kaffee! Das macht drei Dollar. Bar oder mit Karte?'),
    payLarge: payment('One large coffee! That’s four dollars. Cash or card?', 'Ein großer Kaffee! Das macht vier Dollar. Bar oder mit Karte?'),
    payLemon: payment('Here’s your tea with lemon. That’s two dollars. Cash or card?', 'Hier ist Ihr Tee mit Zitrone. Das macht zwei Dollar. Bar oder mit Karte?'),
    payMilk: payment('Here’s your tea with milk. That’s two dollars. Cash or card?', 'Hier ist Ihr Tee mit Milch. Das macht zwei Dollar. Bar oder mit Karte?'),
  },
}

function atStall(phrase: string, meaning: string, price: [string, string]): Turn {
  return {
    phrase, meaning,
    task: 'Frag nach dem Preis oder bitte um eine Tüte.',
    hint: '„How much …?“ fragt nach dem Preis. „A bag“ ist eine Tüte.',
    options: [
      say('price', 'How much is that?', 'Wie viel kostet das?',
        { phrase: `That’s ${price[0]} dollars. Thank you!`, meaning: `Das macht ${price[1]} Dollar. Danke!` },
        'How much', 'How much is it', 'How much are they', 'How much is everything', 'How much is that altogether',
        'How much does it cost', 'How much does that cost', 'What’s the total', 'What do I owe you', 'How much do I owe you'),
      retry('I’d like a pound.', 'Ich hätte gern ein Pfund.', 'Du hast schon ausgewählt. Frag jetzt nach dem Preis oder nach einer Tüte.'),
      say('bag', 'Can I get a bag?', 'Kann ich eine Tüte bekommen?',
        { phrase: 'Sure, here’s a bag!', meaning: 'Klar, hier ist eine Tüte!' },
        'A bag', 'Can I have a bag', 'Could I get a bag', 'Could I have a bag', 'Do you have a bag', 'I need a bag'),
    ],
  }
}

const market: Scenario = {
  id: 'market', icon: 'market', title: 'Auf dem Bauernmarkt', goal: 'Obst oder Eier kaufen', length: 3,
  turns: {
    start: {
      phrase: 'Hi there! Today we have apples and fresh eggs. What can I get you?',
      meaning: 'Hallo! Heute haben wir Äpfel und frische Eier. Was darf es sein?',
      task: 'Kauf Äpfel oder Eier.',
      hint: '„I’d like some …“ heißt „Ich hätte gern ein paar …“. Ergänze „apples“ oder „eggs“.',
      options: [
        retry('How much are they?', 'Wie viel kosten sie?', 'Wähl erst aus, was du kaufen möchtest. Nach dem Preis kannst du danach fragen.'),
        say('apples', 'I’d like some apples.', 'Ich hätte gern ein paar Äpfel.', 'color',
          'Apples', 'Some apples', 'I’d like apples', 'Can I get some apples', 'Can I have some apples',
          'Could I get some apples', 'Could I have some apples', 'I’ll have some apples', 'I’ll take some apples'),
        say('eggs', 'Some eggs, please.', 'Ein paar Eier, bitte.', 'dozen',
          'Eggs', 'I’d like some eggs', 'I’d like eggs', 'Can I get some eggs', 'Can I have some eggs',
          'Could I get some eggs', 'Could I have some eggs', 'I’ll have some eggs', 'I’ll take some eggs'),
      ],
    },
    color: {
      phrase: 'Sure! Red apples or green apples?', meaning: 'Gern! Rote oder grüne Äpfel?',
      task: 'Wähle rote oder grüne Äpfel.',
      hint: '„Red“ heißt „rot“, „green“ heißt „grün“. Die Farbe allein reicht.',
      options: [
        say('red', 'Red, please.', 'Rote, bitte.', 'red',
          'Red ones', 'Red apples', 'The red ones', 'The red apples', 'I’d like red apples', 'I’d like the red ones'),
        say('green', 'Green apples.', 'Grüne Äpfel.', 'green',
          'Green', 'Green ones', 'The green ones', 'The green apples', 'I’d like green apples', 'I’d like the green ones'),
        retry('Two apples, please.', 'Zwei Äpfel, bitte.', 'Das ist eine Menge. Pino fragt nach der Farbe: „red“ oder „green“?'),
      ],
    },
    dozen: {
      phrase: 'Fresh from the farm! A dozen or half a dozen?', meaning: 'Frisch vom Bauernhof! Ein Dutzend oder ein halbes Dutzend?',
      task: 'Nimm zwölf oder sechs Eier.',
      hint: '„A dozen“ sind zwölf Stück. „Half a dozen“ ist die Hälfte: sechs.',
      options: [
        say('twelve', 'A dozen, please.', 'Ein Dutzend, bitte.', 'twelve',
          'One dozen', 'A dozen eggs', 'Twelve', '12', 'Twelve eggs', '12 eggs', 'I’d like a dozen', 'I’ll take a dozen'),
        retry('A pound, please.', 'Ein Pfund, bitte.', 'Eier kaufst du in den USA nach Stück, nicht nach Gewicht. Wähle „a dozen“ oder „half a dozen“.'),
        say('six', 'Half a dozen.', 'Ein halbes Dutzend.', 'six',
          'Half a dozen eggs', 'A half dozen', 'A half dozen eggs', 'Six', '6', 'Six eggs', '6 eggs',
          'I’d like half a dozen', 'I’ll take half a dozen'),
      ],
    },
    red: atStall('Here are your red apples. Anything else?', 'Hier sind Ihre roten Äpfel. Sonst noch etwas?', ['four', 'vier']),
    green: atStall('Green apples are perfect for apple pie. Anything else?', 'Grüne Äpfel sind perfekt für Apfelkuchen. Sonst noch etwas?', ['five', 'fünf']),
    twelve: atStall('Twelve eggs for you! Anything else?', 'Zwölf Eier für Sie! Sonst noch etwas?', ['six', 'sechs']),
    six: atStall('Six eggs for you! Anything else?', 'Sechs Eier für Sie! Sonst noch etwas?', ['three', 'drei']),
  },
}

function tickets(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} How many tickets do you need?`, meaning: `${meaning} Wie viele Fahrkarten brauchen Sie?`,
    task: 'Kauf eine oder zwei Fahrkarten.',
    hint: '„One“ steht für eine Karte. Bei zwei wird „ticket“ zu „tickets“.',
    options: [
      say('one', 'Just one, please.', 'Nur eine, bitte.', 'one',
        'One', '1', 'Only one', 'One ticket', '1 ticket', 'Just one ticket', 'Only one ticket', 'Just me'),
      retry('Two hours.', 'Zwei Stunden.', 'Das ist eine Dauer. Pino fragt, wie viele Fahrkarten du brauchst.'),
      say('two', 'Two tickets, please.', 'Zwei Fahrkarten, bitte.', 'two',
        'Two', '2', '2 tickets', 'For two', 'For two people', 'Two people'),
    ],
  }
}

function atStation(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} Any questions?`, meaning: `${meaning} Noch Fragen?`,
    task: 'Frag nach dem Gleis oder nach einem Coffee Shop.',
    hint: '„Which track …?“ heißt „Von welchem Gleis …?“. Mit „Is there …?“ fragst du, ob es etwas gibt.',
    options: [
      retry('Where does the train come from?', 'Woher kommt der Zug?', '„Come from“ fragt nach der Herkunft. Frag lieber, von welchem Gleis der Zug abfährt.'),
      say('track', 'Which track does the train leave from?', 'Von welchem Gleis fährt der Zug ab?',
        { phrase: 'Track 7. Have a good trip!', meaning: 'Gleis 7. Gute Reise!' },
        'Which track', 'What track', 'Which track is it', 'What track is it', 'Which track is the train on', 'What track is the train on',
        'Which track does it leave from', 'What track does it leave from', 'What track does the train leave from',
        'Where does the train leave from', 'Where does it leave from',
        'Which platform', 'What platform', 'Which platform does the train leave from'),
      say('coffee', 'Is there a coffee shop?', 'Gibt es hier einen Coffee Shop?',
        { phrase: 'Yes, next to the exit. Have a good trip!', meaning: 'Ja, neben dem Ausgang. Gute Reise!' },
        'Is there a coffee shop here', 'Is there a coffee shop nearby', 'Is there a café', 'Is there a café here',
        'Where’s the coffee shop', 'Where’s a coffee shop', 'Where can I find a coffee shop', 'Where can I get coffee', 'Where can I get a coffee'),
    ],
  }
}

const station: Scenario = {
  id: 'station', icon: 'station', title: 'Am Bahnhof', goal: 'Eine Zugfahrt planen', length: 4,
  turns: {
    start: {
      phrase: 'Hi! Where are you going today?', meaning: 'Hallo! Wohin fahren Sie heute?',
      task: 'Fahr nach Boston oder nach Washington.',
      hint: '„To“ zeigt das Ziel: „to Boston“ oder „to Washington“. „I’m going to …“ heißt „Ich fahre nach …“.',
      options: [
        say('boston', 'I’m going to Boston.', 'Ich fahre nach Boston.', 'boston',
          'To Boston', 'Boston', 'A ticket to Boston', 'I’d like to go to Boston', 'I want to go to Boston', 'I need to go to Boston'),
        say('washington', 'To Washington, please.', 'Nach Washington, bitte.', 'washington',
          'Washington', 'I’m going to Washington', 'A ticket to Washington', 'I’d like to go to Washington',
          'I want to go to Washington', 'I need to go to Washington',
          // "D.C." turns into two letters once the dots are removed.
          'Washington DC', 'To Washington DC', 'Washington, D.C.', 'To Washington, D.C.', 'I’m going to Washington, D.C.'),
        retry('I’m from Boston.', 'Ich komme aus Boston.', '„From“ sagt, woher du kommst. Pino möchte dein Ziel wissen.'),
      ],
    },
    boston: {
      phrase: 'There’s a fast train and a cheap train to Boston. Which one do you want?',
      meaning: 'Nach Boston gibt es einen schnellen und einen günstigen Zug. Welchen möchten Sie?',
      task: 'Wähle den schnellen oder den günstigen Zug.',
      hint: '„Fast“ heißt „schnell“, „cheap“ heißt „günstig“. „The fast one“ ist „der schnelle“.',
      options: [
        retry('Is it far?', 'Ist es weit?', 'Nach der Entfernung hat Pino nicht gefragt. Wähle den schnellen oder den günstigen Zug.'),
        say('fast', 'The fast one, please.', 'Den schnellen, bitte.', 'fast', 'The fast train', 'Fast', 'The faster one', 'The faster train'),
        say('cheap', 'The cheap one.', 'Den günstigen.', 'cheap', 'Cheap', 'The cheap train', 'The cheaper one', 'The cheaper train'),
      ],
    },
    washington: {
      phrase: 'Do you want to leave in the morning or in the afternoon?', meaning: 'Möchten Sie morgens oder nachmittags fahren?',
      task: 'Fahr morgens oder nachmittags.',
      hint: '„In the morning“ heißt „morgens“, „in the afternoon“ heißt „nachmittags“.',
      options: [
        say('morning', 'In the morning, please.', 'Morgens, bitte.', 'morning', 'Morning', 'The morning train'),
        retry('Good morning!', 'Guten Morgen!', '„Good morning!“ ist ein Gruß. Mit „in the morning“ sagst du, wann du fahren willst.'),
        say('afternoon', 'In the afternoon.', 'Nachmittags.', 'afternoon', 'Afternoon', 'The afternoon train'),
      ],
    },
    fast: tickets('The fast train to Boston.', 'Der schnelle Zug nach Boston.'),
    cheap: tickets('The cheap train to Boston.', 'Der günstige Zug nach Boston.'),
    morning: tickets('Washington in the morning.', 'Washington am Morgen.'),
    afternoon: tickets('Washington in the afternoon.', 'Washington am Nachmittag.'),
    one: atStation('Here’s your ticket.', 'Hier ist Ihre Fahrkarte.'),
    two: atStation('Here are your tickets.', 'Hier sind Ihre Fahrkarten.'),
  },
}

function breakfast(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} Breakfast is included.`, meaning: `${meaning} Das Frühstück ist inklusive.`,
    task: 'Frag, wann oder wo es Frühstück gibt.',
    hint: '„What time …?“ fragt nach der Uhrzeit, „Where …?“ nach dem Ort.',
    options: [
      say('time', 'What time is breakfast?', 'Um wie viel Uhr gibt es Frühstück?', 'time',
        'What time', 'When is breakfast', 'When is breakfast served', 'What time is breakfast served',
        'What time does breakfast start', 'When does breakfast start', 'What are the breakfast hours'),
      retry('How much is breakfast?', 'Was kostet das Frühstück?', 'Das Frühstück ist schon im Preis enthalten. Frag nach der Uhrzeit oder dem Ort.'),
      say('place', 'Where is breakfast?', 'Wo gibt es Frühstück?', 'place',
        'Where', 'Where is breakfast served', 'Where can I have breakfast', 'Where can I eat breakfast', 'Where can I get breakfast',
        'Where do we have breakfast'),
    ],
  }
}

function key(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} Here’s your key. Your room is on the second floor.`,
    meaning: `${meaning} Hier ist Ihr Schlüssel. Ihr Zimmer ist im ersten Stock.`,
    task: 'Bedank dich oder frag nach dem Aufzug.',
    hint: '„Thanks a lot!“ heißt „Vielen Dank!“. Der Aufzug heißt „elevator“. Mit „Where’s …?“ fragst du, wo etwas ist.',
    options: [
      say('thanks', 'Thanks a lot!', 'Vielen Dank!',
        { phrase: 'You’re welcome! Enjoy your stay!', meaning: 'Gern geschehen! Einen schönen Aufenthalt!' },
        'Thanks', 'Thank you', 'Thanks so much', 'Thanks very much', 'Thank you so much', 'Thank you very much',
        'Great, thanks', 'Perfect, thanks'),
      say('elevator', 'Where’s the elevator?', 'Wo ist der Aufzug?',
        { phrase: 'It’s on the left. Enjoy your stay!', meaning: 'Er ist links. Einen schönen Aufenthalt!' },
        'Is there an elevator', 'Where are the elevators', 'Where can I find the elevator', 'Where’s the lift',
        'Thanks, where’s the elevator', 'Thank you, where’s the elevator'),
      retry('Where’s my key?', 'Wo ist mein Schlüssel?', 'Den Schlüssel hast du gerade bekommen. Du kannst dich jetzt bedanken.'),
    ],
  }
}

const hotel: Scenario = {
  id: 'hotel', icon: 'hotel', title: 'Im Hotel', goal: 'Einchecken und nachfragen', length: 4,
  turns: {
    start: {
      phrase: 'Good evening! Welcome to the Lakeview Hotel. Do you have a reservation?',
      meaning: 'Guten Abend! Willkommen im Lakeview Hotel. Haben Sie eine Reservierung?',
      task: 'Sag, dass du auf den Namen Becker reserviert hast, oder frag nach einem freien Zimmer.',
      hint: '„It’s under Becker“ heißt „Sie läuft auf den Namen Becker“. Mit „Do you have a room?“ fragst du nach einem freien Zimmer.',
      options: [
        say('booked', 'Yes, it’s under Becker.', 'Ja, auf den Namen Becker.', 'nights',
          'It’s under Becker', 'Under Becker', 'Yes, under Becker', 'Yes, I do. It’s under Becker', 'Becker',
          'My name is Becker', 'Yes, my name is Becker', 'The name is Becker', 'Yes, the name is Becker',
          'I have a reservation under Becker', 'Yes, I have a reservation under Becker'),
        retry('Yes, I have a ticket.', 'Ja, ich habe eine Fahrkarte.', 'Ein „ticket“ brauchst du für den Zug. Im Hotel geht es um deine „reservation“.'),
        say('walkIn', 'No. Do you have a room for tonight?', 'Nein. Haben Sie ein Zimmer für heute Nacht?', 'room',
          'Do you have a room for tonight', 'Do you have a room', 'Do you have a room available', 'Do you have any rooms',
          'Do you have any rooms available', 'Do you have any vacancies', 'No, do you have a room',
          'No, do you have any rooms', 'No, I don’t. Do you have a room', 'No, I don’t. Do you have a room for tonight'),
      ],
    },
    nights: {
      phrase: 'Becker, here it is! For two nights, right?', meaning: 'Becker, hier ist sie! Für zwei Nächte, richtig?',
      task: 'Bestätige zwei Nächte oder korrigiere auf drei.',
      hint: '„That’s right“ heißt „Das stimmt“. Für drei Nächte sagst du „for three nights“.',
      options: [
        retry('For three people.', 'Für drei Personen.', '„People“ sind Personen. Pino fragt, wie viele Nächte du bleibst.'),
        say('two', 'Yes, that’s right.', 'Ja, das stimmt.', 'two',
          'Yes', 'That’s right', 'Right', 'Correct', 'That’s correct', 'Yes, that’s correct', 'Exactly',
          'Two nights', 'For two nights', 'Yes, two', 'Yes, two nights', 'Yes, for two nights'),
        say('three', 'No, for three nights.', 'Nein, für drei Nächte.', 'three',
          'Three', 'Three nights', 'For three nights', 'No, three', 'No, three nights', 'No, it’s three nights',
          'No, it’s for three nights', 'Actually, three nights'),
      ],
    },
    room: {
      phrase: 'Yes, we do! A single or a double room?', meaning: 'Ja, haben wir! Ein Einzel- oder ein Doppelzimmer?',
      task: 'Wähle ein Einzel- oder ein Doppelzimmer.',
      hint: '„A single room“ ist ein Einzelzimmer, „a double room“ ein Doppelzimmer.',
      options: [
        say('single', 'A single, please.', 'Ein Einzelzimmer, bitte.', 'single',
          'Single', 'A single room', 'Single room', 'I’d like a single room'),
        retry('For two nights.', 'Für zwei Nächte.', 'Das ist die Dauer. Pino fragt, welches Zimmer du möchtest: „single“ oder „double“?'),
        say('double', 'A double room.', 'Ein Doppelzimmer.', 'double',
          'A double', 'Double', 'Double room', 'I’d like a double room'),
      ],
    },
    two: breakfast('Great, two nights.', 'Super, zwei Nächte.'),
    three: breakfast('No problem, three nights.', 'Kein Problem, drei Nächte.'),
    single: breakfast('The single room is 120 dollars a night.', 'Das Einzelzimmer kostet 120 Dollar pro Nacht.'),
    double: breakfast('The double room is 150 dollars a night.', 'Das Doppelzimmer kostet 150 Dollar pro Nacht.'),
    time: key('From seven to ten.', 'Von sieben bis zehn.'),
    place: key('In the dining room on the first floor.', 'Im Frühstücksraum im Erdgeschoss.'),
  },
}

function route(phrase: string, meaning: string): Turn {
  return {
    phrase, meaning,
    task: 'Frag nach der Gehzeit oder nach einem Bus.',
    hint: '„How long …?“ fragt nach der Dauer. Mit „Is there a bus?“ fragst du, ob ein Bus fährt.',
    options: [
      say('walk', 'How long does it take on foot?', 'Wie lange dauert es zu Fuß?', 'walk',
        'How long does it take', 'How long on foot', 'How long is it on foot', 'How long does it take to walk',
        'How long does it take to walk there', 'How long is the walk', 'Is it far', 'How far is it', 'Can I walk there'),
      say('bus', 'Is there a bus?', 'Gibt es einen Bus?', 'bus',
        'Is there a bus there', 'Does a bus go there', 'Can I take a bus', 'Can I take the bus', 'Can I go by bus',
        'Which bus', 'What bus', 'Which bus do I take', 'Which bus can I take'),
      retry('How much is it?', 'Wie viel kostet das?', 'Mit „How much“ fragst du nach einem Preis. Frag nach der Dauer oder nach einem Bus.'),
    ],
  }
}

function accompany(phrase: string, meaning: string): Turn {
  return {
    phrase, meaning,
    task: 'Nimm Pinos Hilfe an oder lehne freundlich ab.',
    hint: '„Yes, please!“ heißt „Ja, gern!“. Mit „No, thanks“ lehnst du höflich ab.',
    options: [
      retry('I can show you the way!', 'Ich kann dir den Weg zeigen!', 'Damit bietest du selbst Hilfe an. Pino möchte dich begleiten.'),
      say('yes', 'Yes, please!', 'Ja, gern!',
        { phrase: 'Great, let’s go together!', meaning: 'Super, dann gehen wir zusammen!' },
        'Sure', 'Okay', 'OK', 'That would be great', 'Yes, that would be great', 'Thanks, that would be great', 'I’d love that'),
      say('no', 'No, thanks.', 'Nein, danke.',
        { phrase: 'Okay, have a nice day!', meaning: 'Alles klar, einen schönen Tag noch!' },
        'No need', 'I’m fine', 'No, I’m fine', 'I’m good', 'No, I’m good',
        'That’s okay', 'No, that’s okay', 'That’s OK', 'No, that’s OK'),
    ],
  }
}

const directions: Scenario = {
  id: 'directions', icon: 'directions', title: 'In der Stadt', goal: 'Nach dem Weg fragen', length: 4,
  turns: {
    start: {
      phrase: 'Hi! Do you need help?', meaning: 'Hallo! Brauchst du Hilfe?',
      task: 'Frag nach dem Weg zum Museum oder zum Park.',
      hint: '„How do I get to …?“ heißt „Wie komme ich zu …?“. Ergänze „the museum“ oder „the park“.',
      options: [
        say('museum', 'How do I get to the museum?', 'Wie komme ich zum Museum?', 'museum',
          'The museum', 'Where’s the museum', 'Where can I find the museum', 'I’m looking for the museum',
          'How can I get to the museum', 'Which way is the museum', 'Excuse me, where’s the museum',
          'Yes, where’s the museum', 'Yes, how do I get to the museum', 'Yes, I’m looking for the museum',
          'Yes, please. Where’s the museum', 'Yes, please. How do I get to the museum'),
        retry('I’m at the museum.', 'Ich bin im Museum.', 'Damit sagst du, wo du gerade bist. Frag lieber nach dem Weg dorthin.'),
        say('park', 'Where’s the park?', 'Wo ist der Park?', 'park',
          'The park', 'How do I get to the park', 'Where can I find the park', 'I’m looking for the park',
          'How can I get to the park', 'Which way is the park', 'Excuse me, where’s the park',
          'Yes, where’s the park', 'Yes, how do I get to the park', 'Yes, I’m looking for the park',
          'Yes, please. Where’s the park', 'Yes, please. How do I get to the park'),
      ],
    },
    museum: {
      phrase: 'Go straight for two blocks, then turn right.', meaning: 'Geh zwei Blocks geradeaus, dann bieg rechts ab.',
      task: 'Wiederhole die Richtung oder bitte um Wiederholung.',
      hint: '„Right“ heißt „rechts“. Mit „Can you say that again?“ bittest du Pino, es noch einmal zu sagen.',
      options: [
        retry('Then turn left?', 'Dann links abbiegen?', '„Left“ heißt links. Pino hat aber „right“ gesagt, also rechts.'),
        say('right', 'Then turn right?', 'Dann rechts abbiegen?', 'right',
          'Right', 'Turn right', 'Then right', 'Okay, then turn right', 'OK, then turn right',
          'Two blocks, then right', 'Two blocks, then turn right', 'Two blocks and then right'),
        say('repeat', 'Can you say that again?', 'Kannst du das noch mal sagen?', 'again',
          'Say that again', 'Could you say that again', 'Can you repeat that', 'Could you repeat that',
          'Sorry, can you say that again', 'Sorry, could you repeat that', 'Sorry', 'Pardon', 'Pardon me', 'Excuse me', 'What'),
      ],
    },
    park: {
      phrase: 'The park? Turn left at the traffic light.', meaning: 'Zum Park? Bieg an der Ampel links ab.',
      task: 'Wiederhole die Richtung oder bitte um Wiederholung.',
      hint: '„Left“ heißt „links“. „Can you say that again?“ bedeutet „Kannst du das noch mal sagen?“.',
      options: [
        say('repeat', 'Can you say that again, please?', 'Kannst du das bitte noch mal sagen?', 'light',
          'Say that again', 'Could you say that again', 'Can you repeat that', 'Could you repeat that',
          'Sorry, can you say that again', 'Sorry, could you repeat that', 'Sorry', 'Pardon', 'Pardon me', 'Excuse me', 'What'),
        retry('Turn right at the traffic light?', 'An der Ampel rechts abbiegen?', '„Right“ heißt rechts. An der Ampel geht es aber links weiter.'),
        say('left', 'Turn left at the traffic light?', 'An der Ampel links abbiegen?', 'left',
          'Left', 'Turn left', 'Okay, turn left', 'OK, turn left', 'Left at the traffic light', 'At the traffic light, turn left',
          'Left at the light', 'Turn left at the light'),
      ],
    },
    right: route('Yes! The museum is on the right.', 'Genau! Das Museum ist auf der rechten Seite.'),
    again: route('Sure! Two blocks straight, then right.', 'Klar! Zwei Blocks geradeaus, dann rechts.'),
    left: route('Yes! The park is on the left.', 'Genau! Der Park ist auf der linken Seite.'),
    light: route('Sure! At the traffic light, turn left.', 'Klar! An der Ampel biegst du links ab.'),
    walk: accompany('About ten minutes on foot. Should I come with you?', 'Etwa zehn Minuten zu Fuß. Soll ich mitkommen?'),
    bus: accompany('Yes, the number 3. Should I walk you to the bus stop?', 'Ja, die Linie 3. Soll ich dich zur Bushaltestelle bringen?'),
  },
}

function meetingTime(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} Should we meet at three or at four?`, meaning: `${meaning} Treffen wir uns um drei oder um vier?`,
    task: 'Schlag drei oder vier Uhr vor.',
    hint: '„At“ steht vor der Uhrzeit. Drei heißt „three“, vier heißt „four“.',
    options: [
      say('three', 'At three is good.', 'Um drei passt gut.', 'three',
        'At three', 'Three', '3', 'At 3', 'Three is good', 'Three is fine', 'Three works', 'Let’s meet at three',
        'At three o’clock', 'Three o’clock'),
      retry('It’s three o’clock.', 'Es ist drei Uhr.', 'Das ist die aktuelle Uhrzeit. Mit „at“ sagst du, wann ihr euch trefft.'),
      say('four', 'At four!', 'Um vier!', 'four',
        'Four', '4', 'At 4', 'Four is good', 'At four is good', 'Four is fine', 'Four works', 'Let’s meet at four',
        'At four o’clock', 'Four o’clock'),
    ],
  }
}

function meetingPlace(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} Where should we meet?`, meaning: `${meaning} Wo treffen wir uns?`,
    task: 'Triff Pino an der Bushaltestelle oder vor deinem Haus.',
    hint: 'Bushaltestelle heißt „bus stop“. „In front of my house“ bedeutet „vor meinem Haus“.',
    options: [
      say('stop', 'At the bus stop.', 'An der Bushaltestelle.',
        { phrase: 'Perfect! See you at the bus stop!', meaning: 'Perfekt! Bis gleich an der Bushaltestelle!' },
        'The bus stop', 'Bus stop', 'Let’s meet at the bus stop', 'At the bus stop is good'),
      say('home', 'In front of my house.', 'Vor meinem Haus.',
        { phrase: 'Okay, I’ll come to your place. See you later!', meaning: 'Okay, ich komme zu dir. Bis später!' },
        'My house', 'At my house', 'Outside my house', 'Let’s meet in front of my house', 'My place', 'At my place', 'In front of my place'),
      retry('I live in an apartment.', 'Ich wohne in einer Wohnung.', 'Das erzählt, wo du wohnst. Nenne Pino lieber einen Treffpunkt.'),
    ],
  }
}

const plans: Scenario = {
  id: 'plans', icon: 'plans', title: 'Mit Pino verabreden', goal: 'Einen Nachmittag planen', length: 4,
  turns: {
    start: {
      phrase: 'Hi! What should we do this afternoon?', meaning: 'Hallo! Was machen wir heute Nachmittag?',
      task: 'Schlag vor, ins Kino oder in den Park zu gehen.',
      hint: 'Mit „Let’s go to …“ schlägst du etwas vor. Ergänze „the movies“ oder „the park“.',
      options: [
        retry('I like the movies.', 'Ich mag das Kino.', 'Das ist eine Vorliebe, aber noch kein Vorschlag. Probier es mit „Let’s go …“.'),
        say('movies', 'Let’s go to the movies!', 'Lass uns ins Kino gehen!', 'movies',
          'The movies', 'Movies', 'How about the movies', 'How about a movie', 'Let’s see a movie', 'Let’s go see a movie',
          'Let’s watch a movie', 'Do you want to go to the movies', 'Want to go to the movies', 'Let’s go to the cinema', 'The cinema'),
        say('park', 'Let’s go to the park!', 'Lass uns in den Park gehen!', 'park',
          'The park', 'Park', 'How about the park', 'Do you want to go to the park', 'Want to go to the park'),
      ],
    },
    movies: {
      phrase: 'Great idea! Popcorn or nachos?', meaning: 'Gute Idee! Popcorn oder Nachos?',
      task: 'Wähle Popcorn oder Nachos als Snack.',
      hint: 'Beide Wörter klingen fast wie im Deutschen. „I’ll have …“ heißt „Ich nehme …“.',
      options: [
        say('popcorn', 'Popcorn, please!', 'Popcorn, bitte!', 'popcorn',
          'Some popcorn', 'Popcorn for me', 'I’ll have popcorn', 'I’ll have some popcorn', 'I’d like popcorn', 'I’d like some popcorn'),
        say('nachos', 'I’ll have nachos.', 'Ich nehme Nachos.', 'nachos',
          'Nachos', 'Some nachos', 'Nachos for me', 'I’ll have some nachos', 'I’d like nachos', 'I’d like some nachos'),
        retry('Two tickets, please.', 'Zwei Karten, bitte.', 'Die Kinokarten kommen später. Pino fragt nach dem Snack: Popcorn oder Nachos?'),
      ],
    },
    park: {
      phrase: 'Sure! Should I bring sandwiches or cookies?', meaning: 'Gern! Soll ich Sandwiches oder Kekse mitbringen?',
      task: 'Bitte Pino, Sandwiches oder Kekse mitzubringen.',
      hint: '„Bring …“ heißt „Bring … mit“. „Cookies“ sind Kekse.',
      options: [
        say('sandwiches', 'Bring sandwiches!', 'Bring Sandwiches mit!', 'sandwiches',
          'Sandwiches', 'Some sandwiches', 'Bring some sandwiches', 'Please bring sandwiches'),
        retry('I’m hungry.', 'Ich habe Hunger.', 'Das sagt nur, wie es dir geht. Sag Pino, was er mitbringen soll.'),
        say('cookies', 'Cookies, please!', 'Kekse, bitte!', 'cookies',
          'Some cookies', 'Bring cookies', 'Bring some cookies', 'Please bring cookies'),
      ],
    },
    popcorn: meetingTime('Popcorn it is!', 'Dann also Popcorn!'),
    nachos: meetingTime('Nachos are the best!', 'Nachos sind die besten!'),
    sandwiches: meetingTime('I make great sandwiches!', 'Ich mache super Sandwiches!'),
    cookies: meetingTime('I love cookies!', 'Ich liebe Kekse!'),
    three: meetingPlace('Okay, at three!', 'Okay, um drei!'),
    four: meetingPlace('Great, at four!', 'Super, um vier!'),
  },
}

export const talks: Scenario[] = [cafe, market, station, hotel, directions, plans]
