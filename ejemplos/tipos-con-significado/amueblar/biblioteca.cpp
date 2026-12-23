#include <cstddef>
#include <vector>

struct Metros { double valor; };

double media(const double* datos, std::size_t cuantos);   // la da una biblioteca

double altura_media(const std::vector<Metros>& alturas) {
    return media(alturas.data(), alturas.size());
}
