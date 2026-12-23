int doble(int n) { return 2 * n; }

int const& bien = doble(4);
int& mal = doble(4);
