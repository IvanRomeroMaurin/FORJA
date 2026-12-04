const MAX_UNIX_TS_MS = 0xffffffffffff;
const MAX_RAND_A = 0x0fff;

interface WebCryptoLike {
  getRandomValues(array: Uint8Array): Uint8Array;
}

export interface UuidV7Options {
  /** Timestamp UNIX en milisegundos (por defecto `Date.now()`). */
  nowMs?: number;
  /** Proveedor opcional de bytes aleatorios (10 bytes) para tests deterministas. */
  randomBytes?: (length: number) => Uint8Array;
}

let lastTimestampMs = -1;
let lastCounter = 0;

function fillDefaultRandomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  const webCrypto = (globalThis as { crypto?: WebCryptoLike }).crypto;

  if (typeof webCrypto?.getRandomValues === 'function') {
    webCrypto.getRandomValues(bytes);
    return bytes;
  }

  // Fallback solo para runtimes JS sin Web Crypto (ej. Hermes sin polyfill).
  // Los UUIDv7 son identificadores ordenables, nunca secretos criptográficos.
  for (let i = 0; i < length; i++) {
    bytes[i] = Math.floor(Math.random() * 256);
  }
  return bytes;
}

function byteToHex(byte: number): string {
  return byte.toString(16).padStart(2, '0');
}

function formatUuidBytes(bytes: Uint8Array): string {
  let hex = '';
  for (let i = 0; i < 16; i++) {
    hex += byteToHex(bytes[i] ?? 0);
  }
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

/**
 * Genera un UUID versión 7 según RFC 9562 (48 bits de timestamp UNIX en ms +
 * 12 bits de secuencia monotónica intra-milisegundo + 62 bits aleatorios).
 *
 * Usar solo para identificadores (PKs, `family_id`, sync offline), nunca para
 * secretos o tokens de autenticación porque expone el timestamp de creación.
 */
export function generateUuidV7(options?: UuidV7Options): string {
  const hasExplicitTimestamp = options?.nowMs !== undefined;
  const rawMs = hasExplicitTimestamp ? options.nowMs! : Date.now();

  if (!Number.isInteger(rawMs) || rawMs < 0 || rawMs > MAX_UNIX_TS_MS) {
    throw new RangeError(
      `El timestamp para UUIDv7 debe ser un entero entre 0 y ${MAX_UNIX_TS_MS}, recibido: ${rawMs}`,
    );
  }

  const getBytes = options?.randomBytes ?? fillDefaultRandomBytes;
  const rand = getBytes(10);
  if (rand.length < 10) {
    throw new RangeError('randomBytes debe devolver al menos 10 bytes para generar un UUIDv7');
  }

  let timestampMs = rawMs;
  let randA = (((rand[0] ?? 0) & 0x0f) << 8) | (rand[1] ?? 0);

  // Cuando usa el reloj del sistema, garantiza orden estrictamente monotónico
  // incluso al insertar varios registros dentro del mismo milisegundo (RFC 9562 §6.2).
  if (!hasExplicitTimestamp && options?.randomBytes === undefined) {
    if (timestampMs <= lastTimestampMs) {
      timestampMs = lastTimestampMs;
      lastCounter += 1;
      if (lastCounter > MAX_RAND_A) {
        timestampMs += 1;
        lastCounter = 0;
      }
      randA = lastCounter;
    } else {
      lastTimestampMs = timestampMs;
      lastCounter = randA;
    }
  }

  const bytes = new Uint8Array(16);

  // Bytes 0..5: unix_ts_ms (48 bits big-endian sin operaciones bitwise de 32 bits)
  bytes[0] = Math.floor(timestampMs / 0x10000000000) & 0xff;
  bytes[1] = Math.floor(timestampMs / 0x100000000) & 0xff;
  bytes[2] = Math.floor(timestampMs / 0x1000000) & 0xff;
  bytes[3] = Math.floor(timestampMs / 0x10000) & 0xff;
  bytes[4] = Math.floor(timestampMs / 0x100) & 0xff;
  bytes[5] = timestampMs & 0xff;

  // Bytes 6..7: versión 7 (0111) + 12 bits rand_a
  bytes[6] = 0x70 | ((randA >> 8) & 0x0f);
  bytes[7] = randA & 0xff;

  // Bytes 8..15: variante RFC 9562 (10) + 62 bits rand_b
  bytes[8] = ((rand[2] ?? 0) & 0x3f) | 0x80;
  for (let i = 9; i < 16; i++) {
    bytes[i] = rand[i - 6] ?? 0;
  }

  return formatUuidBytes(bytes);
}
