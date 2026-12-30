CC = gcc
CFLAGS = -std=c23 -MMD -MP

particulas: principal.o fisica.o
	$(CC) $^ -lm -o $@

-include principal.d fisica.d
