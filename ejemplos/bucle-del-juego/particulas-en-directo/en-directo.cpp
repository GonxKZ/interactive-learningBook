#include <print>

#include "caja.hpp"

using Moviles = std::vector<Movil>;

// region: mezclar
// La rejilla cambia las partículas de sitio en el array, así que primero se ordenan.
Moviles por_identificador(const Caja& caja) {
    Moviles todas = caja.moviles();
    std::ranges::sort(todas, {}, &Movil::id);
    return todas;
}

Moviles mezclar(const Moviles& previo, const Moviles& actual, float parte) {
    Moviles visto = actual;
    for (std::size_t i = 0; i < visto.size(); i++) {
        visto[i].x = previo[i].x + (actual[i].x - previo[i].x) * parte;
        visto[i].y = previo[i].y + (actual[i].y - previo[i].y) * parte;
    }
    return visto;
}
// endregion

// Lo más que se mueve una misma partícula de una imagen a la siguiente.
float mayor_salto(const Moviles& una, const Moviles& otra) {
    float mayor = 0;
    for (const Movil& a : una)
        for (const Movil& b : otra)
            if (a.id == b.id) mayor = std::max(mayor, std::hypot(a.x - b.x, a.y - b.y));
    return mayor;
}

// region: bucle
// Recibe lo que dura cada imagen. En el juego lo dirá el reloj; aquí, una lista.
template <class Foto>
float jugar(const std::vector<float>& duraciones, Foto foto) {
    Caja caja(partida(64, 2026), lado_para(64), 1);
    Moviles previo = foto(caja), actual = previo, antes = previo;
    float acumulado = 0, salto = 0;
    for (float dura : duraciones) {
        acumulado += std::min(dura, 0.25f);
        while (acumulado >= DT) {
            previo = actual;
            caja.avanzar(1);
            actual = foto(caja);
            acumulado -= DT;
        }
        Moviles visto = mezclar(previo, actual, acumulado / DT);
        salto = std::max(salto, mayor_salto(antes, visto));
        antes = visto;
    }
    return salto;
}
// endregion

int main() {
    std::vector<float> a_144(288, 1.0f / 144);  // dos segundos
    float mal = jugar(a_144, [](const Caja& caja) { return caja.moviles(); });
    float bien = jugar(a_144, por_identificador);
    std::println("tal como están en el array: salta hasta {:.2f} m", mal);
    std::println("por identificador:          salta hasta {:.2f} m", bien);
}
