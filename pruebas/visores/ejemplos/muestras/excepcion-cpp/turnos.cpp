#include <iostream>
#include <vector>

int main() {
    std::vector<int> turnos{8, 14, 22};
    for (std::size_t i = 0; i <= turnos.size(); ++i) {
        std::cout << "turno " << i << ": " << turnos.at(i) << " h\n";
    }
}
