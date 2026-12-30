// Dos que escuchan lo mismo, apuntados en un orden y en el otro.
#include <cstdio>
#include <functional>
#include <vector>

struct Choque {
    int puntos;
};

// region: aviso
struct Aviso {
    std::vector<std::function<void(Choque)>> escuchan;
    void anuncia(Choque c) const {
        for (const auto& quien : escuchan) quien(c);
    }
};
// endregion

int partida(bool guarda_primero) {
    int marcador = 0, en_el_disco = 0;
    Aviso choque;
    // region: escuchan
    auto cuenta = [&](Choque c) { marcador += c.puntos; };
    auto guarda = [&](Choque) { en_el_disco = marcador; };
    // endregion
    if (guarda_primero) choque.escuchan = {guarda, cuenta};
    else choque.escuchan = {cuenta, guarda};
    for (int puntos : {10, 10, 50}) choque.anuncia({puntos});
    std::printf("  en la pantalla %d, en el disco %d\n", marcador, en_el_disco);
    return en_el_disco;
}

int main() {
    std::puts("se apunta antes quien cuenta");
    partida(false);
    std::puts("se apunta antes quien guarda");
    partida(true);
}
