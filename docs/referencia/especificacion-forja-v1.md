# Forja — Especificación de Requerimientos y Stack Tecnológico (v1)

Documento base de requerimientos funcionales, no funcionales y definiciones tecnológicas para **Forja**, una aplicación móvil de seguimiento diario de actividad física, cardio y entrenamiento de musculación.

---

## 1. Requerimientos Funcionales (Alcance v1: Entrenamiento)

> **Nota de alcance:** Módulos de nutrición (macros/comidas) y seguimiento de sueño quedan reservados para fases posteriores.

### 1.1. Autenticación y Perfil Biométrico
* **Gestión de cuenta:** Registro, inicio de sesión, cierre de sesión y recuperación de contraseña (implementación propia, sin dependencia de terceros).
* **Onboarding inicial:** Captura de datos obligatorios para cálculos metabólicos precisos:
  * Fecha de nacimiento (para mantener la edad actualizada automáticamente).
  * Sexo biológico (requerido para fórmulas de gasto calórico basal y activo).
  * Altura y peso actual.
  * Nivel de actividad diaria base (sedentario, moderado, activo).
* **Historial de peso corporal:** Actualización periódica del peso manteniendo registro histórico, permitiendo recalcular gastos calóricos futuros sin alterar métricas de sesiones pasadas.
* **Preferencias de usuario:** Selección de unidades de medida (`kg`/`lb` para musculación, `km`/`mi` para cardio) y objetivos básicos (meta diaria de pasos, días objetivo de entrenamiento semanal).

### 1.2. Actividad Diaria y Módulo de Cardio
* **Contador de pasos diario:**
  * Lectura automática de pasos a lo largo del día.
  * Barra de progreso contra la meta diaria y registro histórico (día/semana/mes).
  * Estimación de distancia recorrida y gasto calórico por pasos.
* **Disciplinas soportadas:** Caminata, Trote (*running*), Sprint, Ciclismo y Natación.
* **Modos de registro:**
  * **En vivo:** Iniciar, pausar, reanudar y finalizar sesión con cronómetro en tiempo real y registro de distancia/ritmo.
  * **Carga manual:** Esencial para natación (sin dispositivo encima) o entrenamientos en cinta/bicicleta fija.
* **Métricas por sesión:** Duración total, distancia, ritmo promedio (*pace*) o velocidad y gasto calórico estimado (cruzando disciplina + duración/intensidad + perfil biométrico).
* **Soporte para Sprints / Intervalos:** Registro de series de alta intensidad con tiempos o distancias de esfuerzo y pausa (ej. 8 sprints de 100m con 1 min de descanso).
* **Resumen post-sesión:** Pantalla de cierre con métricas finales, notas libres y percepción de esfuerzo (RPE).

### 1.3. Biblioteca de Ejercicios (Musculación)
* **Catálogo precargado:** Base inicial completa de ejercicios de gimnasio.
* **Clasificación y filtros:**
  * Grupo muscular principal y secundarios.
  * Tipo de ejercicio (**compuesto** vs. **específico/aislamiento**).
  * Equipamiento requerido (barra, mancuernas, máquina, polea, peso corporal).
* **Ficha técnica:** Nombre, músculos involucrados y breve descripción de ejecución.
* **Buscador rápido:** Búsqueda por nombre y filtros combinados.
* **Ejercicios personalizados:** Creación de ejercicios propios por parte del usuario para cubrir equipamiento específico de su gimnasio.

### 1.4. Gestión de Rutinas de Musculación
* **Rutinas prearmadas (Plantillas):** Divisiones clásicas listas para usar (ej. *Push / Pull / Legs*, *Torso / Pierna*, *Full Body*) combinando ejercicios compuestos y específicos.
* **Personalización de plantillas:** Capacidad de clonar una plantilla y adaptarla (reemplazar ejercicios, modificar series o repeticiones).
* **Creador de rutinas propias:**
  * Nombre de rutina y organización por días (ej. Día 1: Empuje, Día 2: Tirón).
  * Agregar, reordenar y eliminar ejercicios desde la biblioteca.
  * Definir objetivos por ejercicio: cantidad de series, rango de repeticiones objetivo y tiempo de descanso sugerido.
* **Rutina activa:** Marcado de la rutina actual para acceso directo desde la pantalla principal.

### 1.5. Ejecución de Entrenamiento en Vivo (Modo Gym)
* **Inicio de sesión:** Desde el día correspondiente de la rutina activa o como entrenamiento libre.
* **Registro serie por serie:** Carga rápida de peso levantado, repeticiones realizadas y marcado de serie completada.
* **Tipos de serie:** Diferenciación entre series de calentamiento y series efectivas (para mantener limpias las estadísticas).
* **Referencia histórica en pantalla:** Visualización del peso y repeticiones de la última sesión en ese mismo ejercicio para facilitar la sobrecarga progresiva.
* **Temporizador de descanso integrado:** Cuenta regresiva automática al completar una serie, con alerta/vibración local al finalizar.
* **Flexibilidad en vivo:** Agregar series extra, saltear o reemplazar un ejercicio sobre la marcha sin modificar la plantilla original.
* **Cierre de sesión:** Resumen con duración total, volumen levantado (kg totales), calorías estimadas y detección de nuevos récords personales (PRs).

### 1.6. Dashboard, Historial y Progreso
* **Pantalla de inicio (Hoy):** Pasos del día, acceso directo al próximo entrenamiento, racha de días activos y resumen semanal.
* **Calendario e historial:** Vista mensual/semanal con todos los entrenamientos (cardio y musculación) y acceso al detalle de cada sesión.
* **Récords personales (PRs) y evolución:** Seguimiento por ejercicio (peso máximo/1RM estimado), volumen total semanal y distancia/tiempo acumulado por disciplina de cardio.

---

## 2. Requerimientos No Funcionales

* **Funcionamiento Offline-First:** La app debe permitir consultar rutinas, usar el cronómetro y registrar series completas sin conexión a internet (común en gimnasios), sincronizando automáticamente al recuperar señal.
* **Usabilidad en movimiento:** Interfaz diseñada para operarse con una sola mano y controles amplios que permitan cargar datos en segundos entre descansos.
* **Eficiencia energética:** Lectura de pasos y rastreo GPS optimizados para no drenar la batería en sesiones prolongadas.
* **Privacidad y seguridad:** Almacenamiento encriptado de credenciales/tokens en el dispositivo y protección de datos biométricos.

---

## 3. Stack Tecnológico y Arquitectura

El proyecto se estructurará como un **Monorepo** siguiendo principios estrictos de **Clean Architecture**, garantizando bajo acoplamiento e independencia de proveedores externos.

| Capa | Tecnología | Rol en la arquitectura |
| :--- | :--- | :--- |
| **Monorepo** | **Turborepo + pnpm** | Gestión de dependencias, caché de builds y compartición de paquetes entre `apps/api`, `apps/mobile` y `packages/*`. |
| **Backend (API)** | **NestJS** (TypeScript) | API REST modular con inyección de dependencias nativa, ideal para separar capas de Dominio, Aplicación e Infraestructura. |
| **Base de Datos** | **PostgreSQL (en Supabase)** | Motor relacional puro conectado únicamente mediante *Connection String* (sin SDK de Supabase para evitar *vendor lock-in*). |
| **ORM (Backend)** | **Prisma** (o **Drizzle ORM**) | Capa de infraestructura para persistencia en PostgreSQL. |
| **Autenticación** | **Auth propio (JWT + Argon2)** | Access Tokens de vida corta, Refresh Tokens con rotación persistidos en DB, hashing con `argon2` y Guards propios en NestJS. |
| **Contratos / Validación** | **Zod** | Esquemas de validación y tipado estático compartidos entre backend y mobile. |
| **App Mobile** | **React Native + Expo** | Cliente nativo con **Expo Router** (navegación) y **NativeWind** (estilos con Tailwind CSS). |
| **Persistencia Local** | **Expo SQLite + Drizzle ORM** | Base de datos embebida en el dispositivo para soportar la estrategia *offline-first*. |
| **Estado y Seguridad** | **Zustand + TanStack Query + Expo Secure Store** | Zustand para estado en vivo (cronómetro/series), TanStack Query para sincronización con la API y Secure Store para tokens JWT. |
| **Sensores Nativos** | **Health Connect, Expo Location, Expo Notifications** | Lectura de pasos de bajo consumo, GPS en segundo plano (`expo-task-manager`) y alertas locales de descanso. |
| **Distribución** | **EAS Build / EAS Update** | Generación de `.apk` para instalación directa en Android (uso personal y amigos) sin pasar por Play Store, más actualizaciones OTA. |

---

## 4. Estrategia de Dominio Compartido (Código Reutilizable)

Uno de los pilares clave de esta arquitectura es centralizar la lógica de negocio pura y los contratos en un paquete interno del monorepo (por ejemplo, `packages/shared` o `packages/domain`) escrito en **TypeScript puro**, sin dependencias de NestJS ni de React Native.

Esto permite que tanto `apps/api` como `apps/mobile` consuman exactamente la misma fuente de verdad, eliminando la duplicación de código y asegurando consistencia total incluso cuando la app opera *offline*.

### ¿Qué vive en el paquete compartido?

1. **Contratos y Validaciones (Zod Schemas):**
   * Definición única de DTOs de entrada/salida (registro, perfil biométrico, creación de rutinas, registro de sesiones de gym y cardio).
   * Los mismos esquemas validan los formularios en **React Native** antes de enviar datos y protegen los endpoints en **NestJS** mediante pipes de validación.
   * Inferencia automática de tipos TypeScript (`z.infer<typeof ...>`) compartida entre ambos proyectos.

2. **Reglas de Negocio y Fórmulas Puras:**
   * **Cálculo de gasto calórico:** Fórmulas metabólicas (ej. TMB, METs por disciplina de cardio, estimación de calorías por pasos y musculación) que funcionan igual en tiempo real en el celular (sin internet) y al consolidar datos en el servidor.
   * **Cálculos de musculación:** Estimación de 1RM (repetición máxima), cálculo de volumen total por serie/ejercicio/sesión y detección de récords personales (PRs).
   * **Conversión de unidades:** Utilidades puras para convertir `kg <-> lb` y `km <-> mi` de forma consistente.

3. **Enums, Constantes y Tipos de Dominio:**
   * Grupos musculares (`PECHO`, `ESPALDA`, `PIERNAS`, etc.).
   * Tipos de ejercicio (`COMPUESTO`, `AISLAMIENTO`).
   * Equipamiento (`BARRA`, `MANCUERNAS`, `MAQUINA`, `POLEA`, `PESO_CORPORAL`).
   * Tipos de serie (`CALENTAMIENTO`, `EFECTIVA`, `DROPSET`, `FALLO`).
   * Disciplinas de cardio (`CAMINATA`, `TROTE`, `SPRINT`, `CICLISMO`, `NATACION`).

### Beneficios en Clean Architecture
* **Consistencia Offline/Online:** El usuario ve exactamente las mismas calorías y métricas en su teléfono sin conexión que las que luego valida y persiste el backend.
* **Cero desfasaje de contratos:** Si cambia un campo en un esquema de Zod, TypeScript avisa inmediatamente en compilación tanto en la API como en la app móvil.
* **Testeo centralizado:** Las fórmulas y reglas críticas del dominio se testean una sola vez de forma unitaria en el paquete compartido.