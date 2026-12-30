#include <print>
#include <stdexcept>
#include <string>
#include <vector>

using Pasillos = std::vector<std::vector<int>>;  // de cada sala, adónde se va

// Las salas a las que se puede ir desde la primera.
std::vector<bool> alcanzables(const Pasillos& pasillos) {
    std::vector<bool> vista(pasillos.size());
    std::vector<int> por_ver{0};
    vista[0] = true;
    for (std::size_t i = 0; i < por_ver.size(); ++i)
        for (const int s : pasillos[por_ver[i]])
            if (!vista[s]) vista[s] = true, por_ver.push_back(s);
    return vista;
}

// region: builder
class Nivel {
public:
    class Obra;
    std::size_t salas() const { return pasillos.size(); }

private:
    explicit Nivel(Pasillos p) : pasillos{std::move(p)} {}
    Pasillos pasillos;
};

class Nivel::Obra {
public:
    int sala() {
        pasillos.emplace_back();
        return static_cast<int>(pasillos.size()) - 1;
    }
    void pasillo(int a, int b) {
        pasillos.at(a).push_back(b);
        pasillos.at(b).push_back(a);
    }
    Nivel acaba() && {
        if (pasillos.empty()) throw std::invalid_argument{"no hay salas"};
        const auto se_llega = alcanzables(pasillos);
        for (std::size_t s = 0; s < se_llega.size(); ++s)
            if (!se_llega[s])
                throw std::invalid_argument{"no se puede llegar a la sala " +
                                            std::to_string(s)};
        return Nivel{std::move(pasillos)};
    }

private:
    Pasillos pasillos;
};
// endregion

int main() {
    for (const bool se_olvida : {false, true}) {
        try {
            // region: usa
            Nivel::Obra obra;
            const int entrada = obra.sala();
            const int pozo = obra.sala();
            const int tesoro = obra.sala();
            obra.pasillo(entrada, pozo);
            if (!se_olvida) obra.pasillo(pozo, tesoro);
            const Nivel nivel = std::move(obra).acaba();
            // endregion
            std::println("un nivel de {} salas", nivel.salas());
        } catch (const std::invalid_argument& e) {
            std::println("no sale ningún nivel: {}", e.what());
        }
    }
}
