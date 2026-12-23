#include <print>
#include <vector>

class Acta {
public:
    std::vector<int>& notas() { return notas_; }

private:
    std::vector<int> notas_{4, 6, 8};
};

int main() {
    Acta acta;
    auto& notas = acta.notas();
    notas[0] = 10;
    std::println("{}", acta.notas()[0]);
}
