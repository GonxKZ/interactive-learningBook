#include <memory>

class Emisor {
public:
    Emisor();
    ~Emisor();

private:
    struct Dentro;
    std::unique_ptr<Dentro> d;
};

void duplica(const Emisor& e) { Emisor otro = e; }
