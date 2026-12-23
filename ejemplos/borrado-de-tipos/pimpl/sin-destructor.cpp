#include <memory>

class Informe {
public:
    Informe();

private:
    struct Dentro;
    std::unique_ptr<Dentro> dentro_;
};

void usar() { Informe uno; }
