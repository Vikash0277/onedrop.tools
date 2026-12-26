import test from "node:test";
import assert from "node:assert/strict";
import {
  base32Encode,
  base64ToBytes,
  buildOtpauthUri,
  bytesToBase64,
  bytesToHex,
  caesarBruteForce,
  caesarCipher,
  calculatePasswordEntropy,
  calculateSubnet,
  certificateSha256Fingerprint,
  certificateValidity,
  compressIpv6,
  crc32Text,
  decodeCertificate,
  decodeJwt,
  derToPem,
  derivePbkdf2Key,
  encodeJwt,
  expandIpv6,
  formatCrc32,
  formatSubnetReport,
  generateApiKey,
  generateJwtSecret,
  generateMacAddress,
  generateRsaKeyPair,
  generateTotpSecret,
  hashTextExtended,
  hexToBytes,
  identifyHash,
  pemToDer,
  rsaDecryptText,
  rsaEncryptText,
  searchPorts,
  validateBase32,
  verifyJwt,
  vigenereCipher,
} from "./securityPhase3";

const TEST_CERT = `-----BEGIN CERTIFICATE-----
MIID1zCCAr+gAwIBAgIUBBLRHeelYvj1A53wx3wJ59ZhON8wDQYJKoZIhvcNAQEL
BQAwcDELMAkGA1UEBhMCSU4xDjAMBgNVBAgMBURlbGhpMRIwEAYDVQQHDAlOZXcg
RGVsaGkxETAPBgNVBAoMCHRvb2xkcm9wMRAwDgYDVQQLDAdUZXN0aW5nMRgwFgYD
VQQDDA90b29sZHJvcC5vbmxpbmUwHhcNMjYxMjI2MDQyMTI3WhcNMzYxMjIzMDQy
MTI3WjBwMQswCQYDVQQGEwJJTjEOMAwGA1UECAwFRGVsaGkxEjAQBgNVBAcMCU5l
dyBEZWxoaTERMA8GA1UECgwIdG9vbGRyb3AxEDAOBgNVBAsMB1Rlc3RpbmcxGDAW
BgNVBAMMD3Rvb2xkcm9wLm9ubGluZTCCASIwDQYJKoZIhvcNAQEBBQADggEPADCC
AQoCggEBANf+MPRIJ+w1KTRn35bVu1ZFZiZ2tR+/z+vIaK09Svhrpmn8In+E0BlE
lPf/w102FTtqDgTT2sKPCZUCmTOXcbO4doyMd5WHVPaa6NsC+UfWFsDPAY0M6F3z
zU+mwcdgTpqH2/9Nt3S50CE9aRnACIx7TpkdwHdIwF4Y88nDNJ88lMNqidxHGXGK
Pq+m2uoVPAIt0pH9KmXTQhZl9uMTU7sN8CCG2ke78sxTsyVbkrEdk/GdGna7EcyA
h7GOsSyojrR3eLxjJfdd55WIwv0hFKRxJ/gEJ+nIyuCx0MDL6qODM424JR5ZFD29
4lv12P8xf2JTDCbiVSvwDgY2mtaIrRUCAwEAAaNpMGcwHQYDVR0OBBYEFA8FzrD8
/G6yfYThgALpX8s/8Q7LMA8GA1UdEwEB/wQFMAMBAf8wNQYDVR0RBC4wLIIPdG9v
bGRyb3Aub25saW5lghN3d3cudG9vbGRyb3Aub25saW5lhwR/AAABMA0GCSqGSIb3
DQEBCwUAA4IBAQB+zdqyjadm8aYnuH2hRHsiJiVimKVEDLKJEAkqEnzhF5BixRHG
5hYHiSkGVLi+baOfGPUS7khi/UWsthuEXomgrnmh6w7kmLN82hg6qehc8HCVIt1V
lQl1mlCcVdJ9b46a4qU1sWG1WCudQlxaN4G2u/eXvGbUCEicMJuy1Uy+m/3zFwnI
9CGuUrjtPNScSD5rsnNbYeI1GjbkNXVpKnhkBIYR6GwvZ/JSao40jej55q1WF9hH
6mQc2W3smeV3rZ9eMDa1ge1DSLszKRKHwZG0Dv+MoSU4eEZ8YZXKIeliox+2iiaf
6NBOED6QiBTyabZxHHx13fxmDLDYAmM+BGay
-----END CERTIFICATE-----`;

test("SHA-384 and SHA-512 hashes match known vectors", async () => {
  const sha384 = await hashTextExtended("hello", "SHA-384");
  const sha512 = await hashTextExtended("hello", "SHA-512");
  assert.equal(
    sha384.hex,
    "59e1748777448c69de6b800d7a33bbfb9ff1b463e44354c3553bcdb9c666fa90125a3c79f90397bdf5f6a13de828684f"
  );
  assert.equal(
    sha512.hex,
    "9b71d224bd62f3785d96d46ad3ea3d73319bfbc2890caadae2dff72519673ca72323c3d99ba5c11d7c7acc6e14b8c5da0c4663475c2e5c3adef46f73bcdec043"
  );
  assert.equal(bytesToHex(base64ToBytes(sha384.base64)), sha384.hex);
});

test("CRC32 and hash identifier recognise common formats", () => {
  assert.equal(crc32Text("123456789"), "cbf43926");
  const report = formatCrc32(new TextEncoder().encode("123456789"));
  assert.match(report, /cbf43926/);
  assert.match(report, /3421780262/);

  const sha256 = identifyHash("a".repeat(64));
  assert.equal(sha256.format, "hex");
  assert.equal(sha256.candidates[0].name, "SHA-256");
  const bcrypt = identifyHash("$2b$10$abcdefghijklmnopqrstuuABCDEFGHIJKLMNOPQRSTUVWXYZ01234");
  assert.equal(bcrypt.format, "bcrypt");
  assert.equal(bcrypt.candidates[0].name, "Bcrypt");
  assert.equal(identifyHash("not-a-hash").candidates.length, 0);
});

test("password entropy, PBKDF2 and secret generators work", async () => {
  const weak = calculatePasswordEntropy("password");
  const strong = calculatePasswordEntropy("A-longer-passphrase-9!x");
  assert.ok(strong.bits > weak.bits);
  assert.equal(calculatePasswordEntropy("").bits, 0);

  const derived = await derivePbkdf2Key({
    password: "password",
    salt: "salt",
    iterations: 1,
    hash: "SHA-256",
    keyLengthBytes: 32,
  });
  assert.equal(derived.hex, "120fb6cffcf8b32c43e7225256c4f837a86548c92ccc35480805987cb70be17b");
  await assert.rejects(() => derivePbkdf2Key({ password: "", salt: "s", iterations: 1, hash: "SHA-256", keyLengthBytes: 16 }));

  const secret = generateJwtSecret({ bytes: 32, format: "hex" });
  assert.equal(secret.value.length, 64);
  assert.equal(secret.bits, 256);
  const key = generateApiKey({ prefix: "app", bytes: 24, format: "base64url" });
  assert.ok(key.value.startsWith("app_"));
  assert.ok(key.value.length > 30);
  assert.throws(() => generateApiKey({ prefix: "1bad" }));
});

test("JWT encode, decode and verify handle valid, expired and tampered tokens", async () => {
  const encoded = await encodeJwt({
    payloadJson: JSON.stringify({ sub: "42", exp: 4102444800 }),
    secret: "correct-horse",
    algorithm: "HS256",
  });
  assert.equal(encoded.token.split(".").length, 3);
  const decoded = decodeJwt(encoded.token);
  assert.equal(decoded.header.alg, "HS256");
  assert.equal((decoded.payload as { sub: string }).sub, "42");

  const valid = await verifyJwt(encoded.token, "correct-horse");
  assert.equal(valid.valid, true);
  assert.equal(valid.signatureValid, true);
  assert.equal(valid.expired, false);

  const wrongSecret = await verifyJwt(encoded.token, "wrong-horse");
  assert.equal(wrongSecret.signatureValid, false);
  assert.equal(wrongSecret.valid, false);

  const expired = await verifyJwt(encoded.token, "correct-horse", undefined, Date.parse("2100-01-01T00:00:00Z"));
  assert.equal(expired.expired, true);
  const tampered = await verifyJwt(`${encoded.token}x`, "correct-horse");
  assert.equal(tampered.signatureValid, false);
  assert.equal(tampered.valid, false);
  await assert.rejects(() => verifyJwt("not-a-jwt", "correct-horse"));
});

test("PEM, DER and RSA helpers round-trip", async () => {
  const pem = derToPem(bytesToBase64(Uint8Array.from([1, 2, 3, 4])), { label: "PUBLIC KEY" });
  assert.match(pem, /-----BEGIN PUBLIC KEY-----/);
  const parsed = pemToDer(pem);
  assert.equal(parsed.label, "PUBLIC KEY");
  assert.equal(parsed.hex, "01020304");
  assert.equal(hexToBytes("01 02 03 04").length, 4);
  assert.throws(() => pemToDer("no pem here"));

  const pair = await generateRsaKeyPair(2048);
  assert.match(pair.publicKeyPem, /BEGIN PUBLIC KEY/);
  assert.match(pair.privateKeyPem, /BEGIN PRIVATE KEY/);
  const ciphertext = await rsaEncryptText("top secret", pair.publicKeyPem);
  const plaintext = await rsaDecryptText(ciphertext, pair.privateKeyPem);
  assert.equal(plaintext, "top secret");
  await assert.rejects(() => rsaDecryptText("not-base64!", pair.privateKeyPem));
  await assert.rejects(() => rsaEncryptText("", pair.publicKeyPem));
});

test("IPv4 subnet, IPv6 and MAC helpers compute expected values", () => {
  const subnet = calculateSubnet("192.168.1.10/24");
  assert.equal(subnet.network, "192.168.1.0");
  assert.equal(subnet.broadcast, "192.168.1.255");
  assert.equal(subnet.firstHost, "192.168.1.1");
  assert.equal(subnet.lastHost, "192.168.1.254");
  assert.equal(subnet.totalAddresses, 256);
  assert.equal(subnet.usableHosts, 254);
  assert.match(formatSubnetReport(subnet), /Network address: 192\.168\.1\.0/);
  assert.equal(calculateSubnet("10.0.0.1/31").usableHosts, 2);
  assert.throws(() => calculateSubnet("192.168.1.300/24"));

  assert.equal(expandIpv6("2001:db8::1"), "2001:0db8:0000:0000:0000:0000:0000:0001");
  assert.equal(compressIpv6("2001:0db8:0000:0000:0000:0000:0000:0001"), "2001:db8::1");
  assert.equal(compressIpv6("0000:0000:0000:0000:0000:ffff:c000:0201"), "::ffff:c000:201");
  assert.throws(() => expandIpv6("2001::db8::1"));

  const mac = generateMacAddress({ separator: "-", uppercase: true });
  assert.match(mac, /^[0-9A-F]{2}(-[0-9A-F]{2}){5}$/);
  const firstOctet = parseInt(mac.slice(0, 2), 16);
  assert.equal(firstOctet & 0x02, 0x02);
});

test("X.509 decoder extracts certificate fields, SANs and validity", async () => {
  const info = decodeCertificate(TEST_CERT);
  assert.equal(info.version, 3);
  assert.match(info.subject, /CN=tooldrop\.online/);
  assert.match(info.issuer, /O=tooldrop/);
  assert.equal(info.signatureAlgorithm, "SHA-256 with RSA");
  assert.equal(info.publicKeySummary, "RSA 2048-bit");
  assert.equal(info.selfSigned, true);
  assert.equal(info.isCA, true);
  assert.deepEqual(info.subjectAltNames, ["tooldrop.online", "www.tooldrop.online", "127.0.0.1"]);
  assert.equal(info.notBefore, "2026-12-26T04:21:27.000Z");

  const valid = certificateValidity(info, Date.parse("2027-01-01T00:00:00Z"));
  assert.equal(valid.status, "valid");
  const expired = certificateValidity(info, Date.parse("2037-01-01T00:00:00Z"));
  assert.equal(expired.status, "expired");
  const future = certificateValidity(info, Date.parse("2026-01-01T00:00:00Z"));
  assert.equal(future.status, "not-yet-valid");

  const fingerprint = await certificateSha256Fingerprint(TEST_CERT);
  assert.match(fingerprint, /^[0-9A-F]{2}(:[0-9A-F]{2}){31}$/);
});

test("TOTP secrets, otpauth URIs, ports and classical ciphers work", () => {
  const totp = generateTotpSecret({ bytes: 20, issuer: "tooldrop", account: "ada@example.com" });
  assert.equal(validateBase32(totp.secret).length, 20);
  assert.ok(totp.otpauthUri.startsWith("otpauth://totp/tooldrop:ada%40example.com?"));
  assert.match(totp.otpauthUri, /secret=/);
  const uri = buildOtpauthUri({
    secret: "JBSWY3DPEHPK3PXP",
    issuer: "tooldrop",
    account: "ada@example.com",
    algorithm: "SHA256",
    digits: 8,
    period: 60,
  });
  assert.match(uri, /algorithm=SHA256/);
  assert.match(uri, /digits=8/);
  assert.match(uri, /period=60/);
  assert.equal(base32Encode(new TextEncoder().encode("hello")), "NBSWY3DP");

  assert.ok(searchPorts("443").some((entry) => entry.service === "HTTPS"));
  assert.ok(searchPorts("ssh").some((entry) => entry.port === 22));
  assert.equal(searchPorts("zzzz-not-a-port").length, 0);

  assert.equal(caesarCipher("Hello, World!", 3), "Khoor, Zruog!");
  assert.equal(caesarCipher("Khoor, Zruog!", 3, true), "Hello, World!");
  assert.equal(caesarBruteForce("KHOOR").find((item) => item.shift === 3)?.text, "HELLO");
  assert.equal(vigenereCipher("ATTACKATDAWN", "LEMON"), "LXFOPVEFRNHR");
  assert.equal(vigenereCipher("LXFOPVEFRNHR", "LEMON", true), "ATTACKATDAWN");
  assert.throws(() => vigenereCipher("hello", "123"));
});
