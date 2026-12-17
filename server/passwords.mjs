// Passwords of 8+ characters that top the published leak lists, plus local favourites.
// New passwords may not be one of these (compared in lower case). Existing accounts keep working.
export const commonPasswords = new Set(`
password password1 password12 password123 password1234 passw0rd p@ssw0rd p@ssword passwort passwort1
passwort123 contraseña contrasena motdepasse 12345678 123456789 1234567890 12345678910 0123456789
01234567 987654321 87654321 9876543210 11111111 111111111 1111111111 00000000 000000000 0000000000
22222222 33333333 55555555 66666666 77777777 88888888 99999999 12341234 12121212 11223344 12344321
123123123 1234512345 147258369 123456123 1q2w3e4r 1q2w3e4r5t 1q2w3e4r5t6y 1qaz2wsx 1qazxsw2 q1w2e3r4
q1w2e3r4t5 1234qwer qwer1234 qwertyui qwertyuiop qwerty12 qwerty123 qwerty1234 qwertzui qwertzuiop
asdfghjk asdfghjkl asdf1234 zxcvbnm1 abc12345 abcd1234 abcdefgh abcdefg1 aa123456 a1234567 a12345678
iloveyou iloveyou1 iloveyou2 sunshine sunshine1 princess princess1 football football1 baseball
baseball1 superman starwars whatever trustno1 welcome1 welcome123 letmein1 computer internet michelle
jennifer jordan23 charlie1 freedom1 monkey12 shadow12 master12 dragon12 liverpool chelsea1 arsenal1
manchester barcelona realmadrid juventus forzainter forzamilan forzanapoli forzaroma forzajuve
hallo123 hallohallo ichliebedich fussball fußball schalke04 borussia deutschland sonnenschein
schmetterling geheim123 geheimnis ciaociao ciao1234 tiamo123 tiamotanto amoremio amore123 tequiero
teamo123 parlino parlino1 parlino123 duolingo duolingo1 italiano italiano1 deutsch1 english1
`.trim().split(/\s+/))
