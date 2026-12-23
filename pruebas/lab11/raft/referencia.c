/*
 * Un grupo de servidores de libraft (cowsql/raft) a los que les pasa lo que diga la entrada, un suceso por
 * línea. Después de cada uno escribe cómo ha quedado el servidor que lo ha vivido y qué ha contestado.
 *
 *   H n                      empieza una historia con n servidores, numerados desde 1
 *   T i                      a i se le acaba el plazo
 *   S i                      un cliente pide algo a i, que es líder
 *   R i                      i se reinicia y lee su disco
 *   V i j m p q              i recibe de j una petición de voto: mandato, última posición y su mandato
 *   v i j m c                i recibe de j un voto (c = 1) o una negativa (c = 0)
 *   A i j m p q c k t1…tk    i recibe de j entradas: mandato, posición y mandato anteriores, confirmado y k mandatos
 *   a i j m c p              i recibe de j un acuse: si las acepta, y la posición
 *
 * Todos los registros empiezan por la misma entrada del mandato 1, que en libraft lleva la lista de servidores.
 * No se usa disco ni red: solo `raft_step`, que es una función del suceso y del estado.
 */
#include <raft.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAXIMO 5
#define ENTRADAS 512

static struct raft servidores[MAXIMO + 1];
static raft_term mandato[MAXIMO + 1];
static raft_id voto[MAXIMO + 1];
static raft_term registro[MAXIMO + 1][ENTRADAS];
static unsigned largo[MAXIMO + 1];
static int cuantos;
static raft_time ahora;
static char respuesta[64];
static raft_term mandato_del_lider;

/* libraft reparte a quién le toca liberar cada bloque. Son programas cortos: no se libera nada. */
static void *pedir(void *d, size_t n) { (void)d; return malloc(n); }
static void soltar(void *d, void *p) { (void)d; (void)p; }
static void *pedir_a_cero(void *d, size_t n, size_t t) { (void)d; return calloc(n, t); }
static void *cambiar(void *d, void *p, size_t n) { (void)d; return realloc(p, n); }
static void *pedir_alineado(void *d, size_t a, size_t n) { (void)d; return aligned_alloc(a, (n + a - 1) / a * a); }
static void soltar_alineado(void *d, size_t a, void *p) { (void)d; (void)a; (void)p; }
static struct raft_heap memoria = {NULL, pedir, soltar, pedir_a_cero, cambiar, pedir_alineado, soltar_alineado};

static void exigir(int resultado, const char *que)
{
    if (resultado == 0) return;
    fprintf(stderr, "%s: %s\n", que, raft_strerror(resultado));
    exit(1);
}

static struct raft_entry entrada(raft_term m, int posicion)
{
    struct raft_entry e;
    memset(&e, 0, sizeof e);
    e.term = m;
    if (posicion == 1) {
        struct raft_configuration c;
        char nombre[16];
        raft_configuration_init(&c);
        for (int i = 1; i <= cuantos; i++) {
            snprintf(nombre, sizeof nombre, "s%d", i);
            exigir(raft_configuration_add(&c, (raft_id)i, nombre, RAFT_VOTER), "configuración");
        }
        e.type = RAFT_CHANGE;
        exigir(raft_configuration_encode(&c, &e.buf), "codificar");
    } else {
        e.type = RAFT_COMMAND;
        e.buf.len = 8;
        e.buf.base = calloc(1, 8);
    }
    return e;
}

static void dar(int i, struct raft_event *suceso);

/* Hace lo que pide libraft después de un paso: escribir en el disco y mandar mensajes. */
static void cumplir(int i, struct raft_update *u)
{
    struct raft *r = &servidores[i];
    if (u->flags & RAFT_UPDATE_CURRENT_TERM) mandato[i] = raft_current_term(r);
    if (u->flags & RAFT_UPDATE_VOTED_FOR) voto[i] = raft_voted_for(r);
    if (u->flags & RAFT_UPDATE_MESSAGES) {
        for (unsigned k = 0; k < u->messages.n; k++) {
            struct raft_message *m = &u->messages.batch[k];
            if (m->type == RAFT_REQUEST_VOTE_RESULT) {
                snprintf(respuesta, sizeof respuesta, " v%llu,%d", m->request_vote_result.term,
                         m->request_vote_result.vote_granted);
            } else if (m->type == RAFT_APPEND_ENTRIES_RESULT) {
                struct raft_append_entries_result *a = &m->append_entries_result;
                /* libraft dice que no con la posición que rechaza. Si es la 0, solo lo delata el mandato. */
                snprintf(respuesta, sizeof respuesta, " a%llu,%d", a->term,
                         a->rejected == 0 && a->term == mandato_del_lider);
            }
        }
    }
    if (u->flags & RAFT_UPDATE_ENTRIES) {
        raft_index desde = u->entries.index;
        for (unsigned k = 0; k < u->entries.n; k++) registro[i][desde + k] = u->entries.batch[k].term;
        largo[i] = (unsigned)desde + u->entries.n - 1;
        struct raft_event hecho;
        memset(&hecho, 0, sizeof hecho);
        hecho.type = RAFT_PERSISTED_ENTRIES;
        hecho.persisted_entries.index = largo[i];
        dar(i, &hecho);
    }
}

static void dar(int i, struct raft_event *suceso)
{
    struct raft_update u;
    memset(&u, 0, sizeof u);
    suceso->time = ahora;
    suceso->capacity = 0;
    exigir(raft_step(&servidores[i], suceso, &u), "raft_step");
    cumplir(i, &u);
}

static void arrancar(int i)
{
    char nombre[16];
    struct raft_event e;
    snprintf(nombre, sizeof nombre, "s%d", i);
    memset(&servidores[i], 0, sizeof servidores[i]);
    exigir(raft_init(&servidores[i], NULL, NULL, (raft_id)i, nombre), "raft_init");
    raft_seed(&servidores[i], (unsigned)i);
    raft_set_pre_vote(&servidores[i], false);
    memset(&e, 0, sizeof e);
    e.type = RAFT_START;
    e.start.term = mandato[i];
    e.start.voted_for = voto[i];
    e.start.start_index = 1;
    e.start.n_entries = largo[i];
    e.start.entries = calloc(largo[i], sizeof *e.start.entries);
    for (unsigned k = 0; k < largo[i]; k++) e.start.entries[k] = entrada(registro[i][k + 1], (int)k + 1);
    dar(i, &e);
}

static void escribir(int i)
{
    struct raft *r = &servidores[i];
    printf("%d %llu %llu %llu", (int)raft_state(r), raft_current_term(r), raft_voted_for(r), raft_commit_index(r));
    printf(" %u:", largo[i]);
    for (unsigned k = 1; k <= largo[i]; k++) printf("%s%llu", k == 1 ? "" : ",", registro[i][k]);
    printf("%s\n", respuesta);
}

static void recibir(int i, int j, struct raft_message *m)
{
    struct raft_event e;
    char nombre[16];
    snprintf(nombre, sizeof nombre, "s%d", j);
    m->server_id = (raft_id)j;
    m->server_address = nombre;
    memset(&e, 0, sizeof e);
    e.type = RAFT_RECEIVE;
    e.receive.message = m;
    dar(i, &e);
}

int main(void)
{
    char que;
    int i, j;
    raft_heap_set(&memoria);
    printf("%d.%d.%d\n", RAFT_VERSION_MAJOR, RAFT_VERSION_MINOR, RAFT_VERSION_RELEASE);
    while (scanf(" %c %d", &que, &i) == 2) {
        struct raft_message m;
        struct raft_event e;
        memset(&m, 0, sizeof m);
        memset(&e, 0, sizeof e);
        respuesta[0] = '\0';
        switch (que) {
            case 'H':
                cuantos = i;
                ahora = 0;
                for (int k = 1; k <= cuantos; k++) {
                    mandato[k] = 1;
                    voto[k] = 0;
                    largo[k] = 1;
                    registro[k][1] = 1;
                    arrancar(k);
                }
                printf("H\n");
                continue;
            case 'T':
                if (raft_timeout(&servidores[i]) > ahora) ahora = raft_timeout(&servidores[i]);
                e.type = RAFT_TIMEOUT;
                dar(i, &e);
                break;
            case 'S':
                if (raft_state(&servidores[i]) != RAFT_LEADER) break; /* Quien compara verá que no apunta nada. */
                e.type = RAFT_SUBMIT;
                e.submit.n = 1;
                e.submit.entries = calloc(1, sizeof *e.submit.entries);
                e.submit.entries[0] = entrada(raft_current_term(&servidores[i]), 2);
                dar(i, &e);
                break;
            case 'R':
                arrancar(i);
                break;
            case 'V':
                m.type = RAFT_REQUEST_VOTE;
                m.request_vote.version = 2;
                m.request_vote.disrupt_leader = true; /* Sin él, quien tiene un líder reciente no contesta. */
                if (scanf("%d %llu %llu %llu", &j, &m.request_vote.term, &m.request_vote.last_log_index,
                          &m.request_vote.last_log_term) != 4)
                    return 2;
                m.request_vote.candidate_id = (raft_id)j;
                recibir(i, j, &m);
                break;
            case 'v': {
                int concedido;
                m.type = RAFT_REQUEST_VOTE_RESULT;
                m.request_vote_result.version = 2;
                if (scanf("%d %llu %d", &j, &m.request_vote_result.term, &concedido) != 3) return 2;
                m.request_vote_result.vote_granted = concedido;
                recibir(i, j, &m);
                break;
            }
            case 'A': {
                struct raft_append_entries *a = &m.append_entries;
                m.type = RAFT_APPEND_ENTRIES;
                a->version = 0;
                if (scanf("%d %llu %llu %llu %llu %u", &j, &a->term, &a->prev_log_index, &a->prev_log_term,
                          &a->leader_commit, &a->n_entries) != 6)
                    return 2;
                a->entries = a->n_entries == 0 ? NULL : calloc(a->n_entries, sizeof *a->entries);
                for (unsigned k = 0; k < a->n_entries; k++) {
                    raft_term t;
                    if (scanf("%llu", &t) != 1) return 2;
                    a->entries[k] = entrada(t, (int)(a->prev_log_index + k + 1));
                }
                mandato_del_lider = a->term;
                recibir(i, j, &m);
                break;
            }
            case 'a': {
                int aceptadas;
                raft_index posicion;
                struct raft_append_entries_result *a = &m.append_entries_result;
                m.type = RAFT_APPEND_ENTRIES_RESULT;
                if (scanf("%d %llu %d %llu", &j, &a->term, &aceptadas, &posicion) != 4) return 2;
                a->version = 1;
                a->rejected = aceptadas ? 0 : posicion;
                a->last_log_index = aceptadas ? posicion : posicion - 1;
                recibir(i, j, &m);
                break;
            }
            default:
                return 2;
        }
        escribir(i);
    }
    return 0;
}
