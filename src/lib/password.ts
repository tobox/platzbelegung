import { hash, verify } from "@node-rs/argon2";

export const hashPassword = (pw: string) => hash(pw, { memoryCost: 19456, timeCost: 2, parallelism: 1 });
export const verifyPassword = (hashed: string, pw: string) => verify(hashed, pw).catch(() => false);

/** Lesbares Startpasswort, z. B. "kabine-wiese-7342" */
export function generatePassword(): string {
  const words = ["anpfiff", "abseits", "flanke", "freistoss", "torwart", "elfmeter", "ecke", "pass", "dribbling", "kopfball", "libero", "konter", "rasen", "netz", "pfosten", "latte"];
  const pick = () => words[Math.floor(Math.random() * words.length)];
  return `${pick()}-${pick()}-${Math.floor(1000 + Math.random() * 9000)}`;
}
