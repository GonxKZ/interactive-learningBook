// Lo justo de Vulkan para hacer árboles y lanzarles rayos.
#pragma once
#include <algorithm>
#include <array>
#include <chrono>
#include <cstdlib>
#include <cstring>
#include <functional>
#include <print>
#include <span>
#include <string_view>
#include <vector>

#include "rayos.spv.hpp"
#include "vulkan.h"

inline void exige(VkResult r, std::string_view que) {
    if (r == VK_SUCCESS) return;
    std::println("falla {}: {}", que, static_cast<int>(r));
    std::exit(1);
}

struct Trozo {  // un pedazo de la memoria de la tarjeta
    VkBuffer cual{};
    VkDeviceMemory memoria{};
    VkDeviceSize bytes = 0;
    VkDeviceAddress sitio = 0;
};

struct Arbolito {
    VkAccelerationStructureKHR cual{};
    Trozo trozo;
    VkDeviceAddress sitio = 0;
    double ms = 0;
};

// Lo que se le puede pedir a un rayo, con los números de Vulkan.
enum class Modo { SIN_PREGUNTAR, PREGUNTANDO, SOLO_SI_DA };
inline constexpr std::array<std::uint32_t, 3> MODOS{
    0x01,         // todo es opaco
    0x02,         // nada lo es, y en cada triángulo se pregunta
    0x01 | 0x04,  // vale con el primero que aparezca
};

class Maquina {
public:
    VkDevice d{};
    VkPhysicalDevice fisica{};
    float periodo = 0;

    Maquina() {
        VkApplicationInfo app{.sType = VK_STRUCTURE_TYPE_APPLICATION_INFO};
        app.apiVersion = VK_MAKE_API_VERSION(0, 1, 2, 0);
        VkInstanceCreateInfo ci{.sType = VK_STRUCTURE_TYPE_INSTANCE_CREATE_INFO};
        ci.pApplicationInfo = &app;
        exige(vkCreateInstance(&ci, nullptr, &instancia), "la instancia");
        std::uint32_t n = 1;
        const VkResult hay = vkEnumeratePhysicalDevices(instancia, &n, &fisica);
        if (n == 0 || (hay != VK_SUCCESS && hay != VK_INCOMPLETE)) exige(VK_ERROR_INITIALIZATION_FAILED, "buscar la tarjeta");
        VkPhysicalDeviceProperties p{};
        vkGetPhysicalDeviceProperties(fisica, &p);
        vkGetPhysicalDeviceMemoryProperties(fisica, &memorias);
        periodo = p.limits.timestampPeriod;
        std::println("{}", p.deviceName);

        VkPhysicalDeviceRayQueryFeaturesKHR rayos{.sType = VK_STRUCTURE_TYPE_PHYSICAL_DEVICE_RAY_QUERY_FEATURES_KHR};
        rayos.rayQuery = VK_TRUE;
        VkPhysicalDeviceAccelerationStructureFeaturesKHR arboles{.sType = VK_STRUCTURE_TYPE_PHYSICAL_DEVICE_ACCELERATION_STRUCTURE_FEATURES_KHR};
        arboles.pNext = &rayos, arboles.accelerationStructure = VK_TRUE;
        VkPhysicalDeviceBufferDeviceAddressFeatures sitios{.sType = VK_STRUCTURE_TYPE_PHYSICAL_DEVICE_BUFFER_DEVICE_ADDRESS_FEATURES};
        sitios.pNext = &arboles, sitios.bufferDeviceAddress = VK_TRUE;
        const float prioridad = 1;
        VkDeviceQueueCreateInfo q{.sType = VK_STRUCTURE_TYPE_DEVICE_QUEUE_CREATE_INFO};
        q.queueCount = 1, q.pQueuePriorities = &prioridad;
        const std::vector<const char*> extras{VK_KHR_ACCELERATION_STRUCTURE_EXTENSION_NAME, VK_KHR_DEFERRED_HOST_OPERATIONS_EXTENSION_NAME, VK_KHR_RAY_QUERY_EXTENSION_NAME};
        VkDeviceCreateInfo di{.sType = VK_STRUCTURE_TYPE_DEVICE_CREATE_INFO};
        di.pNext = &sitios, di.queueCreateInfoCount = 1, di.pQueueCreateInfos = &q;
        di.enabledExtensionCount = static_cast<std::uint32_t>(extras.size()), di.ppEnabledExtensionNames = extras.data();
        exige(vkCreateDevice(fisica, &di, nullptr, &d), "abrir la tarjeta");
        vkGetDeviceQueue(d, 0, 0, &cola);
        VkCommandPoolCreateInfo pi{.sType = VK_STRUCTURE_TYPE_COMMAND_POOL_CREATE_INFO};
        exige(vkCreateCommandPool(d, &pi, nullptr, &reserva_de_ordenes), "las órdenes");
        VkQueryPoolCreateInfo qi{.sType = VK_STRUCTURE_TYPE_QUERY_POOL_CREATE_INFO};
        qi.queryType = VK_QUERY_TYPE_TIMESTAMP, qi.queryCount = 2;
        exige(vkCreateQueryPool(d, &qi, nullptr, &relojes), "los relojes");
        busca(hacer, "vkCmdBuildAccelerationStructuresKHR");
        busca(tamanos, "vkGetAccelerationStructureBuildSizesKHR");
        busca(crear, "vkCreateAccelerationStructureKHR");
        busca(donde, "vkGetAccelerationStructureDeviceAddressKHR");
        prepara_programas();
    }

    Trozo reserva(VkDeviceSize bytes, bool de_la_cpu = false) const {
        Trozo t{.bytes = bytes};
        VkBufferCreateInfo bi{.sType = VK_STRUCTURE_TYPE_BUFFER_CREATE_INFO};
        bi.size = bytes;
        bi.usage = VK_BUFFER_USAGE_TRANSFER_SRC_BIT | VK_BUFFER_USAGE_TRANSFER_DST_BIT | VK_BUFFER_USAGE_STORAGE_BUFFER_BIT | VK_BUFFER_USAGE_SHADER_DEVICE_ADDRESS_BIT |
                   VK_BUFFER_USAGE_ACCELERATION_STRUCTURE_BUILD_INPUT_READ_ONLY_BIT_KHR | VK_BUFFER_USAGE_ACCELERATION_STRUCTURE_STORAGE_BIT_KHR;
        exige(vkCreateBuffer(d, &bi, nullptr, &t.cual), "un trozo");
        VkMemoryRequirements pide{};
        vkGetBufferMemoryRequirements(d, t.cual, &pide);
        const VkMemoryPropertyFlags quiero = de_la_cpu ? VK_MEMORY_PROPERTY_HOST_VISIBLE_BIT | VK_MEMORY_PROPERTY_HOST_COHERENT_BIT : VK_MEMORY_PROPERTY_DEVICE_LOCAL_BIT;
        VkMemoryAllocateFlagsInfo con{.sType = VK_STRUCTURE_TYPE_MEMORY_ALLOCATE_FLAGS_INFO};
        con.flags = VK_MEMORY_ALLOCATE_DEVICE_ADDRESS_BIT;
        VkMemoryAllocateInfo ai{.sType = VK_STRUCTURE_TYPE_MEMORY_ALLOCATE_INFO};
        ai.pNext = &con, ai.allocationSize = pide.size;
        while (!(pide.memoryTypeBits >> ai.memoryTypeIndex & 1) || (memorias.memoryTypes[ai.memoryTypeIndex].propertyFlags & quiero) != quiero) ++ai.memoryTypeIndex;
        exige(vkAllocateMemory(d, &ai, nullptr, &t.memoria), "la memoria");
        exige(vkBindBufferMemory(d, t.cual, t.memoria, 0), "juntarlos");
        VkBufferDeviceAddressInfo si{.sType = VK_STRUCTURE_TYPE_BUFFER_DEVICE_ADDRESS_INFO};
        si.buffer = t.cual;
        t.sitio = vkGetBufferDeviceAddress(d, &si);
        return t;
    }
    void suelta(const Trozo& t) const { vkDestroyBuffer(d, t.cual, nullptr), vkFreeMemory(d, t.memoria, nullptr); }

    template <typename T, std::size_t N>
    Trozo sube(std::span<T, N> v) const {
        const Trozo aqui = reserva(v.size_bytes(), true), alli = reserva(v.size_bytes());
        void* p = nullptr;
        exige(vkMapMemory(d, aqui.memoria, 0, VK_WHOLE_SIZE, 0, &p), "abrir la memoria");
        std::memcpy(p, v.data(), v.size_bytes());
        copia(aqui, alli);
        suelta(aqui);
        return alli;
    }
    template <typename T>
    std::vector<T> baja(const Trozo& t) const {
        const Trozo aqui = reserva(t.bytes, true);
        copia(t, aqui);
        void* p = nullptr;
        exige(vkMapMemory(d, aqui.memoria, 0, VK_WHOLE_SIZE, 0, &p), "abrir la memoria");
        std::vector<T> v(t.bytes / sizeof(T));
        std::memcpy(v.data(), p, v.size() * sizeof(T));
        suelta(aqui);
        return v;
    }

    // Graba unas órdenes, las manda, espera, y dice lo que han tardado.
    double tarda(const std::function<void(VkCommandBuffer)>& graba) const {
        VkCommandBufferAllocateInfo ai{.sType = VK_STRUCTURE_TYPE_COMMAND_BUFFER_ALLOCATE_INFO};
        ai.commandPool = reserva_de_ordenes, ai.commandBufferCount = 1;
        VkCommandBuffer o{};
        exige(vkAllocateCommandBuffers(d, &ai, &o), "una lista de órdenes");
        VkCommandBufferBeginInfo bi{.sType = VK_STRUCTURE_TYPE_COMMAND_BUFFER_BEGIN_INFO};
        exige(vkBeginCommandBuffer(o, &bi), "empezar");
        vkCmdResetQueryPool(o, relojes, 0, 2);
        vkCmdWriteTimestamp(o, VK_PIPELINE_STAGE_ALL_COMMANDS_BIT, relojes, 0);
        graba(o);
        vkCmdWriteTimestamp(o, VK_PIPELINE_STAGE_ALL_COMMANDS_BIT, relojes, 1);
        exige(vkEndCommandBuffer(o), "acabar");
        VkSubmitInfo si{.sType = VK_STRUCTURE_TYPE_SUBMIT_INFO};
        si.commandBufferCount = 1, si.pCommandBuffers = &o;
        exige(vkQueueSubmit(cola, 1, &si, nullptr), "mandar");
        exige(vkQueueWaitIdle(cola), "esperar");
        std::array<std::uint64_t, 2> t{};
        exige(vkGetQueryPoolResults(d, relojes, 0, 2, sizeof t, t.data(), 8, VK_QUERY_RESULT_64_BIT | VK_QUERY_RESULT_WAIT_BIT), "leer la hora");
        vkFreeCommandBuffers(d, reserva_de_ordenes, 1, &o);
        return static_cast<double>(t[1] - t[0]) * periodo / 1e6;
    }

    // Un árbol de lo que diga `g`, triángulos o ejemplares de otros árboles. Lo
    // hace una y otra vez durante dos segundos y apunta la más rápida.
    Arbolito arbol(const VkAccelerationStructureGeometryKHR& g, std::uint32_t n,
                   VkAccelerationStructureTypeKHR tipo,
                   VkBuildAccelerationStructureFlagsKHR como) const {
        VkAccelerationStructureBuildGeometryInfoKHR pide{
            .sType = VK_STRUCTURE_TYPE_ACCELERATION_STRUCTURE_BUILD_GEOMETRY_INFO_KHR};
        pide.type = tipo;
        pide.flags = como;  // que se haga pronto, o que luego se recorra pronto
        pide.geometryCount = 1;
        pide.pGeometries = &g;
        VkAccelerationStructureBuildSizesInfoKHR bytes{
            .sType = VK_STRUCTURE_TYPE_ACCELERATION_STRUCTURE_BUILD_SIZES_INFO_KHR};
        tamanos(d, VK_ACCELERATION_STRUCTURE_BUILD_TYPE_DEVICE_KHR, &pide, &n,
                &bytes);
        Arbolito a{.trozo = reserva(bytes.accelerationStructureSize)};
        VkAccelerationStructureCreateInfoKHR ci{.sType = VK_STRUCTURE_TYPE_ACCELERATION_STRUCTURE_CREATE_INFO_KHR};
        ci.buffer = a.trozo.cual, ci.size = a.trozo.bytes, ci.type = tipo;
        exige(crear(d, &ci, nullptr, &a.cual), "el árbol");
        const Trozo borrador = reserva(bytes.buildScratchSize + 256);
        pide.dstAccelerationStructure = a.cual;
        pide.scratchData.deviceAddress = (borrador.sitio + 255) / 256 * 256;
        const VkAccelerationStructureBuildRangeInfoKHR cuantos{.primitiveCount = n};
        const VkAccelerationStructureBuildRangeInfoKHR* lista = &cuantos;
        a.ms = 1e30;
        const auto acaba = std::chrono::steady_clock::now() + std::chrono::seconds{2};
        while (std::chrono::steady_clock::now() < acaba) a.ms = std::min(a.ms, tarda([&](VkCommandBuffer o) { hacer(o, 1, &pide, &lista); }));
        suelta(borrador);
        VkAccelerationStructureDeviceAddressInfoKHR si{.sType = VK_STRUCTURE_TYPE_ACCELERATION_STRUCTURE_DEVICE_ADDRESS_INFO_KHR};
        si.accelerationStructure = a.cual;
        a.sitio = donde(d, &si);
        return a;
    }

    Arbolito de_triangulos(const Trozo& puntos, std::uint32_t n, VkBuildAccelerationStructureFlagsKHR como) const {
        VkAccelerationStructureGeometryKHR g{.sType = VK_STRUCTURE_TYPE_ACCELERATION_STRUCTURE_GEOMETRY_KHR};
        g.geometryType = VK_GEOMETRY_TYPE_TRIANGLES_KHR, g.flags = VK_GEOMETRY_OPAQUE_BIT_KHR;
        g.geometry.triangles = {.sType = VK_STRUCTURE_TYPE_ACCELERATION_STRUCTURE_GEOMETRY_TRIANGLES_DATA_KHR};
        g.geometry.triangles.vertexFormat = VK_FORMAT_R32G32B32_SFLOAT;
        g.geometry.triangles.vertexData.deviceAddress = puntos.sitio;
        g.geometry.triangles.vertexStride = 12, g.geometry.triangles.maxVertex = 3 * n - 1;
        g.geometry.triangles.indexType = VK_INDEX_TYPE_NONE_KHR;
        return arbol(g, n, VK_ACCELERATION_STRUCTURE_TYPE_BOTTOM_LEVEL_KHR, como);
    }
    Arbolito de_ejemplares(const Trozo& ejemplares, std::uint32_t n, VkBuildAccelerationStructureFlagsKHR como) const {
        VkAccelerationStructureGeometryKHR g{.sType = VK_STRUCTURE_TYPE_ACCELERATION_STRUCTURE_GEOMETRY_KHR};
        g.geometryType = VK_GEOMETRY_TYPE_INSTANCES_KHR, g.flags = VK_GEOMETRY_OPAQUE_BIT_KHR;
        g.geometry.instances = {.sType = VK_STRUCTURE_TYPE_ACCELERATION_STRUCTURE_GEOMETRY_INSTANCES_DATA_KHR};
        g.geometry.instances.data.deviceAddress = ejemplares.sitio;
        return arbol(g, n, VK_ACCELERATION_STRUCTURE_TYPE_TOP_LEVEL_KHR, como);
    }

    // Los lanza en tandas de 64 veces durante tres segundos, porque la tarjeta
    // tarda en subir de velocidad. Devuelve los ms de una vez en la mejor.
    double lanza(const Arbolito& a, const Trozo& rayos, const Trozo& salida, std::uint32_t n, Modo modo = Modo::SIN_PREGUNTAR) const {
        VkWriteDescriptorSetAccelerationStructureKHR cual{.sType = VK_STRUCTURE_TYPE_WRITE_DESCRIPTOR_SET_ACCELERATION_STRUCTURE_KHR};
        cual.accelerationStructureCount = 1, cual.pAccelerationStructures = &a.cual;
        const std::array<VkDescriptorBufferInfo, 2> trozos{{{rayos.cual, 0, VK_WHOLE_SIZE}, {salida.cual, 0, VK_WHOLE_SIZE}}};
        std::array<VkWriteDescriptorSet, 3> w{};
        for (std::uint32_t i = 0; i < 3; ++i) {
            w[i].sType = VK_STRUCTURE_TYPE_WRITE_DESCRIPTOR_SET;
            w[i].dstSet = conjunto, w[i].dstBinding = i, w[i].descriptorCount = 1;
            w[i].descriptorType = i == 0 ? VK_DESCRIPTOR_TYPE_ACCELERATION_STRUCTURE_KHR : VK_DESCRIPTOR_TYPE_STORAGE_BUFFER;
            if (i == 0) w[i].pNext = &cual;
            else w[i].pBufferInfo = &trozos[i - 1];
        }
        vkUpdateDescriptorSets(d, 3, w.data(), 0, nullptr);
        const VkMemoryBarrier espera{.sType = VK_STRUCTURE_TYPE_MEMORY_BARRIER, .srcAccessMask = VK_ACCESS_SHADER_WRITE_BIT, .dstAccessMask = VK_ACCESS_SHADER_WRITE_BIT};
        const auto tanda = [&](VkCommandBuffer o) {
            vkCmdBindPipeline(o, VK_PIPELINE_BIND_POINT_COMPUTE, programas[static_cast<std::size_t>(modo)]);
            vkCmdBindDescriptorSets(o, VK_PIPELINE_BIND_POINT_COMPUTE, reparto, 0, 1, &conjunto, 0, nullptr);
            for (int i = 0; i < VECES; ++i) {
                vkCmdDispatch(o, (n + 63) / 64, 1, 1);
                vkCmdPipelineBarrier(o, VK_PIPELINE_STAGE_COMPUTE_SHADER_BIT, VK_PIPELINE_STAGE_COMPUTE_SHADER_BIT, 0, 1, &espera, 0, nullptr, 0, nullptr);
            }
        };
        double mejor = 1e30;
        const auto acaba = std::chrono::steady_clock::now() + std::chrono::seconds{3};
        while (std::chrono::steady_clock::now() < acaba) mejor = std::min(mejor, tarda(tanda) / VECES);
        return mejor;
    }

private:
    static constexpr int VECES = 64;
    VkInstance instancia{};
    VkQueue cola{};
    VkCommandPool reserva_de_ordenes{};
    VkQueryPool relojes{};
    VkPhysicalDeviceMemoryProperties memorias{};
    VkPipelineLayout reparto{};
    std::array<VkPipeline, 3> programas{};
    VkDescriptorSet conjunto{};
    PFN_vkCmdBuildAccelerationStructuresKHR hacer{};
    PFN_vkGetAccelerationStructureBuildSizesKHR tamanos{};
    PFN_vkCreateAccelerationStructureKHR crear{};
    PFN_vkGetAccelerationStructureDeviceAddressKHR donde{};

    template <typename F>
    void busca(F& f, const char* nombre) const {
        f = reinterpret_cast<F>(vkGetDeviceProcAddr(d, nombre));
        if (f == nullptr) exige(VK_ERROR_EXTENSION_NOT_PRESENT, nombre);
    }
    void copia(const Trozo& de, const Trozo& a) const {
        tarda([&](VkCommandBuffer o) {
            const VkBufferCopy c{0, 0, de.bytes};
            vkCmdCopyBuffer(o, de.cual, a.cual, 1, &c);
        });
    }
    void prepara_programas() {
        std::array<VkDescriptorSetLayoutBinding, 3> b{};
        for (std::uint32_t i = 0; i < 3; ++i) {
            b[i].binding = i, b[i].descriptorCount = 1, b[i].stageFlags = VK_SHADER_STAGE_COMPUTE_BIT;
            b[i].descriptorType = i == 0 ? VK_DESCRIPTOR_TYPE_ACCELERATION_STRUCTURE_KHR : VK_DESCRIPTOR_TYPE_STORAGE_BUFFER;
        }
        VkDescriptorSetLayoutCreateInfo li{.sType = VK_STRUCTURE_TYPE_DESCRIPTOR_SET_LAYOUT_CREATE_INFO};
        li.bindingCount = 3, li.pBindings = b.data();
        VkDescriptorSetLayout l{};
        exige(vkCreateDescriptorSetLayout(d, &li, nullptr, &l), "los huecos");
        VkPipelineLayoutCreateInfo pi{.sType = VK_STRUCTURE_TYPE_PIPELINE_LAYOUT_CREATE_INFO};
        pi.setLayoutCount = 1, pi.pSetLayouts = &l;
        exige(vkCreatePipelineLayout(d, &pi, nullptr, &reparto), "el reparto");
        VkShaderModuleCreateInfo mi{.sType = VK_STRUCTURE_TYPE_SHADER_MODULE_CREATE_INFO};
        mi.codeSize = sizeof RAYOS, mi.pCode = RAYOS;
        VkShaderModule m{};
        exige(vkCreateShaderModule(d, &mi, nullptr, &m), "el sombreador");
        VkComputePipelineCreateInfo ci{.sType = VK_STRUCTURE_TYPE_COMPUTE_PIPELINE_CREATE_INFO};
        ci.stage = {.sType = VK_STRUCTURE_TYPE_PIPELINE_SHADER_STAGE_CREATE_INFO};
        ci.stage.stage = VK_SHADER_STAGE_COMPUTE_BIT, ci.stage.module = m, ci.stage.pName = "main";
        ci.layout = reparto;
        const VkSpecializationMapEntry donde_va{0, 0, 4};
        for (std::size_t i = 0; i < MODOS.size(); ++i) {
            const VkSpecializationInfo si{1, &donde_va, 4, &MODOS[i]};
            ci.stage.pSpecializationInfo = &si;
            exige(vkCreateComputePipelines(d, nullptr, 1, &ci, nullptr, &programas[i]), "el programa");
        }
        const std::array<VkDescriptorPoolSize, 2> t{{{VK_DESCRIPTOR_TYPE_ACCELERATION_STRUCTURE_KHR, 1}, {VK_DESCRIPTOR_TYPE_STORAGE_BUFFER, 2}}};
        VkDescriptorPoolCreateInfo di{.sType = VK_STRUCTURE_TYPE_DESCRIPTOR_POOL_CREATE_INFO};
        di.maxSets = 1, di.poolSizeCount = 2, di.pPoolSizes = t.data();
        VkDescriptorPool r{};
        exige(vkCreateDescriptorPool(d, &di, nullptr, &r), "los conjuntos");
        VkDescriptorSetAllocateInfo ai{.sType = VK_STRUCTURE_TYPE_DESCRIPTOR_SET_ALLOCATE_INFO};
        ai.descriptorPool = r, ai.descriptorSetCount = 1, ai.pSetLayouts = &l;
        exige(vkAllocateDescriptorSets(d, &ai, &conjunto), "un conjunto");
    }
};
