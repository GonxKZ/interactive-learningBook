using Cualquiera = int (*)(int, int);
using Seria = int (*)(int, int) noexcept;

int curar(int vida, int puntos) noexcept { return vida + puntos; }

Cualquiera una = curar;
Seria otra = una;
