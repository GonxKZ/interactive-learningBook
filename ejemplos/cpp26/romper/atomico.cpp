// atomic_store con un shared_ptr
#include <memory>
int main() {
    std::shared_ptr<int> p;
    std::atomic_store(&p, std::make_shared<int>(3));
}
