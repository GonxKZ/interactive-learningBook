#include <print>
#include <utility>
#include <vector>

// Una torreta que dispara al oír un ruido. Disparar hace ruido.
enum class Evento { ruido, disparo };

// region: en-el-acto
int llamadas = 0;
void avisa(Evento e) {
    volatile char marco[64]{};  // lo que ocupa una función corriente
    marco[0] = 1;
    ++llamadas;
    avisa(e == Evento::ruido ? Evento::disparo : Evento::ruido);
    marco[1] = marco[0];
}
// endregion

// region: por-la-cola
void con_cola(bool lo_nuevo_espera) {
    std::vector<Evento> cola{Evento::ruido, Evento::ruido};
    for (int fotograma = 0; fotograma < 4; ++fotograma) {
        int atendidos = 0;
        std::vector<Evento> ahora = std::exchange(cola, {});
        for (std::size_t i = 0; i < ahora.size() && atendidos < 1000; ++i) {
            ++atendidos;
            const auto otro =
                ahora[i] == Evento::ruido ? Evento::disparo : Evento::ruido;
            (lo_nuevo_espera ? cola : ahora).push_back(otro);
        }
        std::print("{:>6}", atendidos);
    }
    std::println("");
}
// endregion

int main(int argc, char**) {
    if (argc > 1) avisa(Evento::ruido);
    std::println("eventos atendidos en cada fotograma, con un tope de 1000");
    std::print("lo nuevo, en este fotograma: ");
    con_cola(false);
    std::print("lo nuevo, en el siguiente:   ");
    con_cola(true);
}
