import { retry, say } from '../author'
import type { Scenario, Turn } from '../types'

function payment(phrase: string, meaning: string): Turn {
  return {
    phrase, meaning,
    task: 'Say whether you’re paying by card or in cash.',
    hint: '“Con tarjeta” means “by card”, “en efectivo” means “in cash”.',
    options: [
      retry('¿Cuánto es?', 'How much is it?', 'That asks for the price. Pino wants to know how you’re paying.'),
      say('card', 'Con tarjeta, gracias.', 'By card, thanks.',
        { phrase: 'Listo, gracias. ¡Que tenga buen día!', meaning: 'All set, thank you. Have a nice day!' },
        'Tarjeta', 'Pago con tarjeta', 'Con tarjeta de crédito', 'Con tarjeta de débito'),
      say('cash', 'En efectivo, por favor.', 'In cash, please.',
        { phrase: 'Aquí está su cambio. ¡Que tenga buen día!', meaning: 'Here’s your change. Have a nice day!' },
        'Efectivo', 'Pago en efectivo'),
    ],
  }
}

export const cafe: Scenario = {
  id: 'cafe', icon: 'cafe', title: 'At the café', goal: 'Order a drink and pay', length: 3,
  turns: {
    start: {
      phrase: '¡Buenos días! ¿Qué le sirvo?', meaning: 'Good morning! What can I get you?',
      task: 'Order a coffee or a tea.',
      hint: '“¿Me da…?” means “Can I have…?”. Add “un café” or “un té”.',
      options: [
        say('coffee', '¿Me da un café, por favor?', 'Can I have a coffee, please?', 'milk',
          'Un café', 'Café', 'Quiero un café', 'Quisiera un café', '¿Me regala un café?', '¿Me puede dar un café?',
          '¿Me trae un café?', '¿Me das un café?', 'Un café americano', 'Un americano'),
        retry('La cuenta, por favor.', 'The check, please.', '“La cuenta” is the check. Order your drink first.'),
        say('tea', 'Un té, por favor.', 'A tea, please.', 'tea',
          'Té', '¿Me da un té?', 'Quiero un té', 'Quisiera un té', '¿Me regala un té?', '¿Me trae un té?', '¿Me das un té?'),
      ],
    },
    milk: {
      phrase: '¡Claro! ¿Con leche o sin leche?', meaning: 'Sure! With or without milk?',
      task: 'Say whether you’d like milk in your coffee.',
      hint: '“Con” means “with”, “sin” means “without”.',
      options: [
        say('milk', 'Con leche, por favor.', 'With milk, please.', 'payMilk', 'Sí, con leche', 'Con un poco de leche', 'Un café con leche'),
        say('black', 'Sin leche, gracias.', 'Without milk, thanks.', 'payBlack', 'No, sin leche', 'Negro', 'Un café negro', 'Solo', 'Un café solo'),
        retry('Una taza, por favor.', 'A cup, please.', '“Una taza” is a cup. Pino wants to know if you’d like milk.'),
      ],
    },
    tea: {
      phrase: '¡Con gusto! ¿Con limón o con miel?', meaning: 'Happy to! With lime or with honey?',
      task: 'Choose lime or honey for your tea.',
      hint: 'Repeat “con limón” or “con miel” from Pino’s question. “Miel” is honey, and in Mexico, a “limón” is a small green lime.',
      options: [
        retry('Un limón, por favor.', 'A lime, please.', 'That orders a whole lime. Say “con limón” for your tea.'),
        say('lemon', 'Con limón, gracias.', 'With lime, thanks.', 'payLemon', 'Limón', 'Un té con limón'),
        say('honey', 'Con miel, por favor.', 'With honey, please.', 'payHoney', 'Miel', 'Un té con miel'),
      ],
    },
    payMilk: payment('¡Aquí está su café con leche! ¿Cómo va a pagar?', 'Here’s your coffee with milk! How will you pay?'),
    payBlack: payment('Muy bien, sin leche. ¿Cómo va a pagar?', 'Very good, no milk. How will you pay?'),
    payLemon: payment('¡Aquí está su té con limón! ¿Cómo va a pagar?', 'Here’s your tea with lime! How will you pay?'),
    payHoney: payment('¡Aquí está su té con miel! ¿Cómo va a pagar?', 'Here’s your tea with honey! How will you pay?'),
  },
}

function atStall(phrase: string, meaning: string, [price, amount]: [string, string]): Turn {
  return {
    phrase, meaning,
    task: 'Ask for the price or for a bag.',
    hint: '“¿Cuánto es?” asks the price. A bag is “una bolsa”.',
    options: [
      say('price', '¿Cuánto es todo?', 'How much is everything?',
        { phrase: `Son ${price} pesos.`, meaning: `That’s ${amount} pesos.` },
        '¿Cuánto es?', '¿Cuánto le debo?', '¿Cuánto cuesta?', '¿Cuánto cuestan?', '¿Cuánto va a ser?'),
      retry('¿Cuánto pesan?', 'How much do they weigh?', '“Pesan” asks about the weight. For the price, ask “¿Cuánto es?”.'),
      say('bag', '¿Me da una bolsa?', 'Can I have a bag?',
        { phrase: '¡Claro, aquí tiene su bolsa!', meaning: 'Sure, here’s your bag!' },
        'Una bolsa', '¿Tiene una bolsa?', 'Quiero una bolsa', 'Una bolsita', '¿Me da una bolsita?'),
    ],
  }
}

const market: Scenario = {
  id: 'market', icon: 'market', title: 'At the market', goal: 'Buy fruit at a street market', length: 3,
  turns: {
    start: {
      phrase: '¡Pásele, pásele! Hoy tengo mangos y aguacates muy buenos. ¿Qué va a llevar?',
      meaning: 'Step right up! Today I have really good mangoes and avocados. What will you have?',
      task: 'Buy mangoes or avocados.',
      hint: '“Unos mangos” means “some mangoes”. Ask with “¿Me da…?”.',
      options: [
        retry('Un kilo, por favor.', 'A kilo, please.', 'The amount is clear, but Pino still needs to know: a kilo of what?'),
        say('mangoes', '¿Me da unos mangos?', 'Can I have some mangoes?', 'quantity',
          'Unos mangos', 'Mangos', 'Los mangos', 'Quiero mangos', 'Quiero unos mangos', '¿Me da mangos?'),
        say('avocados', 'Unos aguacates, por favor.', 'Some avocados, please.', 'ripe',
          'Aguacates', 'Los aguacates', '¿Me da unos aguacates?', 'Quiero aguacates', 'Quiero unos aguacates'),
      ],
    },
    quantity: {
      phrase: '¡Están bien dulces! ¿Cuántos quiere?', meaning: 'They’re really sweet! How many would you like?',
      task: 'Take three or four mangoes.',
      hint: 'Three is “tres”, four is “cuatro”. The number on its own is enough.',
      options: [
        say('three', 'Tres, por favor.', 'Three, please.', 'three', 'Tres mangos', 'Quiero tres', '¿Me da tres?', 'Deme tres'),
        say('four', 'Cuatro mangos, gracias.', 'Four mangoes, thanks.', 'four', 'Cuatro', 'Quiero cuatro', '¿Me da cuatro?', 'Deme cuatro'),
        retry('Tres pesos.', 'Three pesos.', 'That’s a price. “¿Cuántos?” asks how many you’d like.'),
      ],
    },
    ripe: {
      phrase: '¿Son para hoy o para mañana?', meaning: 'Are they for today or for tomorrow?',
      task: 'Say when you’ll eat the avocados.',
      hint: 'Vendors ask this to pick ripe or firmer avocados. Answer “para hoy” or “para mañana”.',
      options: [
        say('today', 'Para hoy, por favor.', 'For today, please.', 'today', 'Hoy', 'Son para hoy'),
        retry('Hoy es sábado.', 'Today is Saturday.', 'That’s just the day. Say when you’ll eat them: “para hoy” or “para mañana”.'),
        say('tomorrow', 'Para mañana.', 'For tomorrow.', 'tomorrow', 'Mañana', 'Son para mañana'),
      ],
    },
    three: atStall('Aquí tiene tres mangos. ¿Algo más?', 'Here are three mangoes. Anything else?', ['treinta', 'thirty']),
    four: atStall('Aquí tiene cuatro mangos. ¿Algo más?', 'Here are four mangoes. Anything else?', ['cuarenta', 'forty']),
    today: atStall('Estos están listos para hoy. ¿Algo más?', 'These are ready to eat today. Anything else?', ['cincuenta', 'fifty']),
    tomorrow: atStall('Estos van a estar perfectos mañana. ¿Algo más?', 'These will be perfect tomorrow. Anything else?', ['cuarenta', 'forty']),
  },
}

function tickets(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} ¿Cuántos boletos necesita?`, meaning: `${meaning} How many tickets do you need?`,
    task: 'Buy one or two tickets.',
    hint: '“Uno” is one ticket. For two, say “dos boletos”.',
    options: [
      say('one', 'Uno, por favor.', 'One, please.', 'one', 'Un boleto', 'Solo uno', 'Nada más uno'),
      retry('A las dos.', 'At two.', '“A las dos” is a time. For the number of tickets, just say “dos”.'),
      say('two', 'Dos boletos, gracias.', 'Two tickets, thanks.', 'two', 'Dos', 'Quiero dos boletos'),
    ],
  }
}

function atStation(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} ¿Algo más?`, meaning: `${meaning} Anything else?`,
    task: 'Ask which platform the bus leaves from, or where the restrooms are.',
    hint: '“¿De qué andén…?” means “From which platform…?”. Restrooms are “los baños”.',
    options: [
      retry('¿De dónde viene el autobús?', 'Where is the bus coming from?', '“Viene” asks where it’s coming from. “Sale” means “leaves”.'),
      say('platform', '¿De qué andén sale?', 'Which platform does it leave from?',
        { phrase: 'Del andén cinco. ¡Buen viaje!', meaning: 'From platform five. Have a good trip!' },
        '¿De qué andén sale el autobús?', '¿Qué andén?', '¿Cuál andén?', '¿De cuál andén sale?', '¿En qué andén?'),
      say('restroom', '¿Dónde están los baños?', 'Where are the restrooms?',
        { phrase: 'Al fondo, a la derecha. ¡Buen viaje!', meaning: 'At the back, on the right. Have a good trip!' },
        '¿Dónde está el baño?', '¿Hay baños?', '¿Los baños?', '¿Dónde hay un baño?', '¿Dónde están los sanitarios?'),
    ],
  }
}

const station: Scenario = {
  id: 'station', icon: 'station', title: 'At the bus station', goal: 'Buy a bus ticket', length: 4,
  turns: {
    start: {
      phrase: '¡Buenos días! ¿A dónde va?', meaning: 'Good morning! Where are you going?',
      task: 'Go to Guanajuato or to Puebla.',
      hint: 'Put “a” before the city: “a Guanajuato”, “a Puebla”. “Voy” means “I’m going”.',
      options: [
        say('guanajuato', 'Voy a Guanajuato.', 'I’m going to Guanajuato.', 'guanajuato',
          'A Guanajuato', 'Guanajuato', 'Para Guanajuato', 'Voy para Guanajuato', 'Un boleto a Guanajuato',
          'Un boleto para Guanajuato', 'Quiero ir a Guanajuato'),
        say('puebla', 'A Puebla, por favor.', 'To Puebla, please.', 'puebla',
          'Voy a Puebla', 'Puebla', 'Para Puebla', 'Voy para Puebla', 'Un boleto a Puebla', 'Un boleto para Puebla', 'Quiero ir a Puebla'),
        retry('Vengo de Puebla.', 'I’m coming from Puebla.', '“Vengo de” says where you’re coming from. Tell Pino where you’re going.'),
      ],
    },
    guanajuato: {
      phrase: 'Para Guanajuato hay un autobús de día y uno de noche. ¿Cuál prefiere?',
      meaning: 'To Guanajuato, there’s a day bus and a night bus. Which one do you prefer?',
      task: 'Choose the day bus or the night bus.',
      hint: '“El de día” is the day one, “el de noche” is the night one.',
      options: [
        say('day', 'El de día, por favor.', 'The day one, please.', 'day', 'De día', 'El autobús de día', 'Prefiero el de día'),
        retry('Un boleto redondo.', 'A round-trip ticket.', 'Pino asked which bus you want, not which ticket. Choose “el de día” or “el de noche”.'),
        say('night', 'El de noche.', 'The night one.', 'night', 'De noche', 'El autobús de noche', 'Prefiero el de noche'),
      ],
    },
    puebla: {
      phrase: 'A Puebla sale un autobús a las ocho y otro a las diez. ¿Cuál quiere?',
      meaning: 'One bus to Puebla leaves at eight and another at ten. Which one would you like?',
      task: 'Take the bus at eight or at ten.',
      hint: '“A las ocho” means “at eight”. “El de las diez” is “the one at ten”.',
      options: [
        say('eight', 'El de las ocho.', 'The one at eight.', 'eight', 'A las ocho', 'El autobús de las ocho'),
        retry('Son las diez.', 'It’s ten o’clock.', 'That’s the time right now. Use “a las” to say when you want to leave.'),
        say('ten', 'A las diez, por favor.', 'At ten, please.', 'ten', 'El de las diez', 'El autobús de las diez'),
      ],
    },
    day: tickets('Muy bien, el de día a Guanajuato.', 'Very good, the day bus to Guanajuato.'),
    night: tickets('Perfecto, el de noche a Guanajuato.', 'Perfect, the night bus to Guanajuato.'),
    eight: tickets('Puebla a las ocho.', 'Puebla at eight.'),
    ten: tickets('Puebla a las diez.', 'Puebla at ten.'),
    one: atStation('Aquí tiene su boleto.', 'Here’s your ticket.'),
    two: atStation('Aquí tiene sus boletos.', 'Here are your tickets.'),
  },
}

function breakfast(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} El desayuno está incluido.`, meaning: `${meaning} Breakfast is included.`,
    task: 'Ask when or where breakfast is served.',
    hint: '“¿A qué hora…?” asks for the time, “¿Dónde…?” for the place. “Sirven” means “they serve”.',
    options: [
      say('time', '¿A qué hora es el desayuno?', 'What time is breakfast?', 'time',
        '¿A qué hora?', '¿A qué hora es?', '¿Cuándo es el desayuno?', '¿A qué hora empieza el desayuno?', '¿A qué hora sirven el desayuno?'),
      retry('¿Cuánto cuesta el desayuno?', 'How much is breakfast?', 'Breakfast is already included. Ask about the time or the place.'),
      say('place', '¿Dónde sirven el desayuno?', 'Where is breakfast served?', 'place',
        '¿Dónde?', '¿Dónde está el comedor?', '¿Dónde es el desayuno?', '¿Dónde se desayuna?', '¿En dónde sirven el desayuno?'),
    ],
  }
}

function key(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} Aquí tiene la llave de la habitación doce.`, meaning: `${meaning} Here’s the key to room twelve.`,
    task: 'Say thank you or ask where the elevator is.',
    hint: '“Muchas gracias” means “thank you very much”. An elevator is “el elevador”.',
    options: [
      say('thanks', '¡Muchas gracias!', 'Thank you very much!',
        { phrase: 'De nada. ¡Que disfrute su estancia!', meaning: 'You’re welcome. Enjoy your stay!' },
        'Gracias', 'Mil gracias', 'Gracias, muy amable', 'Gracias, buenas noches', 'Muy amable'),
      say('elevator', '¿Dónde está el elevador?', 'Where is the elevator?',
        { phrase: 'Al fondo, a la izquierda. ¡Que disfrute su estancia!', meaning: 'At the back, on the left. Enjoy your stay!' },
        '¿Dónde queda el elevador?', '¿Hay elevador?', 'Gracias, ¿dónde está el elevador?', '¿El elevador?'),
      retry('¿Dónde está la llave?', 'Where is the key?', 'You just got the “llave”. Say thanks or ask about the elevator.'),
    ],
  }
}

const hotel: Scenario = {
  id: 'hotel', icon: 'hotel', title: 'At the hotel', goal: 'Check in and ask questions', length: 4,
  turns: {
    start: {
      phrase: 'Buenas noches. ¿Tiene una reservación?', meaning: 'Good evening. Do you have a reservation?',
      task: 'Give the name Smith, or ask for a free room.',
      hint: '“A nombre de Smith” means “under the name Smith”. “¿Tiene una habitación libre?” asks for a free room.',
      options: [
        say('booked', 'Sí, a nombre de Smith.', 'Yes, under the name Smith.', 'nights',
          'A nombre de Smith', 'Tengo una reservación a nombre de Smith', 'Sí, soy Smith', 'Sí, de Smith', 'Smith'),
        retry('Sí, tengo un boleto.', 'Yes, I have a ticket.', 'A “boleto” is a ticket for the bus. At a hotel, you need a “reservación”.'),
        say('walkIn', 'No. ¿Tiene una habitación libre?', 'No. Do you have a free room?', 'room',
          '¿Tiene una habitación libre?', '¿Hay una habitación libre?', 'No, ¿hay habitaciones?', '¿Tiene habitaciones?',
          '¿Tiene un cuarto libre?', '¿Tiene cuartos?', 'Quisiera una habitación', 'No, quisiera una habitación'),
      ],
    },
    nights: {
      phrase: 'Smith, aquí está. Por dos noches, ¿verdad?', meaning: 'Smith, here it is. For two nights, right?',
      task: 'Confirm two nights or change it to three.',
      hint: '“Exacto” means “exactly”. For three nights, say “por tres noches”.',
      options: [
        retry('Para tres personas.', 'For three people.', '“Personas” are guests. Pino is asking how many nights you’re staying.'),
        say('two', 'Sí, exacto.', 'Yes, exactly.', 'two', 'Sí', 'Exacto', 'Correcto', 'Dos noches', 'Por dos noches', 'Sí, por dos noches', 'Sí, dos noches'),
        say('three', 'No, por tres noches.', 'No, for three nights.', 'three', 'Tres noches', 'Por tres noches', 'No, tres noches'),
      ],
    },
    room: {
      phrase: '¡Sí! ¿Quiere una habitación sencilla o doble?', meaning: 'Yes! Would you like a single or a double room?',
      task: 'Choose a single or a double room.',
      hint: '“Sencilla” is for one person, “doble” for two.',
      options: [
        say('single', 'Una sencilla, por favor.', 'A single, please.', 'single',
          'Una habitación sencilla', 'Sencilla', 'Quiero una sencilla', 'Quisiera una sencilla'),
        retry('Dos habitaciones, por favor.', 'Two rooms, please.', 'Pino is asking about one room. “Una doble” is one room for two people.'),
        say('double', 'Una habitación doble.', 'A double room.', 'double', 'Una doble', 'Doble', 'Quiero una doble', 'Quisiera una habitación doble'),
      ],
    },
    two: breakfast('Muy bien, dos noches.', 'Very good, two nights.'),
    three: breakfast('Claro, agrego una noche.', 'Sure, I’ll add a night.'),
    single: breakfast('La sencilla cuesta ochocientos pesos.', 'The single costs eight hundred pesos.'),
    double: breakfast('La doble cuesta mil pesos.', 'The double costs a thousand pesos.'),
    time: key('De siete a diez.', 'From seven to ten.'),
    place: key('En el comedor, en la planta baja.', 'In the dining room, on the ground floor.'),
  },
}

function route(phrase: string, meaning: string): Turn {
  return {
    phrase, meaning,
    task: 'Ask how long it takes on foot, or whether there’s a bus.',
    hint: '“¿Cuánto tiempo…?” asks how long. “¿Hay…?” asks if there is something. In Mexico, a city bus is often called a “camión”.',
    options: [
      say('walk', '¿Cuánto tiempo se hace a pie?', 'How long does it take on foot?', 'walk',
        '¿Cuánto tiempo?', '¿Cuánto se hace a pie?', '¿Cuánto tiempo se tarda a pie?', '¿Cuánto tiempo caminando?', '¿Está lejos?'),
      say('bus', '¿Hay un autobús?', 'Is there a bus?', 'bus',
        '¿Hay autobús?', '¿Hay camión?', '¿Hay un camión?', '¿Puedo tomar un autobús?', '¿Pasa un camión?'),
      retry('¿Cuánto cuesta?', 'How much is it?', '“Cuesta” asks about a price. Ask how long it takes or whether there’s a bus.'),
    ],
  }
}

function accompany(phrase: string, meaning: string): Turn {
  return {
    phrase, meaning,
    task: 'Accept Pino’s offer or say no politely.',
    hint: '“¡Sí, claro!” means “Yes, sure!”. “No, gracias” is a polite no.',
    options: [
      retry('¡Te acompaño!', 'I’ll go with you!', 'That’s you offering to come along. Pino is the one offering to go with you.'),
      say('yes', '¡Sí, claro!', 'Yes, sure!',
        { phrase: '¡Entonces vamos juntos!', meaning: 'Then let’s go together!' },
        'Sí', 'Claro', '¡Claro que sí!', 'Órale', 'Va'),
      say('no', 'No, gracias.', 'No, thanks.',
        { phrase: 'De acuerdo. ¡Que te vaya bien!', meaning: 'All right. Take care!' },
        'No es necesario', 'No hace falta'),
    ],
  }
}

const directions: Scenario = {
  id: 'directions', icon: 'directions', title: 'In town', goal: 'Ask for directions', length: 4,
  turns: {
    start: {
      phrase: '¡Hola! ¿Te ayudo?', meaning: 'Hi! Can I help you?',
      task: 'Ask the way to the museum or to the main square.',
      hint: '“¿Cómo llego…?” means “How do I get…?”. Add “al museo” or “al zócalo”.',
      options: [
        say('museum', '¿Cómo llego al museo?', 'How do I get to the museum?', 'museum',
          '¿Dónde está el museo?', '¿Dónde queda el museo?', 'Busco el museo', 'Quiero ir al museo'),
        retry('Vengo del museo.', 'I’m coming from the museum.', '“Del museo” means “from the museum”. You’re looking for the way there.'),
        say('zocalo', '¿Dónde está el zócalo?', 'Where is the main square?', 'zocalo',
          '¿Cómo llego al zócalo?', '¿Dónde queda el zócalo?', 'Busco el zócalo', 'Quiero ir al zócalo'),
      ],
    },
    museum: {
      phrase: 'Para el museo, da vuelta a la derecha después del puente.', meaning: 'For the museum, turn right after the bridge.',
      task: 'Check the direction, or ask Pino to repeat it.',
      hint: '“A la derecha” means “to the right”. “¿Puedes repetir?” asks Pino to say it again.',
      options: [
        retry('A la izquierda, ¿verdad?', 'To the left, correct?', '“Izquierda” is left. After the bridge, you turn right.'),
        say('right', 'A la derecha, ¿verdad?', 'To the right, correct?', 'right',
          'A la derecha', 'Doy vuelta a la derecha', 'Después del puente, a la derecha'),
        say('repeat', '¿Puedes repetir?', 'Can you repeat that?', 'bridge',
          'Repite, por favor', '¿Puedes repetirlo?', '¿Puede repetir?', '¿Cómo?', '¿Mande?', 'Perdón, ¿puedes repetir?', '¿Me lo repites?'),
      ],
    },
    zocalo: {
      phrase: 'Para el zócalo, da vuelta a la izquierda después de la farmacia.', meaning: 'For the main square, turn left after the pharmacy.',
      task: 'Check the direction, or ask Pino to repeat it.',
      hint: '“A la izquierda” means “to the left”. “¿Puedes repetir?” means “Can you repeat that?”.',
      options: [
        say('repeat', '¿Puedes repetir, por favor?', 'Can you repeat that, please?', 'pharmacy',
          'Repite, por favor', '¿Puedes repetirlo?', '¿Puede repetir?', '¿Cómo?', '¿Mande?', 'Perdón, ¿puedes repetir?', '¿Me lo repites?'),
        retry('A la derecha, ¿verdad?', 'To the right, correct?', '“Derecha” is right. After the pharmacy, you turn left.'),
        say('left', 'A la izquierda, ¿verdad?', 'To the left, correct?', 'left',
          'A la izquierda', 'Doy vuelta a la izquierda', 'Después de la farmacia, a la izquierda'),
      ],
    },
    right: route('¡Exacto! El museo está a la derecha.', 'Exactly! The museum is on the right.'),
    bridge: route('¡Claro! Primero el puente, luego a la derecha.', 'Sure! First the bridge, then right.'),
    left: route('¡Sí! El zócalo está a la izquierda.', 'Yes! The main square is on the left.'),
    pharmacy: route('¡Claro! Después de la farmacia, a la izquierda.', 'Sure! After the pharmacy, turn left.'),
    walk: accompany('Son diez minutos a pie. ¿Te acompaño?', 'It’s ten minutes on foot. Shall I go with you?'),
    bus: accompany('Sí, el camión número tres. ¿Te acompaño a la parada?', 'Yes, bus number three. Shall I walk you to the stop?'),
  },
}

function meetingTime(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} ¿Nos vemos a las cinco o a las seis?`, meaning: `${meaning} Shall we meet at five or at six?`,
    task: 'Suggest five or six o’clock.',
    hint: '“A las” goes before the time. Five is “cinco”, six is “seis”.',
    options: [
      say('five', 'A las cinco está bien.', 'Five o’clock is fine.', 'five', 'A las cinco', 'Nos vemos a las cinco'),
      retry('En seis horas.', 'In six hours.', '“En seis horas” is how long to wait. “A las seis” means at six o’clock.'),
      say('six', '¡A las seis!', 'At six!', 'six', 'A las seis está bien', 'Nos vemos a las seis'),
    ],
  }
}

function meetingPlace(phrase: string, meaning: string): Turn {
  return {
    phrase: `${phrase} ¿Dónde nos vemos?`, meaning: `${meaning} Where should we meet?`,
    task: 'Meet Pino at the bus stop or in front of your house.',
    hint: 'A bus stop is “la parada del camión”. “Enfrente de mi casa” means “in front of my house”.',
    options: [
      say('stop', 'En la parada del camión.', 'At the bus stop.',
        { phrase: '¡Perfecto! Te espero en la parada. ¡Nos vemos al rato!', meaning: 'Perfect! I’ll wait for you at the stop. See you in a bit!' },
        'En la parada', 'En la parada del autobús', 'Nos vemos en la parada', 'Nos vemos en la parada del camión'),
      say('home', 'Enfrente de mi casa.', 'In front of my house.',
        { phrase: '¡Sale! Paso por ti. ¡Nos vemos al rato!', meaning: 'Okay! I’ll come get you. See you in a bit!' },
        'Nos vemos enfrente de mi casa', 'En mi casa', 'Afuera de mi casa', 'Frente a mi casa'),
      retry('Me voy a mi casa.', 'I’m going home.', 'That just says where you’re going. Tell Pino a place to meet.'),
    ],
  }
}

const plans: Scenario = {
  id: 'plans', icon: 'plans', title: 'Plans with Pino', goal: 'Plan an afternoon together', length: 4,
  turns: {
    start: {
      phrase: '¡Hola! ¿Qué hacemos esta tarde?', meaning: 'Hi! What should we do this afternoon?',
      task: 'Suggest going to the movies or to the park.',
      hint: '“¿Vamos…?” makes a suggestion. Add “al cine” or “al parque”.',
      options: [
        retry('Estoy en el cine.', 'I’m at the movie theater.', 'That says where you are right now. “¿Vamos…?” makes a suggestion.'),
        say('cinema', '¿Vamos al cine?', 'Shall we go to the movies?', 'cinema',
          'Al cine', '¿Quieres ir al cine?', '¿Por qué no vamos al cine?', 'Podemos ir al cine'),
        say('park', '¿Vamos al parque?', 'Shall we go to the park?', 'park',
          'Al parque', '¿Quieres ir al parque?', '¿Por qué no vamos al parque?', 'Podemos ir al parque'),
      ],
    },
    cinema: {
      phrase: '¡Qué buena idea! ¿Una comedia o una de acción?', meaning: 'Great idea! A comedy or an action movie?',
      task: 'Pick a comedy or an action movie.',
      hint: '“Prefiero” means “I prefer”. Add the kind of movie from Pino’s question.',
      options: [
        say('comedy', 'Prefiero una comedia.', 'I’d rather see a comedy.', 'comedy', 'Una comedia', 'Comedia'),
        say('action', '¡Una de acción!', 'An action movie!', 'action', 'Prefiero una de acción', 'Acción', 'De acción', 'Una película de acción'),
        retry('Es un cine.', 'It’s a movie theater.', '“Cine” is the place. Pino is asking what kind of movie.'),
      ],
    },
    park: {
      phrase: '¡Sale! ¿Llevo el balón o un libro?', meaning: 'Okay! Should I bring the ball or a book?',
      task: 'Ask Pino to bring the ball or a book.',
      hint: '“Trae…” means “Bring…”. “El balón” is the ball.',
      options: [
        say('ball', '¡Trae el balón!', 'Bring the ball!', 'ball', 'El balón', 'Sí, trae el balón', '¿Puedes traer el balón?', 'Lleva el balón'),
        retry('Traigo el balón.', 'I’ll bring the ball.', '“Traigo” means “I’ll bring”. With “trae”, you ask Pino to bring it.'),
        say('book', 'Un libro, por favor.', 'A book, please.', 'book', 'Trae un libro', 'El libro', '¿Puedes traer un libro?', 'Lleva un libro'),
      ],
    },
    comedy: meetingTime('¡Perfecto, una comedia!', 'Perfect, a comedy!'),
    action: meetingTime('¡Me encantan las películas de acción!', 'I love action movies!'),
    ball: meetingTime('¡Perfecto, llevo el balón!', 'Perfect, I’ll bring the ball!'),
    book: meetingTime('¡Buena idea, leemos bajo un árbol!', 'Good idea, we’ll read under a tree!'),
    five: meetingPlace('Muy bien, ¡a las cinco!', 'Very good, at five!'),
    six: meetingPlace('De acuerdo, ¡a las seis!', 'Agreed, at six!'),
  },
}

export const talks: Scenario[] = [cafe, market, station, hotel, directions, plans]
