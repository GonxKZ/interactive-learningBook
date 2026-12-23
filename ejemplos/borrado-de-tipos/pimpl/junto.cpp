#include "junto.hpp"

#include <numeric>
#include <utility>

Junto::Junto(std::string titulo) : titulo_(std::move(titulo)) {}
void Junto::apuntar(int nota) { notas_.push_back(nota); }
double Junto::media() const {
    return std::accumulate(notas_.begin(), notas_.end(), 0.0) / notas_.size();
}
