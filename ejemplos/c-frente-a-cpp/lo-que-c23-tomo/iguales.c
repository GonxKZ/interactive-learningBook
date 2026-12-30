#include <stddef.h>

constexpr int LIMITE = 10;
static_assert(LIMITE > 3);

[[nodiscard]] bool cabe(int cuantos) { return cuantos < LIMITE; }

int *nada(void) { return nullptr; }
