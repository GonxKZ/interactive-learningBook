#include "informe.hpp"

#include <numeric>
#include <utility>
#include <vector>

struct Informe::Dentro {
    std::string titulo;
    std::vector<int> notas;
#ifdef CAMBIO
    std::string autor;
#endif
};

Informe::Informe(std::string titulo)
    : dentro_(std::make_unique<Dentro>(std::move(titulo))) {}
Informe::~Informe() = default;
Informe::Informe(Informe&&) noexcept = default;
Informe& Informe::operator=(Informe&&) noexcept = default;

void Informe::apuntar(int nota) { dentro_->notas.push_back(nota); }
double Informe::media() const {
    auto const& n = dentro_->notas;
    return std::accumulate(n.begin(), n.end(), 0.0) / n.size();
}
