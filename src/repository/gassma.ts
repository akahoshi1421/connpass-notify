import { GassmaClient } from "../generated/gassma/schemaClient";

/**
 * 紐付くスプレッドシートに対する GASsma クライアント。
 * `gassma.<シート名>.findMany(...)` のように Prisma 風 API でアクセスする。
 */
export const gassma = new GassmaClient();
