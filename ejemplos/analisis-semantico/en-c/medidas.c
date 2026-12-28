typedef double metros;
typedef double pies;

metros sube(metros altura) { return altura + 100; }

pies pista = 900;
int main() { return sube(pista) > 1000; }
