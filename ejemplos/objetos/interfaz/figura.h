struct figura;

/* Lo que se le puede pedir a una figura. */
struct operaciones {
  double (*area)(const struct figura *);
  const char *(*nombre)(const struct figura *);
};

struct figura {
  const struct operaciones *sabe;
  double lado;
};
