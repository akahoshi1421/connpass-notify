import { GassmaClient } from "../generated/gassma/schemaClient";

let client: GassmaClient | null = null;

export const db = (): GassmaClient => {
  if (!client) client = new GassmaClient();
  return client;
};
