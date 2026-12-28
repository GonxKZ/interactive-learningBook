#include <generator>
#include <vector>

// region: anidada
void recorre(const std::vector<int> &notas) {
    for (int nota : notas) co_yield nota;
}

std::generator<int> todas(std::vector<int> notas) {
    recorre(notas);
    co_return;
}
// endregion
