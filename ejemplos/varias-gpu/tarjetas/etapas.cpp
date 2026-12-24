// Cuatro tarjetas en fila, cada una con la cuarta parte de las capas. Qué hace cada una en cada momento.
#include <algorithm>
#include <cstdio>
#include <string>
#include <vector>

constexpr int ETAPAS = 4;

// region: horario
/** Una casilla por unidad de tiempo. En mayúscula, la ida de un trozo del
    lote. En minúscula, su vuelta. */
std::vector<std::string> horario(int trozos) {
    const int dura = 2 * (trozos + ETAPAS - 1);
    std::vector<std::string> tarjeta(ETAPAS, std::string(dura, '.'));
    std::vector<int> libre(ETAPAS, 0);
    auto ocupar = [&](int etapa, int desde, char letra) {
        const int cuando = std::max(libre[etapa], desde);
        tarjeta[etapa][cuando] = letra;
        return libre[etapa] = cuando + 1;
    };
    std::vector<int> listo(trozos, 0);
    for (int i = 0; i < trozos; i++)
        for (int e = 0; e < ETAPAS; e++) listo[i] = ocupar(e, listo[i], 'A' + i);
    for (int i = 0; i < trozos; i++)
        for (int e = ETAPAS; e-- > 0;) listo[i] = ocupar(e, listo[i], 'a' + i);
    return tarjeta;
}
// endregion

int main() {
    for (int trozos : {1, 4}) {
        std::printf("el lote en %d\n", trozos);
        const auto tarjeta = horario(trozos);
        for (int e = 0; e < ETAPAS; e++) std::printf("  tarjeta %d  %s\n", e, tarjeta[e].c_str());
        std::printf("\n");
    }
    std::printf("%8s %10s\n", "trozos", "trabajando");
    for (int trozos : {1, 2, 4, 8, 16, 32}) {
        int ocupadas = 0, todas = 0;
        for (const auto &t : horario(trozos))
            ocupadas += t.size() - std::count(t.begin(), t.end(), '.'), todas += t.size();
        std::printf("%8d %8.0f %%\n", trozos, 100.0 * ocupadas / todas);
    }
}
