import { bank, choice, gap, lesson, listen, match, pair, scene, speak, write } from '../author'
import type { Unit } from '../types'

const w = {
  hotel: pair('el hotel', 'the hotel'),
  room: pair('la habitación', 'the room'),
  single: pair('una habitación sencilla', 'a single room'),
  double: pair('una habitación doble', 'a double room'),
  night: pair('por una noche', 'for one night'),
  nights: pair('por dos noches', 'for two nights'),
  booking: pair('Tengo una reservación.', 'I have a reservation.'),
  name: pair('¿A nombre de quién?', 'Under what name?'),
  passport: pair('el pasaporte', 'the passport'),
  key: pair('la llave', 'the key'),
  second: pair('en el segundo piso', 'on the second floor'),
  elevator: pair('el elevador', 'the elevator'),
  stairs: pair('las escaleras', 'the stairs'),
  breakfast: pair('el desayuno', 'the breakfast'),
  included: pair('¿Está incluido el desayuno?', 'Is breakfast included?'),
  hours: pair('de siete a diez', 'from seven to ten'),
  bathroom: pair('el baño', 'the bathroom'),
  towel: pair('la toalla', 'the towel'),
  internet: pair('el internet', 'the internet'),
  password: pair('la contraseña', 'the password'),
  broken: pair('No funciona.', 'It doesn’t work.'),
  help: pair('¿Me puede ayudar?', 'Can you help me?'),
}

export const hotel: Unit = {
  id: 'hotel',
  title: 'Stay at a hotel',
  tips: [
    { title: 'Booking a room', text: '“Quisiera” is a polite way to say “I’d like”: “Quisiera una habitación doble.” Then say how long you’re staying: “por una noche” or “por dos noches”.' },
    { title: 'The ñ', text: '“Ñ” is a letter of its own and sounds like the ny in “canyon”. You know it from “mañana” and “español”, and here it is again: “baño” (bathroom), “contraseña” (password). Leaving off the ~ can change a word, so watch out for it.' },
    { title: 'When something doesn’t work', text: 'Put “no” right before the verb: “El internet no funciona.” In Mexico, you’ll also hear “No sirve.” Ask hotel staff for help with “¿Me puede ayudar?”. “Puede” is the polite “usted” form of “can you”.' },
  ],
  words: Object.values(w),
  lessons: [
    lesson('hotel-room', 'Choose a room', 'star', [
      choice(w.hotel, ['the room', 'the bus station'], '“Hotel” is spelled like in English, but the h is silent: “oh-TEHL”.'),
      choice(w.single, ['a double room', 'a single bed'], '“Habitación” is a room. “Sencilla” after it means it’s for one person.'),
      choice(w.double, ['two rooms', 'a single room'], 'A “habitación doble” is one room for two people, not two rooms.'),
      choice(w.night, ['for one day', 'for two nights'], 'You know “noche” from “¡Buenas noches!”. “Por” tells how long you stay.'),
      gap(w.nights, 'dos', ['una', 'un'], '“Noches” is plural, so you need a number bigger than one: “por dos noches”.'),
      bank(pair('Una habitación doble por dos noches.', 'A double room for two nights.'), ['sencilla', 'noche'], '“Doble” goes right after “habitación”. Then comes the length of your stay with “por”.'),
    ]),
    lesson('hotel-desk', 'At the front desk', 'star', [
      choice(w.booking, ['I’d like to make a reservation.', 'I’m looking for the hotel.'], '“Tengo” means “I have”, so you’ve already booked. Mexico says “reservación”; Spain says “reserva”.'),
      choice(w.name, ['For how many nights?', 'For how many people?'], 'At the front desk, “¿A nombre de quién?” asks whose name the booking is under.'),
      listen(pair('A nombre de Smith.', 'Under the name Smith.'), ['quién', 'habitación'], 'Answer with “A nombre de” and the name on the booking.'),
      choice(w.passport, ['the key', 'the suitcase'], 'At check-in, they may ask for “su pasaporte”, your passport.'),
      choice(w.key, ['the room', 'the stairs'], '“La llave” is the key. The double l sounds like y: “YAH-veh”.'),
      speak(pair('Buenas noches, tengo una reservación.', 'Good evening, I have a reservation.'), '“Reservación” is stressed on the last syllable: “reh-sehr-vah-SYOHN”.', 'Buenas noches, tengo reservación.', 'Buenas noches, tengo una reserva.'),
    ]),
    lesson('hotel-floor', 'Find your room', 'headphones', [
      choice(w.second, ['on the first floor', 'on the ground floor'], 'In Mexico, the ground floor is “la planta baja” (PB on elevator buttons). The floor above it is “el primer piso”, so “el segundo piso” is what Americans call the third floor.'),
      listen(pair('La habitación está en el segundo piso.', 'The room is on the second floor.'), ['primer', 'escaleras'], 'Listen for “en el segundo piso”. To say where something is, use “está”.'),
      choice(w.elevator, ['the stairs', 'the key'], 'In Mexico, an elevator is “el elevador”. In Spain, it’s “el ascensor”.'),
      choice(w.stairs, ['the elevator', 'the room door'], '“Las escaleras” is plural, just like “the stairs”.'),
      listen(pair('El elevador está a la derecha.', 'The elevator is on the right.'), ['izquierda', 'escaleras'], '“A la derecha” gives you the direction again, this time to the elevator.'),
      speak(pair('¿Dónde está el elevador?', 'Where is the elevator?'), 'Stress “DOHN” in “dónde” and “TAH” in “está”. Link “el” and “elevador” smoothly, and stress the end: “eh-leh-vah-DOHR”.', '¿Dónde queda el elevador?'),
    ]),
    lesson('hotel-breakfast', 'Still time for breakfast?', 'book', [
      choice(w.breakfast, ['the lunch', 'the dinner'], '“El desayuno” is breakfast. “Desayunar” means “to have breakfast”.'),
      scene('story', [
        w.included,
        pair('Sí, el desayuno es de siete a diez.', 'Yes, breakfast is from seven to ten.'),
        pair('Ana mira su celular. ¡Son las nueve y media!', 'Ana looks at her phone. It’s nine thirty!'),
      ], 'How much time does Ana have left for breakfast?', 'Half an hour.', ['One hour.', 'Two hours.'], '“Las nueve y media” is 9:30. Breakfast ends at ten, so Ana has thirty minutes.'),
      gap(w.included, 'incluido', ['incluida', 'incluidos'], '“Desayuno” is masculine and singular, so the ending is -o: “incluido”.'),
      scene('story', [
        pair('Ana espera el elevador.', 'Ana waits for the elevator.'),
        pair('No funciona. Ana baja por las escaleras.', 'It doesn’t work. Ana takes the stairs down.'),
        pair('En el comedor todavía hay chilaquiles.', 'There are still chilaquiles in the dining room.'),
        pair('¡Qué suerte!', 'How lucky!'),
      ], 'Why does Ana take the stairs?', 'The elevator is broken.', ['She’s looking for her key.', 'The elevator is full.'], '“No funciona” is about the elevator. “No” goes right before the verb.'),
      bank(w.hours, ['del', 'las'], '“De” starts the time span and “a” ends it.'),
      speak(w.included, 'Stress the “ee” in “incluido”: “een-kloo-EE-doh”. Let your voice go up at the end.', '¿El desayuno está incluido?', '¿Incluye el desayuno?'),
    ]),
    lesson('hotel-help', 'Ask for help', 'talk', [
      choice(w.bathroom, ['the bed', 'the key'], '“Ñ” sounds like the ny in “canyon”: “BAH-nyoh”. You also ask “¿Dónde está el baño?” for the restroom.'),
      choice(w.towel, ['the elevator', 'the suitcase'], '“Toalla” sounds a bit like “towel”. The double l sounds like y: “toh-AH-yah”.'),
      scene('dialogue', [
        pair('Disculpe, no hay toallas en el baño.', 'Excuse me, there are no towels in the bathroom.'),
        pair('¿En qué habitación?', 'Which room?'),
      ], 'Say room number eight.', 'En la habitación ocho.', ['En la habitación siete.', 'En el segundo piso.'], 'Say “la habitación” and the number. “Ocho” is eight.'),
      choice(w.help, ['Can I help you?', 'Can you repeat that?'], '“¿Me puede ayudar?” uses the polite “usted” form. “Me” shows who needs help.'),
      scene('dialogue', [
        pair('El internet no funciona. ¿Me puede ayudar?', 'The internet doesn’t work. Can you help me?'),
        pair('¿Tiene la contraseña?', 'Do you have the password?'),
      ], 'You don’t have the password. Ask for it.', 'No, ¿me da la contraseña, por favor?', ['Sí, tengo la contraseña.', 'No, ¿me da la llave, por favor?'], '“¿Me da…?” is the polite “Can I have…?” from the café. “La llave” would be the room key.'),
      speak(w.broken, '“No” goes right before “funciona”. With these two words, you can report almost any problem.'),
    ]),
    lesson('hotel-review', 'Your stay', 'trophy', [
      match([w.key, w.room, w.internet, w.password], '“La llave” opens the door. You need “la contraseña” to get on the internet.'),
      listen(pair('Por dos noches, en una habitación sencilla.', 'For two nights, in a single room.'), ['noche', 'doble'], '“Dos” counts the nights. “Sencilla” describes the room.'),
      write(w.booking, '“Tengo una reservación” is the word-for-word translation. In Spain, you’d say “reserva”.',
        'Tengo una reserva.', 'Yo tengo una reservación.', 'Hice una reservación.', 'Tengo reservación.'),
      gap(pair('Las escaleras están a la izquierda.', 'The stairs are on the left.'), 'están', ['está', 'estás'], '“Las escaleras” is plural, so the verb is “están”.'),
      bank(pair('El internet no funciona.', 'The internet doesn’t work.'), ['la', 'llave'], '“No” goes right before the verb.', 'No funciona el internet.'),
      speak(w.help, 'Spanish verbs like “ayudar” (to help) are stressed on the last syllable: “ah-yoo-DAHR”.', '¿Me podría ayudar?', '¿Puede ayudarme?'),
    ]),
  ],
}
