#include <iomanip>
#include <iostream>
#include <map>
#include <numeric>
#include <string>
#include <vector>

// region: todo
struct Nota {
    std::string quien;
    double cuanto;
};

int main() {
    std::vector<Nota> notas = {{"Ana", 7.5}, {"Luis", 4.0}, {"Ana", 9.0}, {"Marta", 6.5}, {"Luis", 5.5}};

    std::map<std::string, std::vector<double>> por_nombre;
    for (const Nota &nota : notas) por_nombre[nota.quien].push_back(nota.cuanto);

    int puesto = 1;
    for (const auto &par : por_nombre) {
        double suma = std::accumulate(par.second.begin(), par.second.end(), 0.0);
        std::cout << puesto << ". " << std::left << std::setw(6) << par.first << std::right << std::fixed
                  << std::setprecision(2) << suma / par.second.size() << '\n';
        puesto++;
    }
}
// endregion
