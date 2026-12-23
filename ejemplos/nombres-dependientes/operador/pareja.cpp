#include <algorithm>
#include <iostream>
#include <iterator>
#include <utility>
#include <vector>

#ifdef PROPIO
struct Pareja {
    int first, second;
};
#else
using Pareja = std::pair<int, int>;
#endif

std::ostream& operator<<(std::ostream& s, Pareja p) {
    return s << '(' << p.first << ", " << p.second << ")\n";
}

int main() {
    std::vector<Pareja> notas{{1, 7}, {2, 9}};
    std::cout << notas[0];
    std::copy(notas.begin(), notas.end(), std::ostream_iterator<Pareja>(std::cout));
}
