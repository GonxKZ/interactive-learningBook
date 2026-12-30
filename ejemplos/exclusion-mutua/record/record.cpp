// Cuatro jugadores apuntan sus puntos en diez millones de partidas. En
// cada una tiene que quedar la puntuación más alta, que siempre es un 4.
#include <atomic>
#include <print>
#include <thread>
#include <vector>

constexpr int partidas = 1'000'000;
std::vector<std::atomic<int>> records(partidas);

// region: mal
void apunta_mal(std::atomic<int>& record, int puntos) {
    if (puntos > record.load()) record.store(puntos);
}
// endregion

// region: bien
void apunta(std::atomic<int>& record, int puntos) {
    int visto = record.load();
    while (puntos > visto && !record.compare_exchange_weak(visto, puntos)) {}
}
// endregion

template <class Funcion>
int equivocadas(Funcion apuntar) {
    int mal = 0;
    for (int vez = 0; vez < 10; vez++) {
        for (auto& record : records) record = 0;
        {
            std::vector<std::jthread> jugadores;
            for (int yo = 0; yo < 4; yo++)
                jugadores.emplace_back([=] {
                    for (int i = 0; i < partidas; i++)
                        apuntar(records[i], (i + yo) % 4 + 1);
                });
        }
        for (auto& record : records) mal += record != 4;
    }
    return mal;
}

int main() {
    std::println("en dos pasos: {} récords equivocados",
                 equivocadas(apunta_mal));
    std::println("comparando:   {} récords equivocados",
                 equivocadas(apunta));
}
