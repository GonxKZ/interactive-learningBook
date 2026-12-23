#include <print>

class Fraccion {
public:
    Fraccion(int num, int den) : num_{num}, den_{den} {}
    // region: de
    int de(this const Fraccion& esta, int total) {
        return total * esta.num_ / esta.den_;
    }
    // endregion

private:
    int num_;
    int den_;
};

int main() {
    Fraccion f{3, 4};
    std::println("{}", f.de(1000));
}
