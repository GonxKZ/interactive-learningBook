/*
 * Escribe en RocksDB las claves que le lleguen y cuenta cuántos bytes acaban en el disco.
 *
 * Primera línea de la entrada: escrituras por memtable, tablas del nivel 0 que disparan una fusión, cuántas
 * veces mayor es cada nivel y bytes de cada valor. Después, una clave por línea.
 *
 * Para que no dependa de los hilos, cada memtable se vuelca a mano al llegar a su número de escrituras y se
 * espera a que acaben las fusiones antes de seguir. Los archivos están en memoria (`NewMemEnv`).
 */
#include <rocksdb/db.h>
#include <rocksdb/env.h>
#include <rocksdb/statistics.h>
#include <rocksdb/table.h>
#include <rocksdb/version.h>

#include <cstdio>
#include <cstdlib>
#include <memory>
#include <string>
#include <vector>

namespace rdb = ROCKSDB_NAMESPACE;

static void exigir(const rdb::Status &estado)
{
    if (estado.ok()) return;
    std::fprintf(stderr, "%s\n", estado.ToString().c_str());
    std::exit(1);
}

static std::string comoClave(int clave)
{
    char texto[17];
    std::snprintf(texto, sizeof texto, "%016d", clave);
    return texto;
}

struct Prueba {
    int porMemtable, enNivelCero, razon, valor;
    /* Lo que ocupa una tabla recién volcada; 0 si todavía no se sabe. */
    std::uint64_t tabla;
};

static std::unique_ptr<rdb::DB> abrir(rdb::Env *env, const Prueba &p, rdb::Options &opciones)
{
    const std::uint64_t tabla = p.tabla == 0 ? 1u << 20 : p.tabla;
    opciones.env = env;
    opciones.create_if_missing = true;
    opciones.compression = rdb::kNoCompression;
    opciones.statistics = rdb::CreateDBStatistics();
    opciones.write_buffer_size = 64u << 20; /* No se llena nunca: se vuelca a mano. */
    opciones.level0_file_num_compaction_trigger = p.enNivelCero;
    opciones.target_file_size_base = tabla;
    opciones.target_file_size_multiplier = 1;
    opciones.max_bytes_for_level_base = tabla * static_cast<std::uint64_t>(p.enNivelCero);
    opciones.max_bytes_for_level_multiplier = p.razon;
    opciones.level_compaction_dynamic_level_bytes = false;
    opciones.compaction_pri = rdb::kOldestSmallestSeqFirst;
    opciones.max_background_jobs = 1;
    rdb::BlockBasedTableOptions bloques;
    bloques.block_size = 4096;
    opciones.table_factory.reset(rdb::NewBlockBasedTableFactory(bloques));
    rdb::DB *db = nullptr;
    exigir(rdb::DB::Open(opciones, "/prueba", &db));
    return std::unique_ptr<rdb::DB>(db);
}

static void volcar(rdb::DB &db)
{
    rdb::FlushOptions volcado;
    volcado.wait = true;
    exigir(db.Flush(volcado));
    rdb::WaitForCompactOptions espera;
    exigir(db.WaitForCompact(espera));
}

static std::uint64_t cuantoOcupaUnaTabla(const Prueba &p)
{
    std::unique_ptr<rdb::Env> env(rdb::NewMemEnv(rdb::Env::Default()));
    rdb::Options opciones;
    auto db = abrir(env.get(), p, opciones);
    const std::string valor(static_cast<std::size_t>(p.valor), 'v');
    for (int i = 0; i < p.porMemtable; i++) exigir(db->Put({}, comoClave(i), valor));
    volcar(*db);
    return opciones.statistics->getTickerCount(rdb::FLUSH_WRITE_BYTES);
}

int main()
{
    Prueba p{};
    if (std::scanf("%d %d %d %d", &p.porMemtable, &p.enNivelCero, &p.razon, &p.valor) != 4) return 2;
    std::vector<int> claves;
    for (int clave; std::scanf("%d", &clave) == 1;) claves.push_back(clave);
    p.tabla = cuantoOcupaUnaTabla(p);

    std::unique_ptr<rdb::Env> env(rdb::NewMemEnv(rdb::Env::Default()));
    rdb::Options opciones;
    auto db = abrir(env.get(), p, opciones);
    const std::string valor(static_cast<std::size_t>(p.valor), 'v');
    int van = 0;
    for (int clave : claves) {
        exigir(db->Put({}, comoClave(clave), valor));
        if (++van % p.porMemtable == 0) volcar(*db);
    }

    const double usuario = static_cast<double>(claves.size()) * (16 + p.valor);
    const auto &cuentas = *opciones.statistics;
    std::printf("{\"version\":\"%d.%d.%d\",\"tabla\":%llu,\"volcado\":%.4f,\"fusion\":%.4f,\"tablas\":[",
                ROCKSDB_MAJOR, ROCKSDB_MINOR, ROCKSDB_PATCH, static_cast<unsigned long long>(p.tabla),
                static_cast<double>(cuentas.getTickerCount(rdb::FLUSH_WRITE_BYTES)) / usuario,
                static_cast<double>(cuentas.getTickerCount(rdb::COMPACT_WRITE_BYTES)) / usuario);
    for (int nivel = 0; nivel < 7; nivel++) {
        std::string valorDe;
        db->GetProperty("rocksdb.num-files-at-level" + std::to_string(nivel), &valorDe);
        std::printf("%s%s", nivel == 0 ? "" : ",", valorDe.c_str());
    }
    std::uint64_t ocupa = 0;
    db->GetIntProperty(rdb::DB::Properties::kLiveSstFilesSize, &ocupa);
    std::printf("],\"ocupa\":%llu}\n", static_cast<unsigned long long>(ocupa));
    return 0;
}
