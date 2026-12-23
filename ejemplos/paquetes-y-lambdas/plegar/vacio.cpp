int resta(auto... n) { return (... - n); }

int main() { return resta(); }
