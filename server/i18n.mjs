// Public server messages in the interface languages. German is the default.
export const languages = ['de', 'en', 'it']

export const messages = {
  // Request handling
  origin: {
    de: 'Anfragen von anderen Websites sind nicht erlaubt.',
    en: 'Requests from other websites are not allowed.',
    it: 'Le richieste da altri siti web non sono consentite.',
  },
  tooMany: {
    de: 'Zu viele Anfragen. Bitte warte einen Moment.',
    en: 'Too many requests. Please wait a moment.',
    it: 'Troppe richieste. Aspetta un momento.',
  },
  busy: {
    de: 'Bitte versuche es gleich noch einmal.',
    en: 'Please try again in a moment.',
    it: 'Riprova tra un attimo.',
  },
  route: {
    de: 'Unbekannte API-Adresse.',
    en: 'Unknown API address.',
    it: 'Indirizzo API sconosciuto.',
  },
  method: {
    de: 'Diese Methode ist hier nicht erlaubt.',
    en: 'This method is not allowed here.',
    it: 'Questo metodo non è consentito qui.',
  },
  server: {
    de: 'Serverfehler. Bitte versuche es später erneut.',
    en: 'Server error. Please try again later.',
    it: 'Errore del server. Riprova più tardi.',
  },
  json: {
    de: 'Bitte sende JSON-Daten.',
    en: 'Please send JSON data.',
    it: 'Invia i dati in formato JSON.',
  },
  tooLarge: {
    de: 'Die gesendeten Daten sind zu groß.',
    en: 'The data you sent is too large.',
    it: 'I dati inviati sono troppo grandi.',
  },
  invalidJson: {
    de: 'Bitte sende ein gültiges JSON-Objekt.',
    en: 'Please send a valid JSON object.',
    it: 'Invia un oggetto JSON valido.',
  },

  // Accounts
  login: {
    de: 'Bitte melde dich an.',
    en: 'Please sign in.',
    it: 'Accedi per continuare.',
  },
  credentials: {
    de: 'Benutzername oder Passwort ist falsch.',
    en: 'The username or password is incorrect.',
    it: 'Nome utente o password errati.',
  },
  taken: {
    de: 'Dieser Benutzername ist schon vergeben.',
    en: 'This username is already taken.',
    it: 'Questo nome utente è già in uso.',
  },
  username: {
    de: 'Benutzername: 3–24 Zeichen aus A–Z, a–z, 0–9 und _.',
    en: 'Username: 3–24 characters from A–Z, a–z, 0–9 and _.',
    it: 'Nome utente: 3–24 caratteri tra A–Z, a–z, 0–9 e _.',
  },
  password: {
    de: 'Das Passwort muss 8–128 Zeichen lang sein und darf nicht nur Leerzeichen enthalten.',
    en: 'The password must be 8–128 characters long and cannot consist only of spaces.',
    it: 'La password deve avere 8–128 caratteri e non può contenere solo spazi.',
  },
  currentPassword: {
    de: 'Das aktuelle Passwort ist falsch.',
    en: 'The current password is incorrect.',
    it: 'La password attuale è errata.',
  },
  wrongPassword: {
    de: 'Das Passwort ist falsch.',
    en: 'The password is incorrect.',
    it: 'La password è errata.',
  },
  commonPassword: {
    de: 'Dieses Passwort ist zu leicht zu erraten. Bitte wähle ein anderes.',
    en: 'This password is too easy to guess. Please choose another one.',
    it: 'Questa password è troppo facile da indovinare. Scegline un’altra.',
  },
  passwordUsername: {
    de: 'Das Passwort darf nicht dein Benutzername sein.',
    en: 'Your password cannot be your username.',
    it: 'La password non può essere il tuo nome utente.',
  },
  registrationClosed: {
    de: 'Auf diesem Server können gerade keine neuen Konten erstellt werden.',
    en: 'New accounts cannot be created on this server at the moment.',
    it: 'Al momento non è possibile creare nuovi account su questo server.',
  },
  accountsFull: {
    de: 'Dieser Server hat die maximale Zahl an Konten erreicht.',
    en: 'This server has reached its maximum number of accounts.',
    it: 'Questo server ha raggiunto il numero massimo di account.',
  },
  registrationLimit: {
    de: 'Aus diesem Netzwerk wurden gerade viele Konten erstellt. Bitte versuche es später noch einmal.',
    en: 'Many accounts were created from this network recently. Please try again later.',
    it: 'Da questa rete sono stati creati molti account di recente. Riprova più tardi.',
  },
  cookies: {
    de: 'Dein Browser hat mehrere Sitzungs-Cookies gesendet. Bitte lösche die Cookies dieser Website und melde dich neu an.',
    en: 'Your browser sent more than one session cookie. Please delete this site’s cookies and sign in again.',
    it: 'Il browser ha inviato più cookie di sessione. Elimina i cookie di questo sito e accedi di nuovo.',
  },

  // Progress
  stale: {
    de: 'Der Lernstand wurde bereits geändert. Bitte lade ihn neu.',
    en: 'Your progress has already been changed. Please reload it.',
    it: 'I tuoi progressi sono già stati modificati. Ricaricali.',
  },
  revision: {
    de: 'Die Versionsnummer fehlt oder ist ungültig.',
    en: 'The revision number is missing or invalid.',
    it: 'Il numero di versione manca o non è valido.',
  },
  progress: {
    de: 'Der Lernstand ist ungültig.',
    en: 'The progress data is invalid.',
    it: 'I dati dei progressi non sono validi.',
  },
  days: {
    de: 'Die Tageswerte im Lernstand sind ungültig.',
    en: 'The daily values in the progress data are invalid.',
    it: 'I valori giornalieri dei progressi non sono validi.',
  },

  // Community
  query: {
    de: 'Der Suchbegriff ist zu lang.',
    en: 'The search term is too long.',
    it: 'Il termine di ricerca è troppo lungo.',
  },
  noAccount: {
    de: 'Dieses Konto wurde nicht gefunden.',
    en: 'This account was not found.',
    it: 'Questo account non è stato trovato.',
  },
  self: {
    de: 'Wähle ein anderes Konto aus.',
    en: 'Choose a different account.',
    it: 'Scegli un altro account.',
  },
  following: {
    de: 'Bitte gib an, ob du diesem Konto folgen möchtest.',
    en: 'Please say whether you want to follow this account.',
    it: 'Indica se vuoi seguire questo account.',
  },

  // Content reports
  report: {
    de: 'Die Meldung ist ungültig.',
    en: 'The report is invalid.',
    it: 'La segnalazione non è valida.',
  },
  reportReason: {
    de: 'Bitte wähle einen Grund für die Meldung.',
    en: 'Please choose a reason for the report.',
    it: 'Scegli un motivo per la segnalazione.',
  },
  reportComment: {
    de: 'Der Kommentar darf höchstens 1000 Zeichen lang sein und außer Zeilenumbrüchen keine Steuerzeichen enthalten.',
    en: 'The comment can be at most 1000 characters long and cannot contain control characters other than line breaks.',
    it: 'Il commento può avere al massimo 1000 caratteri e non può contenere caratteri di controllo diversi dagli a capo.',
  },
  reportLimit: {
    de: 'Zu viele Meldungen in der letzten Stunde. Bitte versuche es später noch einmal.',
    en: 'Too many reports in the last hour. Please try again later.',
    it: 'Troppe segnalazioni nell’ultima ora. Riprova più tardi.',
  },

  // Reminders
  subscription: {
    de: 'Die Push-Anmeldung ist ungültig.',
    en: 'The push subscription is invalid.',
    it: 'L’iscrizione alle notifiche push non è valida.',
  },
  pushService: {
    de: 'Dieser Push-Dienst wird nicht unterstützt.',
    en: 'This push service is not supported.',
    it: 'Questo servizio push non è supportato.',
  },
  reminderTime: {
    de: 'Bitte wähle eine Uhrzeit zwischen 00:00 und 22:59.',
    en: 'Please choose a time between 00:00 and 22:59.',
    it: 'Scegli un orario tra le 00:00 e le 22:59.',
  },
  timeZone: {
    de: 'Die Zeitzone ist ungültig.',
    en: 'The time zone is invalid.',
    it: 'Il fuso orario non è valido.',
  },
  language: {
    de: 'Diese Sprache wird nicht unterstützt.',
    en: 'This language is not supported.',
    it: 'Questa lingua non è supportata.',
  },
  day: {
    de: 'Das Datum ist ungültig.',
    en: 'The date is invalid.',
    it: 'La data non è valida.',
  },
  pushFull: {
    de: 'Dieser Server kann gerade keine weiteren Erinnerungen annehmen.',
    en: 'This server cannot accept any more reminders right now.',
    it: 'Al momento questo server non può accettare altri promemoria.',
  },
  pushLimit: {
    de: 'Zu viele neue Erinnerungen. Bitte versuche es morgen noch einmal.',
    en: 'Too many new reminder sign-ups. Please try again tomorrow.',
    it: 'Troppe nuove iscrizioni ai promemoria. Riprova domani.',
  },

  // Static files (plain text)
  address: {
    de: 'Ungültige Adresse.',
    en: 'Invalid address.',
    it: 'Indirizzo non valido.',
  },
  notFound: {
    de: 'Datei nicht gefunden.',
    en: 'File not found.',
    it: 'File non trovato.',
  },
  build: {
    de: 'Bitte zuerst npm run build ausführen.',
    en: 'Please run npm run build first.',
    it: 'Esegui prima npm run build.',
  },
  file: {
    de: 'Die Datei konnte nicht geladen werden.',
    en: 'The file could not be loaded.',
    it: 'Impossibile caricare il file.',
  },
}

const weight = /^q=(0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/i

/**
 * Picks de, en or it from an Accept-Language header: the highest weight wins,
 * ties keep header order. `*` stands for the default, German.
 */
export function pickLanguage(header) {
  if (typeof header !== 'string') return 'de'
  const ranges = []
  for (const [index, part] of header.split(',', 32).entries()) {
    const [range, ...params] = part.split(';').map(item => item.trim())
    let q = 1
    for (const param of params) {
      if (!/^q\s*=/i.test(param)) continue
      const match = weight.exec(param.replace(/\s+/g, ''))
      q = match ? Number(match[1]) : 0
    }
    const primary = range.toLowerCase().split(/[-_]/, 1)[0]
    if (q > 0 && (primary === '*' || languages.includes(primary))) ranges.push({ primary, q, index })
  }
  ranges.sort((a, b) => b.q - a.q || a.index - b.index)
  const best = ranges[0]?.primary
  return best && best !== '*' ? best : 'de'
}

export function translate(key, lang = 'de') {
  const entry = Object.hasOwn(messages, key) ? messages[key] : messages.server
  return entry[lang] ?? entry.de
}
