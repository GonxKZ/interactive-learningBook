#pragma once
#include <limits>
#include <utility>
#include <vector>

enum { ALBA, BREZO, CARDO, DUNA, ENCINA, FRESNO, HAYA, CUANTOS };
inline const char* const NOMBRES[]{"Alba", "Brezo", "Cardo", "Duna", "Encina", "Fresno", "Haya"};

// region: tramos
struct Tramo {
    int km, a, b;
};
/** Los once tramos de «Recorrer un grafo». */
inline const std::vector<Tramo> TRAMOS{{7, ALBA, BREZO},   {4, ALBA, CARDO},    {9, BREZO, DUNA},   {3, BREZO, CARDO},
                                       {8, CARDO, DUNA},   {11, CARDO, ENCINA}, {2, DUNA, ENCINA},  {10, DUNA, FRESNO},
                                       {5, ENCINA, FRESNO}, {12, FRESNO, HAYA}, {6, ENCINA, HAYA}};
// endregion
constexpr int NUNCA = std::numeric_limits<int>::max(), NADIE = -1;

/** De cada pueblo, los vecinos y los kilómetros. */
inline std::vector<std::vector<std::pair<int, int>>> vecinos() {
    std::vector<std::vector<std::pair<int, int>>> de(CUANTOS);
    for (const auto [km, a, b] : TRAMOS) de[a].emplace_back(b, km), de[b].emplace_back(a, km);
    return de;
}
