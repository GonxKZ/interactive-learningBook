// Probar una transformación es dar una tabla y mirar la que sale.
#include <cstddef>
#include <cstdint>
#include <print>
#include <span>
#include <string_view>
#include <vector>

struct Arde {
    std::uint32_t nave;
    float queda;
    bool operator==(const Arde&) const = default;
};

void quema(std::vector<Arde>& arden, std::span<float> vida, float dt) {
    for (std::size_t i = 0; i < arden.size();) {
        vida[arden[i].nave] -= 8 * dt;
        arden[i].queda -= dt;
        if (arden[i].queda > 0) {
            ++i;
        } else {
            arden[i] = arden.back();
            arden.pop_back();
        }
    }
}

// region: casos
struct Caso {
    std::string_view que;
    std::vector<Arde> arden;
    std::vector<float> vida;
    std::vector<Arde> siguen;
    std::vector<float> vida_luego;
};

const std::vector<Caso> CASOS{
    {"no arde ninguna", {}, {100, 100}, {}, {100, 100}},
    {"arde una", {{1, 2}}, {100, 100}, {{1, 1.5F}}, {100, 96}},
    {"se apagan dos seguidas",
     {{0, 0.5F}, {1, 0.5F}, {2, 2}},
     {100, 100, 100},
     {{2, 1.5F}},
     {96, 96, 96}},
};
// endregion

// region: naves
struct Naves {
    std::vector<float> vida;
    std::vector<bool> existe;
    std::vector<Arde> arden;

    std::uint32_t nace() {
        for (std::uint32_t n = 0; n < existe.size(); ++n)
            if (!existe[n]) return existe[n] = true, vida[n] = 100, n;
        vida.push_back(100), existe.push_back(true);
        return std::uint32_t(vida.size() - 1);
    }
    void muere(std::uint32_t nave) { existe[nave] = false; }
    void muere_del_todo(std::uint32_t nave) {
        muere(nave);
        std::erase_if(arden,
                      [&](const Arde& a) { return a.nave == nave; });
    }
    // Tras cada fotograma, ninguna fila puede hablar de quien ya no está.
    std::size_t huerfanas() const {
        std::size_t n = 0;
        for (const Arde& a : arden) n += !existe[a.nave];
        return n;
    }
};
// endregion

int main() {
    for (Caso caso : CASOS) {
        quema(caso.arden, caso.vida, 0.5F);
        const bool bien =
            caso.arden == caso.siguen && caso.vida == caso.vida_luego;
        std::println("{:<24}{}", caso.que, bien ? "bien" : "MAL");
        if (!bien) return 1;
    }
    std::println("");
    for (const bool del_todo : {false, true}) {
        Naves n;
        const std::uint32_t una = n.nace();
        n.arden.push_back({una, 2});
        del_todo ? n.muere_del_todo(una) : n.muere(una);
        const std::size_t sueltas = n.huerfanas();
        const std::uint32_t otra = n.nace();
        quema(n.arden, n.vida, 0.5F);
        std::println("{:<24}huérfanas {}, la nave nueva tiene {} de vida",
                     del_todo ? "borrando sus filas" : "sin borrar sus filas",
                     sueltas, n.vida[otra]);
    }
}
