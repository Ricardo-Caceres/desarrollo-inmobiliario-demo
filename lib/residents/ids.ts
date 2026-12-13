/** Token legible y único por instante y por orden de creación; en producción lo daría el servidor. */
export const tokenFor = (now: Date, sequence = 0): string => `${now.getTime().toString(36)}${sequence.toString(36)}`.toUpperCase()
