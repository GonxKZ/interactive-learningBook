// Graba en Vulkan los fotogramas que compila el motor y le pregunta al validador de Khronos si dos pases
// pueden estropearse algo el uno al otro. No se ejecuta nada: el validador lo mira al grabar las órdenes.
//
// Un fotograma empieza con «recursos pases barreras». Sigue una línea por recurso, con su primera página y
// cuántas ocupa; una por pase, con cuántos lee y cuáles, y cuántos escribe y cuáles; y una por barrera, con el
// pase que acaba y el que espera. De cada uno se escriben dos cosas:
//
// - las parejas de pases que, grabadas solas y sin ninguna barrera, dan un aviso;
// - cuántos avisos da el fotograma entero con sus barreras.
//
// Lo segundo solo no basta. En Vulkan, esperar a un evento es esperar a todo lo que se grabó antes, y así una
// barrera puede tapar la falta de otra. Las parejas, que se graban solas, no lo dejan pasar.
#include <array>
#include <cstdint>
#include <cstdlib>
#include <iostream>
#include <print>
#include <string>
#include <string_view>
#include <vector>
#include <vulkan/vulkan.h>

namespace {

constexpr VkDeviceSize PAGINA = 65'536;
// Sitio de sobra para el fotograma, y para que cada lectura se copie donde no se copia ninguna otra.
constexpr VkDeviceSize PAGINAS = 4096;
constexpr VkDeviceSize PAGINAS_DE_COPIAS = 16'384;
constexpr const char* VALIDADOR = "VK_LAYER_KHRONOS_validation";

void exigir(VkResult resultado, std::string_view que) {
    if (resultado == VK_SUCCESS) return;
    std::println(stderr, "{}: error {}", que, static_cast<int>(resultado));
    std::exit(1);
}

int avisos = 0;

// Los avisos de sincronización se cuentan. Cualquier otro es que este programa usa mal Vulkan.
VKAPI_ATTR VkBool32 VKAPI_CALL oir(VkDebugUtilsMessageSeverityFlagBitsEXT, VkDebugUtilsMessageTypeFlagsEXT,
                                   const VkDebugUtilsMessengerCallbackDataEXT* datos, void*) {
    const std::string_view nombre = datos->pMessageIdName == nullptr ? "" : datos->pMessageIdName;
    if (!nombre.starts_with("SYNC-HAZARD-")) {
        std::println(stderr, "{}", datos->pMessage);
        std::exit(1);
    }
    avisos += 1;
    return VK_FALSE;
}

struct Pase {
    std::vector<std::size_t> lee;
    std::vector<std::size_t> escribe;
};

struct Barrera {
    std::size_t acaba;
    std::size_t espera;
};

std::vector<std::size_t> leerLista() {
    std::size_t cuantos = 0;
    std::cin >> cuantos;
    std::vector<std::size_t> lista(cuantos);
    for (auto& uno : lista) std::cin >> uno;
    return lista;
}

class Maquina {
public:
    Maquina() {
        crearInstancia();
        crearDispositivo();
        memoria_ = reservar(PAGINAS);
        aparte_ = reservar(PAGINAS_DE_COPIAS);
        copias_ = crearBufer(aparte_, 0, PAGINAS_DE_COPIAS);
        const VkCommandPoolCreateInfo delFondo{
            .sType = VK_STRUCTURE_TYPE_COMMAND_POOL_CREATE_INFO,
            .pNext = nullptr,
            .flags = VK_COMMAND_POOL_CREATE_RESET_COMMAND_BUFFER_BIT,
            .queueFamilyIndex = 0,
        };
        exigir(vkCreateCommandPool(dispositivo_, &delFondo, nullptr, &fondo_), "vkCreateCommandPool");
        const VkCommandBufferAllocateInfo deLasOrdenes{
            .sType = VK_STRUCTURE_TYPE_COMMAND_BUFFER_ALLOCATE_INFO,
            .pNext = nullptr,
            .commandPool = fondo_,
            .level = VK_COMMAND_BUFFER_LEVEL_PRIMARY,
            .commandBufferCount = 1,
        };
        exigir(vkAllocateCommandBuffers(dispositivo_, &deLasOrdenes, &ordenes_), "vkAllocateCommandBuffers");
    }

    void atender(std::size_t cuantosRecursos, std::size_t cuantosPases, std::size_t cuantasBarreras) {
        recursos_.clear();
        for (std::size_t uno = 0; uno < cuantosRecursos; ++uno) {
            VkDeviceSize pagina = 0;
            VkDeviceSize paginas = 0;
            std::cin >> pagina >> paginas;
            recursos_.push_back({crearBufer(memoria_, pagina, paginas), paginas * PAGINA});
        }
        std::vector<Pase> pases;
        for (std::size_t uno = 0; uno < cuantosPases; ++uno) {
            auto lee = leerLista();
            auto escribe = leerLista();
            pases.push_back({std::move(lee), std::move(escribe)});
        }
        std::vector<Barrera> barreras(cuantasBarreras);
        for (auto& [acaba, espera] : barreras) std::cin >> acaba >> espera;

        std::string parejas;
        for (std::size_t antes = 0; antes < pases.size(); ++antes) {
            for (std::size_t despues = antes + 1; despues < pases.size(); ++despues) {
                empezar();
                grabar(pases[antes]);
                if (avisos != 0) {
                    std::println(stderr, "un pase choca consigo mismo");
                    std::exit(1);
                }
                grabar(pases[despues]);
                acabar();
                if (avisos == 0) continue;
                if (!parejas.empty()) parejas += ' ';
                parejas += static_cast<char>('a' + antes);
                parejas += static_cast<char>('a' + despues);
            }
        }
        std::println("{}", parejas);
        std::println("{}", entero(pases, barreras));
        for (const auto& [bufer, _] : recursos_) vkDestroyBuffer(dispositivo_, bufer, nullptr);
    }

private:
    struct Recurso {
        VkBuffer bufer;
        VkDeviceSize bytes;
    };

    void crearInstancia() {
        const VkBool32 si = VK_TRUE;
        const VkBool32 no = VK_FALSE;
        const auto ajuste = [](const char* nombre, const VkBool32* valor) {
            return VkLayerSettingEXT{VALIDADOR, nombre, VK_LAYER_SETTING_TYPE_BOOL32_EXT, 1, valor};
        };
        const std::array ajustes{
            ajuste("validate_core", &si),
            ajuste("validate_sync", &si),
            ajuste("enable_message_limit", &no),
        };
        const VkLayerSettingsCreateInfoEXT deLosAjustes{
            .sType = VK_STRUCTURE_TYPE_LAYER_SETTINGS_CREATE_INFO_EXT,
            .pNext = nullptr,
            .settingCount = static_cast<std::uint32_t>(ajustes.size()),
            .pSettings = ajustes.data(),
        };
        const VkApplicationInfo programa{
            .sType = VK_STRUCTURE_TYPE_APPLICATION_INFO,
            .pNext = nullptr,
            .pApplicationName = nullptr,
            .applicationVersion = 0,
            .pEngineName = nullptr,
            .engineVersion = 0,
            .apiVersion = VK_API_VERSION_1_3,
        };
        const std::array extensiones{VK_EXT_DEBUG_UTILS_EXTENSION_NAME, VK_EXT_LAYER_SETTINGS_EXTENSION_NAME};
        const VkInstanceCreateInfo deLaInstancia{
            .sType = VK_STRUCTURE_TYPE_INSTANCE_CREATE_INFO,
            .pNext = &deLosAjustes,
            .flags = 0,
            .pApplicationInfo = &programa,
            .enabledLayerCount = 1,
            .ppEnabledLayerNames = &VALIDADOR,
            .enabledExtensionCount = static_cast<std::uint32_t>(extensiones.size()),
            .ppEnabledExtensionNames = extensiones.data(),
        };
        exigir(vkCreateInstance(&deLaInstancia, nullptr, &instancia_), "vkCreateInstance");
        const VkDebugUtilsMessengerCreateInfoEXT delOido{
            .sType = VK_STRUCTURE_TYPE_DEBUG_UTILS_MESSENGER_CREATE_INFO_EXT,
            .pNext = nullptr,
            .flags = 0,
            .messageSeverity =
                VK_DEBUG_UTILS_MESSAGE_SEVERITY_ERROR_BIT_EXT | VK_DEBUG_UTILS_MESSAGE_SEVERITY_WARNING_BIT_EXT,
            .messageType = VK_DEBUG_UTILS_MESSAGE_TYPE_VALIDATION_BIT_EXT,
            .pfnUserCallback = oir,
            .pUserData = nullptr,
        };
        const auto crear = reinterpret_cast<PFN_vkCreateDebugUtilsMessengerEXT>(
            vkGetInstanceProcAddr(instancia_, "vkCreateDebugUtilsMessengerEXT"));
        exigir(crear(instancia_, &delOido, nullptr, &oido_), "vkCreateDebugUtilsMessengerEXT");
    }

    void crearDispositivo() {
        std::uint32_t una = 1;
        const VkResult hay = vkEnumeratePhysicalDevices(instancia_, &una, &fisico_);
        if (hay != VK_INCOMPLETE) exigir(hay, "vkEnumeratePhysicalDevices");
        const float prioridad = 1;
        const VkDeviceQueueCreateInfo deLaCola{
            .sType = VK_STRUCTURE_TYPE_DEVICE_QUEUE_CREATE_INFO,
            .pNext = nullptr,
            .flags = 0,
            .queueFamilyIndex = 0,
            .queueCount = 1,
            .pQueuePriorities = &prioridad,
        };
        VkPhysicalDeviceVulkan13Features de13{};
        de13.sType = VK_STRUCTURE_TYPE_PHYSICAL_DEVICE_VULKAN_1_3_FEATURES;
        de13.synchronization2 = VK_TRUE;
        const VkDeviceCreateInfo delDispositivo{
            .sType = VK_STRUCTURE_TYPE_DEVICE_CREATE_INFO,
            .pNext = &de13,
            .flags = 0,
            .queueCreateInfoCount = 1,
            .pQueueCreateInfos = &deLaCola,
            .enabledLayerCount = 0,
            .ppEnabledLayerNames = nullptr,
            .enabledExtensionCount = 0,
            .ppEnabledExtensionNames = nullptr,
            .pEnabledFeatures = nullptr,
        };
        exigir(vkCreateDevice(fisico_, &delDispositivo, nullptr, &dispositivo_), "vkCreateDevice");
    }

    VkBuffer crearBufer(VkDeviceMemory memoria, VkDeviceSize pagina, VkDeviceSize paginas) {
        const VkBufferCreateInfo delBufer{
            .sType = VK_STRUCTURE_TYPE_BUFFER_CREATE_INFO,
            .pNext = nullptr,
            .flags = 0,
            .size = paginas * PAGINA,
            .usage = VK_BUFFER_USAGE_TRANSFER_SRC_BIT | VK_BUFFER_USAGE_TRANSFER_DST_BIT,
            .sharingMode = VK_SHARING_MODE_EXCLUSIVE,
            .queueFamilyIndexCount = 0,
            .pQueueFamilyIndices = nullptr,
        };
        VkBuffer bufer = VK_NULL_HANDLE;
        exigir(vkCreateBuffer(dispositivo_, &delBufer, nullptr, &bufer), "vkCreateBuffer");
        VkMemoryRequirements pide{};
        vkGetBufferMemoryRequirements(dispositivo_, bufer, &pide);
        exigir(vkBindBufferMemory(dispositivo_, bufer, memoria, pagina * PAGINA), "vkBindBufferMemory");
        return bufer;
    }

    VkDeviceMemory reservar(VkDeviceSize paginas) {
        const VkMemoryAllocateInfo deLaMemoria{
            .sType = VK_STRUCTURE_TYPE_MEMORY_ALLOCATE_INFO,
            .pNext = nullptr,
            .allocationSize = paginas * PAGINA,
            .memoryTypeIndex = 0,
        };
        VkDeviceMemory memoria = VK_NULL_HANDLE;
        exigir(vkAllocateMemory(dispositivo_, &deLaMemoria, nullptr, &memoria), "vkAllocateMemory");
        return memoria;
    }

    void empezar() {
        avisos = 0;
        copiado_ = 0;
        const VkCommandBufferBeginInfo deLaGrabacion{
            .sType = VK_STRUCTURE_TYPE_COMMAND_BUFFER_BEGIN_INFO,
            .pNext = nullptr,
            .flags = VK_COMMAND_BUFFER_USAGE_ONE_TIME_SUBMIT_BIT,
            .pInheritanceInfo = nullptr,
        };
        exigir(vkBeginCommandBuffer(ordenes_, &deLaGrabacion), "vkBeginCommandBuffer");
    }

    void acabar() { exigir(vkEndCommandBuffer(ordenes_), "vkEndCommandBuffer"); }

    // Leer es copiar el recurso entero a un sitio que no usa nadie más, y escribir, rellenarlo entero.
    void grabar(const Pase& pase) {
        for (const auto cual : pase.lee) {
            const auto& [bufer, bytes] = recursos_.at(cual);
            const VkBufferCopy trozo{.srcOffset = 0, .dstOffset = copiado_, .size = bytes};
            vkCmdCopyBuffer(ordenes_, bufer, copias_, 1, &trozo);
            copiado_ += bytes;
        }
        for (const auto cual : pase.escribe) {
            const auto& [bufer, bytes] = recursos_.at(cual);
            vkCmdFillBuffer(ordenes_, bufer, 0, bytes, 0);
        }
    }

    // Cada barrera es un evento: el pase que acaba lo señala, y el que espera, lo espera.
    int entero(const std::vector<Pase>& pases, const std::vector<Barrera>& barreras) {
        while (eventos_.size() < barreras.size()) {
            const VkEventCreateInfo delEvento{
                .sType = VK_STRUCTURE_TYPE_EVENT_CREATE_INFO,
                .pNext = nullptr,
                .flags = VK_EVENT_CREATE_DEVICE_ONLY_BIT,
            };
            exigir(vkCreateEvent(dispositivo_, &delEvento, nullptr, &eventos_.emplace_back()), "vkCreateEvent");
        }
        const VkMemoryBarrier2 deTodo{
            .sType = VK_STRUCTURE_TYPE_MEMORY_BARRIER_2,
            .pNext = nullptr,
            .srcStageMask = VK_PIPELINE_STAGE_2_ALL_TRANSFER_BIT,
            .srcAccessMask = VK_ACCESS_2_TRANSFER_READ_BIT | VK_ACCESS_2_TRANSFER_WRITE_BIT,
            .dstStageMask = VK_PIPELINE_STAGE_2_ALL_TRANSFER_BIT,
            .dstAccessMask = VK_ACCESS_2_TRANSFER_READ_BIT | VK_ACCESS_2_TRANSFER_WRITE_BIT,
        };
        VkDependencyInfo dependencia{};
        dependencia.sType = VK_STRUCTURE_TYPE_DEPENDENCY_INFO;
        dependencia.memoryBarrierCount = 1;
        dependencia.pMemoryBarriers = &deTodo;
        empezar();
        for (std::size_t turno = 0; turno < pases.size(); ++turno) {
            for (std::size_t cual = 0; cual < barreras.size(); ++cual) {
                if (barreras[cual].espera == turno) vkCmdWaitEvents2(ordenes_, 1, &eventos_[cual], &dependencia);
            }
            grabar(pases[turno]);
            for (std::size_t cual = 0; cual < barreras.size(); ++cual) {
                if (barreras[cual].acaba == turno) vkCmdSetEvent2(ordenes_, eventos_[cual], &dependencia);
            }
        }
        acabar();
        return avisos;
    }

    VkInstance instancia_ = VK_NULL_HANDLE;
    VkDebugUtilsMessengerEXT oido_ = VK_NULL_HANDLE;
    VkPhysicalDevice fisico_ = VK_NULL_HANDLE;
    VkDevice dispositivo_ = VK_NULL_HANDLE;
    VkDeviceMemory memoria_ = VK_NULL_HANDLE;
    VkDeviceMemory aparte_ = VK_NULL_HANDLE;
    VkBuffer copias_ = VK_NULL_HANDLE;
    VkCommandPool fondo_ = VK_NULL_HANDLE;
    VkCommandBuffer ordenes_ = VK_NULL_HANDLE;
    std::vector<VkEvent> eventos_;
    std::vector<Recurso> recursos_;
    VkDeviceSize copiado_ = 0;
};

}  // namespace

int main() {
    std::ios::sync_with_stdio(false);
    Maquina maquina;
    std::size_t recursos = 0;
    std::size_t pases = 0;
    std::size_t barreras = 0;
    while (std::cin >> recursos >> pases >> barreras) maquina.atender(recursos, pases, barreras);
}
