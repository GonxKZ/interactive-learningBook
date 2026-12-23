#pragma once
#include <algorithm>
#include <cmath>
#include <vector>

struct Intervalo {
    double desde, hasta;
};

// region: media
// Intervalo del 95 % para la media de 30 medidas.
inline Intervalo de_la_media(const std::vector<double>& x) {
    constexpr double T = 2.045;  // de la tabla de Student, para 30
    double n = x.size(), media = 0, cuadrados = 0;
    for (double una : x) media += una / n;
    for (double una : x) cuadrados += (una - media) * (una - media);
    double desviacion = std::sqrt(cuadrados / (n - 1));
    double margen = T * desviacion / std::sqrt(n);
    return {media - margen, media + margen};
}
// endregion

// region: mediana
// Intervalo del 95 % para la mediana de 30 medidas.
inline Intervalo de_la_mediana(std::vector<double> x) {
    std::ranges::sort(x);
    return {x[9], x[20]};  // la décima y la vigésimo primera
}
// endregion

// region: separados
inline bool separados(Intervalo a, Intervalo b) {
    return a.hasta < b.desde || b.hasta < a.desde;
}
// endregion
