#include <functional>

struct Base {
    virtual int hacer(int n) const = 0;
};

int por_virtual(Base const& b) { return b.hacer(7); }

int por_function(std::function<int(int)> const& f) { return f(7); }
