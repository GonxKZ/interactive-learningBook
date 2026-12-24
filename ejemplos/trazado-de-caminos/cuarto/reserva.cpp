// Quedarse con uno al azar de una fila que pasa una sola vez.
#include "basico.hpp"

// region: reserva
struct Reserva {
    int elegido = -1;
    float suma = 0;   // los pesos de todos los que han pasado
    int vistos = 0;

    void pasa(int cual, float peso, Azar& azar) {
        suma += peso;
        ++vistos;
        if (azar() * suma < peso) elegido = cual;
    }
};
// endregion

// region: juntar
// La otra reserva entra como si fuera un solo candidato con todo su peso.
void junta(Reserva& a, const Reserva& b, Azar& azar) {
    const int vistos = a.vistos + b.vistos;
    a.pasa(b.elegido, b.suma, azar);
    a.vistos = vistos;
}
// endregion

int main() {
    const std::vector<float> pesos = {1, 5, 2, 0, 8, 4};
    float total = 0;
    for (float p : pesos) total += p;
    const int veces = 1'000'000;
    std::vector<int> una(pesos.size()), dos(pesos.size());
    Azar azar(17);
    for (int v = 0; v < veces; ++v) {
        Reserva r;
        for (std::size_t i = 0; i < pesos.size(); ++i) r.pasa(static_cast<int>(i), pesos[i], azar);
        ++una[static_cast<std::size_t>(r.elegido)];

        Reserva a, b;
        for (std::size_t i = 0; i < pesos.size(); ++i) (i < 3 ? a : b).pasa(static_cast<int>(i), pesos[i], azar);
        junta(a, b, azar);
        ++dos[static_cast<std::size_t>(a.elegido)];
    }
    std::printf("candidato  peso   le toca   en una fila   en dos y juntando\n");
    for (std::size_t i = 0; i < pesos.size(); ++i)
        std::printf("%5zu      %3.0f    %5.2f %%     %5.2f %%        %5.2f %%\n", i, pesos[i],
                    100 * pesos[i] / total, 100.0 * una[i] / veces, 100.0 * dos[i] / veces);
}
