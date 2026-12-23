#include <algorithm>
#include <print>
#include <random>
#include <vector>

// region: partida
struct Partida {
    int nave = 0;       // en qué columna está, de 0 a 9
    int meteorito = 0;  // en qué columna cae el siguiente
    int golpes = 0;
    std::minstd_rand azar{2026};      // el de la partida
    std::minstd_rand azar_visto{99};  // el de los adornos
};

void paso(Partida& p, int tecla) {
    p.nave = std::clamp(p.nave + tecla, 0, 9);
    if (p.nave == p.meteorito) p.golpes++;
    p.meteorito = static_cast<int>(p.azar() % 10);
}
// endregion

// region: dibujar
int dibujar(Partida& p) {
    return static_cast<int>(p.azar_visto() % 320);  // en qué píxel sale la chispa
}
// endregion

// region: jugar
// Quien juega intenta apartarse. Devuelve lo que ha ido pulsando, un número por paso.
std::vector<int> jugar(Partida& p) {
    std::vector<int> teclas;
    for (int i = 0; i < 600; i++) {
        int tecla = p.meteorito > p.nave ? -1 : 1;
        teclas.push_back(tecla);
        paso(p, tecla);
        dibujar(p);
    }
    return teclas;
}

void repetir(Partida& p, const std::vector<int>& teclas, int pasos_por_imagen) {
    for (std::size_t i = 0; i < teclas.size(); i++) {
        paso(p, teclas[i]);
        if ((i + 1) % pasos_por_imagen == 0) dibujar(p);
    }
}
// endregion

int main() {
    Partida grabada, igual, a_la_mitad;
    std::vector<int> teclas = jugar(grabada);
    repetir(igual, teclas, 1);
    repetir(a_la_mitad, teclas, 2);
    std::println("la partida:                  {:3} golpes", grabada.golpes);
    std::println("repetida, 60 imágenes por s: {:3} golpes", igual.golpes);
    std::println("repetida, 30 imágenes por s: {:3} golpes", a_la_mitad.golpes);
}
