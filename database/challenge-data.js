// Kriptografijos CTF uzdaviniai

const challenges = [

    // LENGVI UZDAVINIAI

    {
        title: 'Caesar Cipher',
        description: 'Cezario šifru užkoduotas tekstas: fdhvdu_ghpr. Raidės pastumtos per 3 pozicijas pirmyn. Atkurk pradinį tekstą ir pateik CTF{atsakymas} formatu.',
        descriptionEn: 'Caesar cipher ciphertext: fdhvdu_ghpr. Letters were shifted 3 positions forward. Recover the original text and submit it as CTF{answer}.',
        category: 'Klasikiniai šifrai',
        difficulty: 'Lengvas',
        points: 100,
        flag: 'CTF{caesar_demo}'
    },
    {
        title: 'ROT13',
        description: 'Atkoduok ROT13 algoritmu užkoduotą tekstą: ebg_frperg. Atsakymą pateik CTF{atsakymas} formatu.',
        descriptionEn: 'Decode the ROT13 encoded text: ebg_frperg. Submit your answer as CTF{answer}.',
        category: 'Klasikiniai šifrai',
        difficulty: 'Lengvas',
        points: 100,
        flag: 'CTF{rot_secret}'
    },
    {
        title: 'Base64 Encoding',
        description: 'Atkoduok Base64 tekstą: YmFzZTY0X21hc3Rlcg==. Gautą tekstą pateik CTF{atsakymas} formatu.',
        descriptionEn: 'Decode the Base64 text: YmFzZTY0X21hc3Rlcg==. Submit the decoded text as CTF{answer}.',
        category: 'Kodavimas',
        difficulty: 'Lengvas',
        points: 100,
        flag: 'CTF{base64_master}'
    },
    {
        title: 'Hexadecimal Encoding',
        description: 'Paversk šešioliktainius ASCII kodus į tekstą: 68 65 78 5f 72 65 61 64 65 72. Atsakymą pateik CTF{atsakymas} formatu.',
        descriptionEn: 'Convert the hexadecimal ASCII codes into text: 68 65 78 5f 72 65 61 64 65 72. Submit the result as CTF{answer}.',
        category: 'Kodavimas',
        difficulty: 'Lengvas',
        points: 100,
        flag: 'CTF{hex_reader}'
    },
    {
        title: 'Atbash Cipher',
        description: 'Iššifruok tekstą nriili naudodamas Atbash šifrą. Šiame šifre anglų abėcėlė apverčiama: a=z, b=y, c=x. Atsakymą pateik CTF{atsakymas} formatu.',
        descriptionEn: 'Decrypt nriili using the Atbash cipher. The English alphabet is reversed: a=z, b=y, c=x. Submit the result as CTF{answer}.',
        category: 'Klasikiniai šifrai',
        difficulty: 'Lengvas',
        points: 100,
        flag: 'CTF{mirror}'
    },

    // VIDUTINIO SUNKUMO UZDAVINIAI

    {
        title: 'XOR Challenge',
        description: 'Užšifruoti baitai: 52 45 58 75 4e 4f 47 45 (HEX). Kiekvienam baitui pritaikyk XOR operaciją su raktu 0x2A ir rezultatą paversk ASCII tekstu. Pateik CTF{atsakymas}.',
        descriptionEn: 'Encrypted bytes: 52 45 58 75 4e 4f 47 45 (HEX). XOR each byte with the key 0x2A and convert the result to ASCII text. Submit CTF{answer}.',
        category: 'XOR',
        difficulty: 'Vidutinis',
        points: 200,
        flag: 'CTF{xor_demo}'
    },
    {
        title: 'Vigenere Cipher',
        description: 'Iššifruok tekstą smprryqqgflkq naudodamas Vigenere šifrą ir raktą LEMON. Naudok 26 raidžių anglų abėcėlę. Atsakymą mažosiomis raidėmis pateik CTF{atsakymas}.',
        descriptionEn: 'Decrypt smprryqqgflkq using the Vigenere cipher and the key LEMON. Use the 26-letter English alphabet. Submit the lowercase answer as CTF{answer}.',
        category: 'Klasikiniai šifrai',
        difficulty: 'Vidutinis',
        points: 200,
        flag: 'CTF{hiddenmessage}'
    },
    {
        title: 'Rail Fence Cipher',
        description: 'Tekstas rwetalasceiyr užšifruotas Rail Fence šifru naudojant 3 eilutes. Atkurk pradinę raidžių seką ir pateik CTF{atsakymas}.',
        descriptionEn: 'The text rwetalasceiyr was encrypted using the Rail Fence cipher with 3 rails. Recover the original letter sequence and submit CTF{answer}.',
        category: 'Klasikiniai šifrai',
        difficulty: 'Vidutinis',
        points: 200,
        flag: 'CTF{railwaysecret}'
    },
    {
        title: 'Substitution Cipher',
        description: 'Pradinė abėcėlė: abcdefghijklmnopqrstuvwxyz. Šifro abėcėlė: qwertyuiopasdfghjklzxcvbnm. Iššifruok tekstą ltektzdqh ir pateik CTF{atsakymas}.',
        descriptionEn: 'Original alphabet: abcdefghijklmnopqrstuvwxyz. Cipher alphabet: qwertyuiopasdfghjklzxcvbnm. Decrypt ltektzdqh and submit CTF{answer}.',
        category: 'Klasikiniai šifrai',
        difficulty: 'Vidutinis',
        points: 200,
        flag: 'CTF{secretmap}'
    },
    {
        title: 'Multiple Encodings',
        description: 'Pranešimas pirmiausia paverstas HEX tekstu, o tada užkoduotas Base64. Atkurk pradinį tekstą iš NmM2MTc5NjU3MjY1NjQ= ir pateik CTF{atsakymas}.',
        descriptionEn: 'A message was first converted to hexadecimal text and then encoded in Base64. Recover the original text from NmM2MTc5NjU3MjY1NjQ= and submit CTF{answer}.',
        category: 'Kodavimas',
        difficulty: 'Vidutinis',
        points: 200,
        flag: 'CTF{layered}'
    },

    // SUNKUS UZDAVINIAI

    {
        title: 'RSA Challenge',
        description: 'RSA viešasis raktas: n=3233, e=17. Užšifruoti ASCII simboliai: 2412, 1230, 1632, 119, 1773, 1313, 2271, 2185. Rask n pirminius daugiklius, apskaičiuok privatų eksponentą ir iššifruok simbolius. Pateik CTF{atsakymas}.',
        descriptionEn: 'RSA public key: n=3233, e=17. Encrypted ASCII characters: 2412, 1230, 1632, 119, 1773, 1313, 2271, 2185. Factor n, calculate the private exponent and decrypt the characters. Submit CTF{answer}.',
        category: 'RSA',
        difficulty: 'Sunkus',
        points: 300,
        flag: 'CTF{rsa_demo}'
    },
    {
        title: 'Affine Cipher',
        description: 'Tekstas qaxelipqizr užšifruotas afininiu šifru E(x)=(5x+8) mod 26. Naudok a=0, b=1, ..., z=25. Rask atvirkštinę funkciją, iššifruok tekstą ir pateik CTF{atsakymas}.',
        descriptionEn: 'The text qaxelipqizr was encrypted using the affine cipher E(x)=(5x+8) mod 26. Use a=0, b=1, ..., z=25. Find the inverse function, decrypt the text and submit CTF{answer}.',
        category: 'Klasikiniai šifrai',
        difficulty: 'Sunkus',
        points: 300,
        flag: 'CTF{modularmath}'
    },
    {
        title: 'Hill Cipher',
        description: 'Iššifruok tekstą kyetpbwwva naudodamas Hill šifrą. Rakto matricos eilutės: (3,3) ir (2,5). Raidžių poras laikyk stulpeliniais vektoriais, a=0, ..., z=25. Rask atvirkštinę matricą mod 26 ir pateik CTF{atsakymas}.',
        descriptionEn: 'Decrypt kyetpbwwva using the Hill cipher. The key matrix rows are (3,3) and (2,5). Treat letter pairs as column vectors, with a=0, ..., z=25. Find the inverse matrix modulo 26 and submit CTF{answer}.',
        category: 'Klasikiniai šifrai',
        difficulty: 'Sunkus',
        points: 300,
        flag: 'CTF{matrixcode}'
    },
    {
        title: 'Diffie-Hellman',
        description: 'Diffie-Hellman parametrai: p=23, g=5. Viešosios reikšmės: A=8 ir B=19. Rask bendrą slaptąjį raktą naudodamas šiuos mokomuosius parametrus. Atsakymą pateik CTF{skaicius}.',
        descriptionEn: 'Diffie-Hellman parameters: p=23, g=5. Public values: A=8 and B=19. Calculate the shared secret using these educational parameters. Submit CTF{number}.',
        category: 'Raktų apsikeitimas',
        difficulty: 'Sunkus',
        points: 300,
        flag: 'CTF{2}'
    },
    {
        title: 'Combined Cipher',
        description: 'Pradinis tekstas pirmiausia užšifruotas Vigenere šifru naudojant raktą ORBIT, o tada užkoduotas Base64. Gautas tekstas: dHpvaWVndmR6eGg=. Atkurk pradinį tekstą mažosiomis raidėmis ir pateik CTF{atsakymas}.',
        descriptionEn: 'The original message was encrypted using the Vigenere cipher with the key ORBIT and then encoded in Base64. The result is dHpvaWVndmR6eGg=. Recover the lowercase original text and submit CTF{answer}.',
        category: 'Kombinuoti šifrai',
        difficulty: 'Sunkus',
        points: 300,
        flag: 'CTF{finalsecret}'
    }
];

module.exports = challenges;
