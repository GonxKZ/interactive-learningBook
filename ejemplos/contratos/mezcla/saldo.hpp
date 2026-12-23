#pragma once

inline int descontar(int saldo, int gasto) [[pre: gasto <= saldo]] { return saldo - gasto; }

int tienda();
int banco();
