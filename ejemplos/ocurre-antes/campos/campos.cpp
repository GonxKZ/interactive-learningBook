// Dos hilos suman a la vez, cada uno en su campo.
#include <print>
#include <thread>

// region: campos
struct Juntos {
    unsigned vidas : 12;
    unsigned puntos : 20;
};
struct Aparte {
    unsigned vidas : 12;
    unsigned : 0; // el siguiente empieza en otro sitio
    unsigned puntos : 20;
};

template <class S> [[gnu::noinline]] void una_vida(S& s) { s.vidas++; }
template <class S> [[gnu::noinline]] void un_punto(S& s) { s.puntos++; }
// endregion

template <class S>
int partidas_malas() {
    int malas = 0;
    for (int partida = 0; partida < 1000; partida++) {
        S s{};
        std::jthread uno{[&] {
            for (int i = 0; i < 4000; i++) una_vida(s);
        }};
        std::jthread otro{[&] {
            for (int i = 0; i < 4000; i++) un_punto(s);
        }};
        uno.join();
        otro.join();
        malas += s.vidas != 4000 || s.puntos != 4000;
    }
    return malas;
}

int main() {
    std::println("bytes que ocupan: {} y {}", sizeof(Juntos), sizeof(Aparte));
    std::println("juntos, faltan sumas en {} de 1000", partidas_malas<Juntos>());
    std::println("aparte, faltan sumas en {} de 1000", partidas_malas<Aparte>());
}
