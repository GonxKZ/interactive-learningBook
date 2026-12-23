// Lo único que sabe si los giros están escritos o se calculan.
#pragma once
#include <string_view>
#include <vector>
#include "lineas.hpp"

// region: giros
class Giros {
public:
    explicit Giros(const Lineas& de);

    int cuantos() const;
    int palabras(int giro) const;
    std::string_view palabra(int giro, int i) const;

private:
    struct Giro {
        int linea, desde;
    };
    const Lineas& lineas;
    std::vector<Giro> giros;
};
// endregion
