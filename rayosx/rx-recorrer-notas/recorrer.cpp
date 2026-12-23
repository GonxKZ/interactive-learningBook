#include <vector>

int a_mano(const int* desde, const int* hasta) {
    int total = 0;
    while (desde != hasta) total += *desde++;
    return total;
}

int con_vector(const std::vector<int>& notas) {
    int total = 0;
    for (int nota : notas) total += nota;
    return total;
}
