#include <algorithm>
#include <cstdio>
#include <string>

#ifndef AFORO
#define AFORO 20
#endif

// region: plano
constexpr char plano[] = {
#embed "plano.txt"
};
constexpr long butacas = std::ranges::count(plano, 'o');

constexpr std::string en_letras(long n) { return n < 10 ? std::string(1, char('0' + n)) : en_letras(n / 10) + en_letras(n % 10); }
static_assert(butacas <= AFORO, "el plano tiene " + en_letras(butacas) + " butacas y caben " + en_letras(AFORO));
// endregion

// region: buscar
struct Butaca {
    int fila = 0, sitio = 0;
    explicit operator bool() const { return fila > 0; }
};

/** La butaca número n, contando las filas desde la pantalla. */
Butaca buscar(int n) {
    Butaca aqui{1, 0};
    for (const char c : plano) {
        ++aqui.sitio;
        if (c == '\n') aqui = {aqui.fila + 1, 0};
        if (c == 'o' && --n == 0) return aqui;
    }
    return {};
}
Butaca buscar(double) = delete("las butacas van de una en una");
// endregion

// region: usar
int main() {
    for (const int n : {4, 17, 30}) {
        if (auto [fila, sitio] = buscar(n)) std::printf("la %d está en la fila %d, sitio %d\n", n, fila, sitio);
        else std::printf("la %d no existe\n", n);
    }
    auto [fila, _] = buscar(8);
    std::printf("la 8 es de la fila %d\n", fila);
#ifdef CON_DECIMALES
    buscar(2.5);
#endif
}
// endregion
