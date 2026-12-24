function conAny(x: any): any { return x; }
function conUnknown(x: unknown): unknown { return x; }
function conT<T>(x: T): T { return x; }

const a = conAny("ocho") * 2;
const b = conUnknown("ocho") * 2;
const c = conT("ocho") * 2;
