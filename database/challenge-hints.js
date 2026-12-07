// Kriptografijos uzdaviniu uzuominos

const challengeHints = {

    'Caesar Cipher': [
        {
            lt: 'Pagalvok, kuria kryptimi reikia pastumti raides.',
            en: 'Think about which direction to shift the letters.'
        },
        {
            lt: 'Kiekvieną raidę pastumk per 3 pozicijas atgal. Skaičių nekeisk.',
            en: 'Shift each letter 3 positions backwards. Leave digits unchanged.'
        }
    ],

    'ROT13': [
        {
            lt: 'Anglų abėcėlėje yra 26 raidės.',
            en: 'The English alphabet contains 26 letters.'
        },
        {
            lt: 'Du kartus pritaikius ROT13 gaunamas pradinis tekstas.',
            en: 'Applying ROT13 twice restores the original text.'
        }
    ],

    'Base64 Encoding': [
        {
            lt: 'Base64 yra kodavimo, o ne šifravimo metodas.',
            en: 'Base64 is an encoding method, not an encryption method.'
        },
        {
            lt: 'Pabandyk Base64 dekodavimo funkciją.',
            en: 'Try using a Base64 decoding function.'
        }
    ],


    // LENGVI UZDAVINIAI

    'Hexadecimal Encoding': [
        {
            lt: 'Kiekviena šešioliktainių simbolių pora atitinka vieną baitą.',
            en: 'Each pair of hexadecimal characters represents one byte.'
        },
        {
            lt: 'Paversk kiekvieną baitą į ASCII simbolį.',
            en: 'Convert each byte into an ASCII character.'
        }
    ],

    'Atbash Cipher': [
        {
            lt: 'Palygink įprastą ir atvirkštinę abėcėlę.',
            en: 'Compare the normal and reversed alphabets.'
        },
        {
            lt: 'Jeigu raidės indeksas yra x, naudok formulę 25 - x.',
            en: 'If the letter index is x, use the formula 25 - x.'
        }
    ],

    'Unknown Encoding': [
        {
            lt: 'Atkreipk dėmesį į naudojamų simbolių rinkinį.',
            en: 'Pay attention to the character set.'
        },
        {
            lt: 'Palygink Base32 ir Base64 kodavimo formatus.',
            en: 'Compare the Base32 and Base64 encoding formats.'
        }
    ],

    'Hidden in Plain Sight': [
        {
            lt: 'Svarbus ne tik teksto turinys, bet ir jo struktūra.',
            en: 'The structure of the text is as important as its content.'
        },
        {
            lt: 'Atkreipk dėmesį į pirmąsias kiekvienos eilutės raides.',
            en: 'Pay attention to the first letter of each line.'
        }
    ],

    'Caesar Unknown Shift': [
        {
            lt: 'Kiek skirtingų poslinkių gali būti anglų abėcėlėje?',
            en: 'How many different shifts are possible in the English alphabet?'
        },
        {
            lt: 'Išbandyk visus galimus poslinkius ir ieškok prasmingo teksto.',
            en: 'Try every possible shift and look for meaningful text.'
        }
    ],

    'Binary Message': [
        {
            lt: 'Aštuoni bitai sudaro vieną baitą.',
            en: 'Eight bits form one byte.'
        },
        {
            lt: 'Kiekvieną dvejetainį skaičių paversk dešimtainiu ir rask ASCII simbolį.',
            en: 'Convert each binary number to decimal and find its ASCII character.'
        }
    ],

    'Morse Mystery': [
        {
            lt: 'Taškai ir brūkšniai naudojami signalams perduoti.',
            en: 'Dots and dashes are used to transmit signals.'
        },
        {
            lt: 'Pasinaudok Morzės abėcėlės raidžių ir skaičių lentele.',
            en: 'Use a Morse code table containing letters and digits.'
        }
    ],

    // VIDUTINIO SUNKUMO UZDAVINIAI

    'XOR Challenge': [
        {
            lt: 'XOR operacija yra atvirkštinė pati sau.',
            en: 'The XOR operation is its own inverse.'
        },
        {
            lt: 'Kiekvienam baitui pritaikyk XOR su pateiktu raktu.',
            en: 'Apply XOR to each byte using the provided key.'
        }
    ],

    'Vigenere Cipher': [
        {
            lt: 'Rakto raidės nurodo skirtingus poslinkius.',
            en: 'The key letters represent different shifts.'
        },
        {
            lt: 'Naudok D(x) = (x - k + 26) mod 26. Rakto poziciją keisk tik apdorodamas raides.',
            en: 'Use D(x) = (x - k + 26) mod 26. Advance the key only when processing letters.'
        }
    ],

    'Rail Fence Cipher': [
        {
            lt: 'Šis šifras keičia simbolių vietas, o ne pačius simbolius.',
            en: 'This cipher changes character positions rather than the characters themselves.'
        },
        {
            lt: 'Nusibraižyk trijų eilučių zigzagą ir atkurk simbolių skaitymo tvarką.',
            en: 'Draw a three-rail zigzag and reconstruct the character reading order.'
        }
    ],

    'Substitution Cipher': [
        {
            lt: 'Kiekviena šifro abėcėlės raidė turi atitikmenį pradinėje abėcėlėje.',
            en: 'Each ciphertext alphabet letter has a corresponding plaintext letter.'
        },
        {
            lt: 'Rask užšifruotos raidės poziciją šifro abėcėlėje ir paimk raidę iš tos pačios pradinės abėcėlės pozicijos.',
            en: 'Find the encrypted letter in the cipher alphabet and select the letter at the same position in the original alphabet.'
        }
    ],

    'Multiple Encodings': [
        {
            lt: 'Kodavimo veiksmus reikia atlikti atvirkštine tvarka.',
            en: 'The encoding operations must be reversed in the opposite order.'
        },
        {
            lt: 'Pirmiausia dekoduok Base64, tada gautą HEX tekstą.',
            en: 'Decode Base64 first, then decode the resulting hexadecimal text.'
        }
    ],

    'Frequency Analysis': [
        {
            lt: 'Anglų kalboje kai kurios raidės ir žodžiai pasitaiko dažniau.',
            en: 'Some letters and words occur more frequently in English.'
        },
        {
            lt: 'Pasinaudok žinomu pirmuoju žodžiu ir palygink pasikartojančias raidžių kombinacijas.',
            en: 'Use the known first word and compare repeated letter patterns.'
        }
    ],

    'XOR Unknown Key': [
        {
            lt: 'Pateikta originalaus teksto pradžia gali padėti nustatyti raktą.',
            en: 'The known beginning of the plaintext can help determine the key.'
        },
        {
            lt: 'Palygink pirmą užšifruotą baitą su žinomu pirmuoju originalo simboliu naudodamas XOR.',
            en: 'Compare the first encrypted byte with the known first plaintext character using XOR.'
        }
    ],

    'Encoding Mystery': [
        {
            lt: 'Pirmiausia atkurk pradinę simbolių tvarką.',
            en: 'First restore the original character order.'
        },
        {
            lt: 'Apvertęs tekstą, palygink jo simbolius su Base32 abėcėle.',
            en: 'After reversing the text, compare its characters with the Base32 alphabet.'
        }
    ],

    'Modular Inverse': [
        {
            lt: 'Prisimink didžiausio bendro daliklio skaičiavimą.',
            en: 'Recall how to calculate the greatest common divisor.'
        },
        {
            lt: 'Pritaikyk išplėstinį Euklido algoritmą moduliniam atvirkštiniam elementui rasti.',
            en: 'Apply the extended Euclidean algorithm to find the modular inverse.'
        }
    ],

    'Chinese Remainder': [
        {
            lt: 'Patikrink, ar pateikti moduliai yra tarpusavyje pirminiai.',
            en: 'Check whether the given moduli are pairwise coprime.'
        },
        {
            lt: 'Pritaikyk kinų liekanų teoremą ir modulinius atvirkštinius elementus.',
            en: 'Apply the Chinese remainder theorem and modular inverses.'
        }
    ],

    // SUNKUS UZDAVINIAI

    'RSA Challenge': [
        {
            lt: 'Mokomojo RSA modulį sudaro dviejų pirminių skaičių sandauga.',
            en: 'The educational RSA modulus is a product of two prime numbers.'
        },
        {
            lt: 'Išskaidęs modulį, apskaičiuok Eulerio funkciją ir prisimink RSA privataus eksponento apibrėžimą.',
            en: 'After factoring the modulus, calculate Euler’s totient and recall the definition of the RSA private exponent.'
        }
    ],

    'Affine Cipher': [
        {
            lt: 'Šifravimo formulėje naudojama modulinė aritmetika.',
            en: 'The encryption formula uses modular arithmetic.'
        },
        {
            lt: 'Rask koeficiento modulinį atvirkštinį elementą ir sudaryk atvirkštinę funkciją.',
            en: 'Find the modular inverse of the coefficient and construct the inverse function.'
        }
    ],

    'Hill Cipher': [
        {
            lt: 'Šifravimui naudojama matrica ir raidžių vektoriai.',
            en: 'Encryption uses a matrix and vectors of letters.'
        },
        {
            lt: 'Apskaičiuok matricos determinantą ir atvirkštinę matricą moduliu 26. Grupuok tik raides.',
            en: 'Calculate the determinant and inverse matrix modulo 26. Group letters only.'
        }
    ],

    'Diffie-Hellman': [
        {
            lt: 'Viešosios reikšmės susijusios su modulinio laipsnio kėlimo operacija.',
            en: 'The public values are related to modular exponentiation.'
        },
        {
            lt: 'Prisimink diskretinio logaritmo uždavinį ir bendro rakto skaičiavimo formulę.',
            en: 'Recall the discrete logarithm problem and the shared secret formula.'
        }
    ],

    'Combined Cipher': [
        {
            lt: 'Nustatyk, kuris kodavimo sluoksnis buvo pritaikytas paskutinis.',
            en: 'Identify which encoding layer was applied last.'
        },
        {
            lt: 'Pirmiausia dekoduok Base64, tada pritaikyk Vigenere iššifravimą.',
            en: 'Decode Base64 first, then apply Vigenere decryption.'
        }
    ],

    'RSA Small Exponent': [
        {
            lt: 'Atkreipk dėmesį į mažą viešąjį eksponentą ir sąlygą m^3 < n.',
            en: 'Pay attention to the small public exponent and the condition m^3 < n.'
        },
        {
            lt: 'Pagalvok, kokia matematinė operacija yra atvirkštinė kėlimui kubu.',
            en: 'Consider which mathematical operation is the inverse of cubing.'
        }
    ],

    'RSA Common Prime': [
        {
            lt: 'Abu mokomieji RSA moduliai turi bendrą daugiklį.',
            en: 'Both educational RSA moduli share a factor.'
        },
        {
            lt: 'Pasinaudok didžiausio bendro daliklio sąvoka ir RSA rakto matematinėmis savybėmis.',
            en: 'Use the greatest common divisor and the mathematical properties of RSA keys.'
        }
    ],

    'Repeating Key XOR': [
        {
            lt: 'Raktas kartojasi kas tris baitus.',
            en: 'The key repeats every three bytes.'
        },
        {
            lt: 'Palygink pirmuosius failo baitus su žinoma originalaus teksto pradžia.',
            en: 'Compare the first bytes of the file with the known beginning of the plaintext.'
        }
    ],

    'Vigenere Unknown Key': [
        {
            lt: 'Žinomos pirmosios originalaus teksto raidės ir rakto ilgis.',
            en: 'The first plaintext letters and the key length are known.'
        },
        {
            lt: 'Palygink žinomų originalo raidžių ir užšifruotų raidžių pozicijų skirtumus abėcėlėje.',
            en: 'Compare the differences between the alphabet positions of the known plaintext and ciphertext letters.'
        }
    ],

    'Crypto Final Boss': [
        {
            lt: 'Užduotį suskaidyk į atskirus kodavimo sluoksnius.',
            en: 'Break the challenge into separate encoding layers.'
        },
        {
            lt: 'Atkurk simbolių tvarką, dekoduok Base64 ir iš modulinių sąlygų nustatyk Cezario poslinkį.',
            en: 'Restore the character order, decode Base64 and determine the Caesar shift from the modular conditions.'
        }
    ]

};

module.exports = challengeHints;