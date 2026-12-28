// Apagar las chispas que se han ido lejos, y su prueba.
#include <algorithm>
#include <cstddef>
#include <print>
#include <string_view>
#include <utility>
#include <vector>

struct Justa {
    float x, y, vx, vy, edad;
};
struct Reserva {
    std::vector<Justa> chispas;
    std::size_t activas = 0;

    void enciende(const Justa& nueva) { chispas[activas++] = nueva; }
    void apaga(std::size_t i) { chispas[i] = chispas[--activas]; }
};

// region: apaga
void apaga_lejanas(Reserva& c, float lejos) {
    for (std::size_t i = 0; i < c.activas;)
        if (c.chispas[i].x > lejos)
            c.apaga(i);
        else
            ++i;
}
// endregion

void salteando(Reserva& c, float lejos) {
    for (std::size_t i = 0; i < c.activas; ++i)
        if (c.chispas[i].x > lejos) c.apaga(i);
}

// region: prueba
using Equis = std::vector<float>;
struct Caso {
    std::string_view que;
    Equis entran, quedan;  // con la distancia en 5
};
const std::vector<Caso> CASOS{
    {"ninguna chispa", {}, {}},
    {"ninguna lejana", {1, 2, 3}, {1, 2, 3}},
    {"todas lejanas", {9, 9}, {}},
    {"una sola", {1, 9, 3}, {1, 3}},
    {"cae otra lejana", {9, 1, 9, 9}, {1}},
};

bool bien(const Caso& caso, auto apaga) {
    Reserva c{std::vector<Justa>(8)};
    for (const float x : caso.entran) c.enciende({x, 0, 0, 0, 0});
    apaga(c, 5.0F);
    Equis quedan;
    for (std::size_t i = 0; i < c.activas; ++i)
        quedan.push_back(c.chispas[i].x);
    std::ranges::sort(quedan);  // apagar las cambia de orden
    return quedan == caso.quedan;
}
// endregion

int main() {
    std::println("{:<20}{:<8}{}", "", "bien", "con el ++i de más");
    const auto dice = [](bool va) { return va ? "bien" : "MAL"; };
    for (const Caso& caso : CASOS)
        std::println("{:<20}{:<8}{}", caso.que, dice(bien(caso, apaga_lejanas)),
                     dice(bien(caso, salteando)));
}
