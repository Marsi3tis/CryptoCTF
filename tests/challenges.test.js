const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const challenges = require('../database/challenge-data');
const flags = require('../database/challenge-flags.json');
const { hashFlag, verifyFlag } = require('../utils/flag');

const alphabet = 'abcdefghijklmnopqrstuvwxyz';
const mod = (x, n) => ((x % n) + n) % n;

// Tekstas paimamas is EN aprasymo ir tikrinamas LT aprasyme.
function extract(c, regex) {
    const match = c.descriptionEn.match(regex);
    assert.ok(match, 'Nerasta uzdavinio reiksme EN aprasyme');
    assert.ok(c.description.includes(match[1]), 'Reiksme nesutampa LT aprasyme');
    return match[1];
}
function parameter(c, value) {
    assert.ok(c.description.includes(value), 'Truksta parametro LT: ' + value);
    assert.ok(c.descriptionEn.includes(value), 'Truksta parametro EN: ' + value);
}
function letters(text, rule) {
    let i = 0;
    return [...text].map(ch => {
        const x = alphabet.indexOf(ch);
        return x < 0 ? ch : alphabet[mod(rule(x, i++), 26)];
    }).join('');
}
function vigenere(text, key) {
    return letters(text, (x, i) => x - alphabet.indexOf(key[i % key.length]));
}
function base32(text) {
    const symbols = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    assert.match(text, /^[A-Z2-7]+={0,6}$/);
    assert.equal(text.length % 8, 0);
    const bits = [...text.replace(/=+$/, '')].map(ch =>
        symbols.indexOf(ch).toString(2).padStart(5, '0')).join('');
    const bytes = bits.match(/.{8}/g) || [];
    assert.match(bits.slice(bytes.length * 8), /^0*$/);
    return Buffer.from(bytes.map(x => parseInt(x, 2))).toString('ascii');
}
function hex(c) {
    return Buffer.from(extract(c, /(?:bytes|codes into text): ([0-9a-f]{2}(?: [0-9a-f]{2})*)/).replaceAll(' ', ''), 'hex');
}
function xor(bytes, key) {
    return Buffer.from([...bytes].map((b, i) => b ^ key[i % key.length])).toString('ascii');
}
function railFence(text) {
    const order = [0, 1, 2, 1];
    const rails = [[], [], []];
    const indices = [...text].map((_, i) => order[i % 4]);
    let offset = 0;
    for (let r = 0; r < 3; r++) {
        const count = indices.filter(x => x === r).length;
        rails[r] = [...text.slice(offset, offset + count)];
        offset += count;
    }
    return indices.map(r => rails[r].shift()).join('');
}
function powMod(b, e, n) {
    let result = 1n;
    b %= n;
    while (e > 0n) {
        if (e % 2n) result = result * b % n;
        b = b * b % n;
        e /= 2n;
    }
    return result;
}
function gcd(a, b) {
    while (b) [a, b] = [b, a % b];
    return a;
}
function inverse(a, n) {
    let [r, nextR] = [n, a];
    let [t, nextT] = [0n, 1n];
    while (nextR) {
        const q = r / nextR;
        [r, nextR] = [nextR, r - q * nextR];
        [t, nextT] = [nextT, t - q * nextT];
    }
    assert.equal(r, 1n);
    return (t % n + n) % n;
}
function rsa(c, n, p, e) {
    assert.equal(n % p, 0n);
    const q = n / p;
    const d = inverse(e, (p - 1n) * (q - 1n));
    const values = extract(c, /(?:characters|first key): (\d+(?:, \d+)+)/);
    return values.split(', ').map(x => String.fromCharCode(Number(powMod(BigInt(x), d, n)))).join('');
}
function file(name) {
    return fs.readFileSync(path.join(__dirname, '../public/challenge-files', name));
}
const morse = '.- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --.. ----- .---- ..--- ...-- ....- ..... -.... --... ---.. ----.'.split(' ');

// Sprendimai apskaiciuojami is uzduociu, o ne is irasytu flag.
const solve = {
    'Caesar Cipher': c => {
        assert.ok(c.description.includes('3 pozicijas') && c.descriptionEn.includes('3 positions'));
        return letters(extract(c, /ciphertext: ([a-z0-9_]+)/), x => x - 3);
    },
    'ROT13': c => letters(extract(c, /encoded text: ([a-z0-9_]+)/), x => x + 13),
    'Base64 Encoding': c => Buffer.from(extract(c, /Base64 text: ([A-Za-z0-9+/=]+)/), 'base64').toString('ascii'),
    'Hexadecimal Encoding': c => hex(c).toString('ascii'),
    'Atbash Cipher': c => letters(extract(c, /Decrypt ([a-z0-9_]+)/), x => 25 - x),
    'Unknown Encoding': c => base32(extract(c, /reads: ([A-Z2-7=]+)/)),
    'Hidden in Plain Sight': () => file('hidden-message.txt').toString('utf8').trim().split(/\r?\n/)
        .map(line => line.trim()[0].toLowerCase()).join(''),
    'Caesar Unknown Shift': c => {
        const text = extract(c, /intercepted: ([a-z0-9_]+)/);
        // Nezinomo poslinkio atveju tikrinami visi galimi variantai.
        return Array.from({length: 26}, (_, i) => letters(text, x => x - i));
    },
    'Binary Message': c => extract(c, /ASCII codes: ([01]{8}(?: [01]{8})*)/).split(' ')
        .map(x => String.fromCharCode(parseInt(x, 2))).join(''),
    'Morse Mystery': c => extract(c, /detected: ([.\-]+(?: [.\-]+)*) Identify/).split(' ')
        .map(x => { assert.ok(morse.includes(x)); return (alphabet + '0123456789')[morse.indexOf(x)]; }).join(''),
    'XOR Challenge': c => { parameter(c, '0x2A'); return xor(hex(c), [0x2A]); },
    'Vigenere Cipher': c => { parameter(c, 'LEMON'); return vigenere(extract(c, /Decrypt ([a-z0-9_]+)/), 'lemon'); },
    'Rail Fence Cipher': c => {
        assert.ok(c.description.includes('3 eilutes') && c.descriptionEn.includes('3 rails'));
        return railFence(extract(c, /The text ([a-z0-9_]+)/));
    },
    'Substitution Cipher': c => {
        const cipherAlphabet = extract(c, /Cipher alphabet: ([a-z]{26})/);
        parameter(c, alphabet);
        return [...extract(c, /Decrypt ([a-z0-9_]+)/)].map(x => cipherAlphabet.includes(x) ? alphabet[cipherAlphabet.indexOf(x)] : x).join('');
    },
    'Multiple Encodings': c => Buffer.from(Buffer.from(extract(c, /from ([A-Za-z0-9+/=]+)/), 'base64').toString('ascii'), 'hex').toString('ascii'),
    'Frequency Analysis': c => {
        const text = extract(c, /Ciphertext: (.+?)\. Recover the text/);
        // Tik testavimui: zinomas pilnos abeceles sakinys leidzia patikrinti pakeitimo nuosekluma.
        const sentences = text.split('. ');
        const plain = 'a quick brown fox jumps over the lazy dog';
        const encrypted = sentences[3];
        assert.equal(encrypted.length, plain.length);
        const mapping = new Map([...encrypted].map((ch, i) => [ch, plain[i]]));
        assert.equal(new Set(mapping.values()).size, 27);
        const decoded = [...text].map(x => mapping.get(x) ?? x).join('');
        assert.ok(decoded.startsWith('the '));
        return decoded.split(': ').at(-1);
    },
    'XOR Unknown Key': c => {
        const bytes = hex(c);
        const key = bytes[0] ^ 'c'.charCodeAt(0);
        const text = xor(bytes, [key]);
        assert.ok(text.startsWith('code:'));
        return text.slice(5);
    },
    'Encoding Mystery': c => base32([...extract(c, /Final result: ([A-Z2-7=]+)/)].reverse().join('')),
    'Modular Inverse': c => {
        const formula = extract(c, /satisfying (\(\d+ \* x\) mod \d+ = 1)/);
        const [a, n] = formula.match(/\d+/g).map(BigInt);
        return inverse(a, n).toString();
    },
    'Chinese Remainder': c => {
        const formula = extract(c, /conditions: (x mod \d+ = \d+, x mod \d+ = \d+, x mod \d+ = \d+)/);
        const nums = formula.match(/\d+/g).map(BigInt);
        const n = nums[0] * nums[2] * nums[4];
        let x = 0n;
        for (let i = 0; i < nums.length; i += 2) {
            const m = nums[i], r = nums[i + 1], k = n / m;
            x += r * k * inverse(k % m, m);
        }
        return (x % n || n).toString();
    },
    'RSA Challenge': c => {
        const n = BigInt(extract(c, /n=(\d+)/)), e = BigInt(extract(c, /e=(\d+)/));
        let p = 2n;
        while (p * p <= n && n % p) p++;
        assert.ok(p * p <= n);
        return rsa(c, n, p, e);
    },
    'Affine Cipher': c => {
        parameter(c, 'E(x)=(5x+8) mod 26');
        return letters(extract(c, /The text ([a-z0-9_]+)/), x => 21 * (x - 8));
    },
    'Hill Cipher': c => {
        parameter(c, '(3,3)'); parameter(c, '(2,5)');
        const text = extract(c, /Decrypt ([a-z0-9_]+)/);
        const values = [...text].filter(x => alphabet.includes(x)).map(x => alphabet.indexOf(x));
        assert.equal(values.length % 2, 0);
        const result = [];
        for (let i = 0; i < values.length; i += 2) {
            const [x, y] = values.slice(i, i + 2);
            result.push(mod(3 * (5*x - 3*y), 26), mod(3 * (-2*x + 3*y), 26));
        }
        return letters(text, (_, i) => result[i]);
    },
    'Diffie-Hellman': c => {
        const p = BigInt(extract(c, /p=(\d+)/)), g = BigInt(extract(c, /g=(\d+)/));
        const A = BigInt(extract(c, /A=(\d+)/)), B = BigInt(extract(c, /B=(\d+)/));
        let value = 1n;
        for (let a = 0n; a < p; a++) {
            if (value === A) return powMod(B, a, p).toString();
            value = value * g % p;
        }
        assert.fail('Nerastas mokomojo uzdavinio eksponentas');
    },
    'Combined Cipher': c => {
        parameter(c, 'ORBIT');
        return vigenere(Buffer.from(extract(c, /result is ([A-Za-z0-9+/=]+)/), 'base64').toString('ascii'), 'orbit');
    },
    'RSA Small Exponent': c => {
        const n = BigInt(extract(c, /n=(\d+)/)), value = BigInt(extract(c, /c=(\d+)/));
        parameter(c, 'e=3'); assert.ok(value < n);
        let low = 0n, high = value + 1n;
        while (high - low > 1n) {
            const mid = (low + high) / 2n;
            if (mid ** 3n <= value) low = mid; else high = mid;
        }
        assert.ok(low ** 3n === value, 'C nera tikslus kubas');
        let hex = low.toString(16);
        if (hex.length % 2) hex = '0' + hex;
        return Buffer.from(hex, 'hex').toString('ascii');
    },
    'RSA Common Prime': c => {
        const n1 = BigInt(extract(c, /n1=(\d+)/)), n2 = BigInt(extract(c, /n2=(\d+)/));
        const e = BigInt(extract(c, /e=(\d+)/));
        const p = gcd(n1, n2);
        assert.ok(p > 1n && p < n1 && p < n2);
        return rsa(c, n1, p, e);
    },
    'Repeating Key XOR': () => {
        const bytes = file('repeating-xor.bin');
        const key = [...'CTF'].map((ch, i) => ch.charCodeAt(0) ^ bytes[i]);
        const text = xor(bytes, key);
        assert.ok(text.startsWith('CTF:'));
        return text.slice(4);
    },
    'Vigenere Unknown Key': c => {
        const text = extract(c, /ciphertext: ([a-z0-9_]+)/);
        const key = [...'start'].map((x, i) => alphabet[mod(alphabet.indexOf(text[i]) - alphabet.indexOf(x), 26)]).join('');
        const decoded = vigenere(text, key);
        assert.ok(decoded.startsWith('start'));
        return decoded.slice(5);
    },
    'Crypto Final Boss': c => {
        parameter(c, 'x mod 5 = 4'); parameter(c, 'x mod 7 = 5'); parameter(c, '0 <= x < 26');
        const shift = Array.from({length: 26}, (_, i) => i).find(i => i % 5 === 4 && i % 7 === 5);
        assert.notEqual(shift, undefined);
        const text = [...extract(c, /message: ([A-Za-z0-9+/=]+)/)].reverse().join('');
        return letters(Buffer.from(text, 'base64').toString('ascii'), x => x - shift);
    }
};

for (const c of challenges) {
    test(c.title, () => {
        const flag = flags[c.title];
        assert.ok(typeof flag === 'string' && /^CTF\{[^{}\s]+\}$/.test(flag), 'Netinkamas flag formatas');
        assert.equal(typeof solve[c.title], 'function');
        const result = solve[c.title](c);
        const candidates = Array.isArray(result) ? result : [result];
        // Klaidos atveju nerodomas privatus flag.
        assert.ok(candidates.some(answer => 'CTF{' + answer + '}' === flag), 'Sprendimas nesutampa su privaciu flag');
        const hash = hashFlag(flag);
        assert.match(hash, /^[a-f0-9]{64}$/);
        assert.equal(verifyFlag(flag, hash), true);
        assert.equal(verifyFlag(flag + 'x', hash), false);
    });
}

test('Pradinio katalogo duomenys', () => {
    assert.equal(challenges.length, 30);
    assert.equal(new Set(challenges.map(c => c.title)).size, 30);
    assert.equal(Object.keys(flags).length, 30);
    assert.equal(new Set(challenges.map(c => flags[c.title])).size, 30);
    assert.equal(new Set(challenges.map(c => c.category)).size, 7);
    assert.equal(challenges.reduce((sum, c) => sum + c.points, 0), 6000);
    for (const [difficulty, points] of [['Lengvas', 100], ['Vidutinis', 200], ['Sunkus', 300]]) {
        const group = challenges.filter(c => c.difficulty === difficulty);
        assert.equal(group.length, 10);
        assert.ok(group.every(c => c.points === points));
    }
});
