#include <array>
#include <cstdio>
#include <utility>

// region: tablas
// Claves de dos cifras. En la primera tabla, la casilla es la cifra de las unidades,
// y en la segunda, la de las decenas. El 0 es «vacía».
std::array<std::array<int, 10>, 2> tabla{};

int casilla(int clave, int cual) { return cual == 0 ? clave % 10 : clave / 10; }
// endregion

// region: buscar
bool esta(int clave) {
    return tabla[0][casilla(clave, 0)] == clave || tabla[1][casilla(clave, 1)] == clave;
}
// endregion

// region: poner
bool poner(int clave) {
    int cual = 0;
    for (int expulsadas = 0; expulsadas < 12; ++expulsadas) {
        const int i = casilla(clave, cual);
        std::swap(clave, tabla[cual][i]);
        std::printf("  tabla %d, casilla %d", cual + 1, i);
        if (clave == 0) {
            std::puts(", vacía");
            return true;
        }
        std::printf(": sale la %d\n", clave);
        cual = 1 - cual;
    }
    return false;
}
// endregion

int main() {
    for (int clave : {11, 21, 12, 31, 22}) {
        std::printf("entra la %d\n", clave);
        if (!poner(clave)) std::puts("  doce expulsiones: hay que rehacer las tablas");
    }
    std::printf("la 12 %s\n", esta(12) ? "está" : "no está");
    std::puts("entra la 32");
    if (!poner(32)) std::puts("  doce expulsiones: hay que rehacer las tablas");
}
