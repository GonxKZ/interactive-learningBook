// Lo único que sabe cuándo se ordena y con qué método.
#pragma once
#include <vector>
#include "giros.hpp"

// region: orden
class Orden {
public:
    explicit Orden(const Giros& de);
    int en(int sitio);  // qué giro va en ese sitio de la lista

private:
    const Giros& giros;
    std::vector<int> cual;  // un montón, y al final lo que ya ha salido
    int listos = 0;
};
// endregion
