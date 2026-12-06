/* Datos de los kits (sacados del catálogo técnico del club). Sin precios: la tienda aún no vende. */
const KITS = [
 {
  "id": "arduino",
  "nombre": "Arduino desde cero",
  "nivel": "Iniciación",
  "modelo": "protoboard",
  "intro": "Todo lo necesario para seguir el libro de la web capítulo a capítulo, sin soldar.",
  "specs": [
   [
    "Placa",
    "Arduino Uno compatible (ATmega328P, 16 MHz, 5 V)"
   ],
   [
    "Alimentación",
    "USB 5 V del ordenador"
   ],
   [
    "Montaje",
    "Protoboard, sin soldar"
   ],
   [
    "Edad recomendada",
    "Desde 12 años"
   ],
   [
    "Tiempo",
    "10 sesiones de 1 h (un capítulo por sesión)"
   ],
   [
    "Peso del kit",
    "≈ 300 g en caja"
   ]
  ],
  "aprende": [
   "Estructura de un programa: setup() y loop(), variables y funciones",
   "Entradas digitales (pulsadores) y analógicas (potenciómetro, LDR)",
   "Salidas: LED, PWM, zumbador y servo",
   "Medir distancias con ultrasonidos y tiempos sin bloquear con millis()",
   "Máquinas de estados: la base de cualquier robot de concurso"
  ],
  "energia": "El Uno toma hasta 500 mA del USB. El servo SG90 pide picos de 600–700 mA al arrancar: si la placa se reinicia al moverlo, alimentar el servo desde 4 pilas AA con GND común.",
  "herramientas": "Ninguna: todo va en protoboard.",
  "caja": [
   [
    "Placa compatible Arduino Uno (CH340) + cable USB",
    1
   ],
   [
    "Protoboard de 400 puntos",
    1
   ],
   [
    "40 cables dupont",
    1
   ],
   [
    "LEDs (20) y resistencias (40)",
    1
   ],
   [
    "4 pulsadores, potenciómetro, zumbador y LDR",
    1
   ],
   [
    "Servo SG90",
    1
   ],
   [
    "Sensor de ultrasonidos HC-SR04",
    1
   ],
   [
    "Caja y tarjeta con QR al libro",
    1
   ]
  ],
  "seguridad": "Sin riesgos especiales. No cortocircuitar 5 V con GND; los LEDs siempre con resistencia.",
  "ampliaciones": [
   "Pantalla LCD 16×2 I2C",
   "Módulo Bluetooth HC-05 para manejarlo desde el móvil",
   "Pasar al kit siguelíneas con la misma programación"
  ],
  "tutorial": "Libro «Arduino desde cero», capítulo a capítulo"
 },
 {
  "id": "avionica",
  "nombre": "Aviónica de cohete",
  "nivel": "Intermedio",
  "modelo": "avionica",
  "intro": "Ordenador de vuelo: mide altitud y aceleración, guarda los datos en microSD y dispara el paracaídas con un servo.",
  "specs": [
   [
    "Microcontrolador",
    "ATmega328P (Arduino Nano), 16 MHz"
   ],
   [
    "Sensores",
    "Barómetro BMP280 (±1 m relativo), IMU MPU-6050 (±16 g, ±2000 °/s)"
   ],
   [
    "Registro",
    "microSD FAT32, 50 muestras/s"
   ],
   [
    "Recuperación",
    "Micro servo que libera la cofia en el apogeo"
   ],
   [
    "Alimentación",
    "LiPo 2S 300 mAh → regulador del Nano"
   ],
   [
    "Autonomía",
    "≈ 3 h en espera en la rampa"
   ],
   [
    "Masa",
    "≈ 45 g sin batería, ≈ 65 g con ella"
   ],
   [
    "Diámetro mínimo del cohete",
    "38 mm interior"
   ]
  ],
  "aprende": [
   "Leer sensores I2C y SPI y fusionarlos",
   "Detectar despegue, apogeo y aterrizaje con una máquina de estados",
   "Filtrar la altitud (media móvil y filtro complementario)",
   "Registrar datos a alta frecuencia en microSD",
   "Diseñar un sistema de recuperación fiable"
  ],
  "energia": "Consumo medio ≈ 60 mA (Nano 20 mA, SD 30 mA en escritura, sensores 5 mA). Con 300 mAh hay unas 3 h útiles en la rampa más el vuelo. El servo solo actúa una vez.",
  "herramientas": "Soldador, estaño y pelacables.",
  "caja": [
   [
    "Arduino Nano compatible",
    1
   ],
   [
    "Barómetro BMP280",
    1
   ],
   [
    "Acelerómetro y giroscopio MPU-6050",
    1
   ],
   [
    "Módulo microSD + tarjeta de 8 GB",
    1
   ],
   [
    "Micro servo para el paracaídas",
    1
   ],
   [
    "Zumbador para localizarlo",
    1
   ],
   [
    "Batería LiPo 2S 300 mAh",
    1
   ],
   [
    "Interruptor, conectores y placa perforada",
    1
   ],
   [
    "Caja y guía impresa",
    1
   ]
  ],
  "seguridad": "La batería LiPo se carga con cargador de balance y en bolsa ignífuga. El kit no incluye cargas pirotécnicas: para cohetes con motor, seguir las normas del documento de licencias (motores P1/P2, permiso de AESA y NOTAM).",
  "ampliaciones": [
   "Módulo LoRa Ra-02 para telemetría en directo hacia el kit de estación",
   "GPS para recuperar el cohete",
   "Doble despliegue (deriva + principal) con un segundo servo"
  ],
  "tutorial": "Tutorial del cohete"
 },
 {
  "id": "siguelineas",
  "nombre": "Siguelíneas PID",
  "nivel": "Intermedio",
  "modelo": "velocista",
  "intro": "El robot del tutorial de PID, listo para la pista. Se suelda en una tarde.",
  "specs": [
   [
    "Microcontrolador",
    "ATmega328P (Arduino Nano)"
   ],
   [
    "Sensores",
    "Regleta de 8 IR analógicos (QTR-8A)"
   ],
   [
    "Motores",
    "2 × N20 6 V 600 rpm, reductora metálica"
   ],
   [
    "Driver",
    "TB6612FNG, 1,2 A por canal"
   ],
   [
    "Velocidad",
    "0,8–1,2 m/s con ruedas de 32 mm"
   ],
   [
    "Lazo de control",
    "PID a 1 kHz"
   ],
   [
    "Batería",
    "LiPo 2S 450 mAh, ≈ 25 min de pista"
   ],
   [
    "Masa",
    "≈ 120 g"
   ]
  ],
  "aprende": [
   "Leer una regleta de sensores y calcular la posición de la línea",
   "Calibrar mínimos y máximos de cada sensor",
   "Ajustar un PID real (Kp, Ki, Kd) y entender cada término",
   "Controlar motores con PWM y puente H",
   "Diseñar una PCB sencilla y fabricarla"
  ],
  "energia": "Cada N20 consume ≈ 70 mA en marcha y hasta 1,5 A bloqueado. El TB6612 admite 1,2 A continuos por canal (3,2 A de pico): suficiente si el robot no se atasca. 450 mAh dan unos 25 minutos de pruebas. Herramientas necesarias Soldador, estaño, destornillador pequeño.",
  "herramientas": "Soldador, estaño, destornillador pequeño.",
  "caja": [
   [
    "Arduino Nano compatible",
    1
   ],
   [
    "Driver de motores TB6612FNG",
    1
   ],
   [
    "Motor N20 6 V 600 rpm (reductora metálica)",
    2
   ],
   [
    "Ruedas N20 + rueda loca",
    1
   ],
   [
    "Regleta de 8 sensores IR (tipo QTR-8A)",
    1
   ],
   [
    "Batería LiPo 2S 450 mAh",
    1
   ],
   [
    "PCB del robot",
    1
   ],
   [
    "Chasis impreso en 3D (PLA, ~40 g)",
    1
   ],
   [
    "Interruptor, conectores y tornillería",
    1
   ],
   [
    "Caja y guía impresa",
    1
   ]
  ],
  "seguridad": "LiPo: no descargar por debajo de 3,3 V por celda; el código mide la tensión y para el robot. Cargar siempre vigilado.",
  "ampliaciones": [
   "Turbina de succión (tutorial «Siguelíneas PID II»)",
   "Encoders para mapear la pista",
   "Cambiar a ESP32 para telemetría Wi-Fi del PID"
  ],
  "tutorial": "Tutorial «Siguelíneas PID»"
 },
 {
  "id": "estacion",
  "nombre": "Estación de tierra LoRa",
  "nivel": "Intermedio",
  "modelo": "estacion",
  "intro": "Recibe la telemetría del satélite o del cohete por LoRa y apunta sola la antena Yagi con dos servos.",
  "specs": [
   [
    "Microcontrolador",
    "ESP32 (240 MHz, Wi-Fi y Bluetooth)"
   ],
   [
    "Radio",
    "LoRa SX1278 433 MHz, SF7–SF12, hasta −148 dBm"
   ],
   [
    "Antena",
    "Yagi de 7 elementos, ≈ 10 dBi"
   ],
   [
    "Seguimiento",
    "Pan-tilt con 2 servos MG996R, 0–180°"
   ],
   [
    "Pantalla",
    "OLED 0,96\" 128×64"
   ],
   [
    "Alcance",
    "5–15 km con línea de vista (SF10)"
   ],
   [
    "Alimentación",
    "Fuente 5 V 3 A"
   ],
   [
    "Salida de datos",
    "USB serie y página web por Wi-Fi"
   ]
  ],
  "aprende": [
   "Cómo funciona LoRa: factor de expansión, ancho de banda, RSSI y SNR",
   "Diseñar y construir una antena Yagi",
   "Calcular azimut y elevación a partir de dos posiciones GPS",
   "Controlar servos con precisión",
   "Servir una página web desde el ESP32"
  ],
  "energia": "Cada MG996R pide hasta 1,5 A en arranque: por eso la fuente es de 3 A y los servos se alimentan directos de ella, no del regulador del ESP32. El ESP32 y la radio consumen ≈ 150 mA. Herramientas necesarias Soldador, sierra para el listón, taladro.",
  "herramientas": "Soldador, sierra para el listón, taladro.",
  "caja": [
   [
    "ESP32 DevKitC (o compatible)",
    1
   ],
   [
    "Módulo LoRa Ra-02 433 MHz",
    1
   ],
   [
    "Material de antena Yagi 433 MHz (varilla y listón)",
    1
   ],
   [
    "Servo MG996R",
    2
   ],
   [
    "Soporte pan-tilt impreso en 3D",
    1
   ],
   [
    "Pantalla OLED 0,96\"",
    1
   ],
   [
    "Fuente de 5 V 3 A",
    1
   ],
   [
    "Cables y conectores",
    1
   ],
   [
    "Caja y guía impresa",
    1
   ]
  ],
  "seguridad": "433 MHz es banda ISM: hasta 10 mW PIRE y ciclo de trabajo del 10 %. Para más potencia hace falta licencia de radioaficionado (ver documento de licencias).",
  "ampliaciones": [
   "Amplificador de bajo ruido (LNA) para más alcance",
   "Rotor con motores paso a paso para antenas pesadas",
   "Recepción de satélites reales con SDR"
  ],
  "tutorial": "Tutoriales «Antenas y LoRa» y «Estación de tierra»"
 },
 {
  "id": "cansat",
  "nombre": "Satélite CanSat",
  "nivel": "Avanzado",
  "modelo": "cansat",
  "intro": "Satélite en una lata: presión, temperatura, actitud y GPS, todo enviado por LoRa y guardado en microSD.",
  "specs": [
   [
    "Formato",
    "Lata de 66 mm × 115 mm, ≤ 350 g (bases CanSat ESA)"
   ],
   [
    "Microcontrolador",
    "ESP32"
   ],
   [
    "Sensores",
    "BMP280, MPU-6050, GPS NEO-6M"
   ],
   [
    "Radio",
    "LoRa 433 MHz, 1 paquete/s"
   ],
   [
    "Registro",
    "microSD, 10 muestras/s"
   ],
   [
    "Batería",
    "LiPo 1S 1000 mAh, ≈ 4 h"
   ],
   [
    "Recuperación",
    "Paracaídas para 8–11 m/s"
   ],
   [
    "Masa",
    "≈ 230 g con estructura"
   ]
  ],
  "aprende": [
   "Integrar varios sensores y una radio en un volumen mínimo",
   "Diseñar el presupuesto de masa y energía de un satélite",
   "Calcular el paracaídas para una velocidad de descenso",
   "Formatear telemetría compacta (paquetes binarios con CRC)",
   "Trabajar como un equipo de misión espacial"
  ],
  "energia": "Consumo medio ≈ 180 mA (ESP32 80 mA con Wi-Fi apagado, GPS 45 mA, LoRa 40 mA medios). Con 1000 mAh dan ≈ 4–5 h: de sobra para la espera y el vuelo. Herramientas necesarias Soldador, estaño, impresora 3D (estructura).",
  "herramientas": "Soldador, estaño, impresora 3D (estructura).",
  "caja": [
   [
    "ESP32 DevKitC (o compatible)",
    1
   ],
   [
    "Barómetro BMP280",
    1
   ],
   [
    "Acelerómetro y giroscopio MPU-6050",
    1
   ],
   [
    "GPS u-blox NEO-6M con antena",
    1
   ],
   [
    "Módulo LoRa Ra-02 433 MHz + antena",
    1
   ],
   [
    "Módulo microSD + tarjeta de 8 GB",
    1
   ],
   [
    "LiPo 1S 1000 mAh + cargador TP4056",
    1
   ],
   [
    "Estructura de lata impresa (PETG)",
    1
   ],
   [
    "Paracaídas de tela",
    1
   ],
   [
    "Conectores y tornillería",
    1
   ],
   [
    "Caja y guía impresa",
    1
   ]
  ],
  "seguridad": "Respetar la masa máxima y lanzar solo en eventos autorizados (cohete o dron con operador registrado). La LiPo va protegida y sujeta: un golpe al aterrizar no puede soltarla.",
  "ampliaciones": [
   "Misión secundaria: cámara, sensor de CO₂ o de radiación",
   "Paracaídas guiado",
   "Pasar al formato CubeSat 1U del tutorial"
  ],
  "tutorial": "Tutorial «Satélite (CubeSat)»"
 },
 {
  "id": "micromouse",
  "nombre": "Laberinto (micromouse)",
  "nivel": "Avanzado",
  "modelo": "micromouse",
  "intro": "Robot que mapea y resuelve el laberinto: tres sensores de distancia y motores con encoder para contar casillas.",
  "specs": [
   [
    "Microcontrolador",
    "ESP32 (doble núcleo)"
   ],
   [
    "Sensores",
    "3 × VL53L0X ToF (hasta 2 m, ±3 %)"
   ],
   [
    "Motores",
    "2 × N20 300 rpm con encoder magnético (12 pulsos/vuelta)"
   ],
   [
    "Resolución",
    "≈ 0,03 mm por pulso en la rueda"
   ],
   [
    "Tamaño",
    "≈ 95 × 95 mm (casilla de 180 mm)"
   ],
   [
    "Algoritmo",
    "Relleno de inundación (flood fill)"
   ],
   [
    "Batería",
    "LiPo 2S 450 mAh, ≈ 30 min"
   ],
   [
    "Masa",
    "≈ 140 g"
   ]
  ],
  "aprende": [
   "Odometría con encoders e interrupciones",
   "Control de velocidad y de posición con PID",
   "Representar un laberinto en memoria y resolverlo con flood fill",
   "Varios sensores I2C con la misma dirección (XSHUT)",
   "Estrategia de exploración y carrera rápida"
  ],
  "energia": "Los VL53L0X consumen ≈ 20 mA cada uno al medir; el ESP32 ≈ 80 mA; los motores 100–300 mA en marcha. Total ≈ 0,5 A medios: 30 minutos de exploración por carga. Herramientas necesarias Soldador, estaño, destornillador pequeño.",
  "herramientas": "Soldador, estaño, destornillador pequeño.",
  "caja": [
   [
    "ESP32 DevKitC (o compatible)",
    1
   ],
   [
    "Driver TB6612FNG",
    1
   ],
   [
    "Motor N20 6 V 300 rpm con encoder",
    2
   ],
   [
    "Sensor de distancia VL53L0X",
    3
   ],
   [
    "Batería LiPo 2S 450 mAh",
    1
   ],
   [
    "Ruedas N20",
    1
   ],
   [
    "PCB del robot",
    1
   ],
   [
    "Chasis impreso en 3D (PLA)",
    1
   ],
   [
    "Conectores y tornillería",
    1
   ],
   [
    "Caja y guía impresa",
    1
   ]
  ],
  "seguridad": "Igual que el resto de robots con LiPo: corte por baja tensión y carga vigilada.",
  "ampliaciones": [
   "Cambiar los VL53L0X por Sharp analógicos",
   "Giroscopio para giros exactos",
   "Turbina de succión para curvas rápidas"
  ],
  "tutorial": "Tutorial de laberinto con relleno de inundación"
 },
 {
  "id": "minisumo",
  "nombre": "Minisumo 500 g",
  "nivel": "Avanzado",
  "modelo": "minisumo",
  "intro": "Robot de minisumo reglamentario con sensores de distancia ToF, cuchilla de acero y módulo de arranque.",
  "specs": [
   [
    "Categoría",
    "Minisumo: 10 × 10 cm, ≤ 500 g"
   ],
   [
    "Microcontrolador",
    "ATmega328P (Arduino Nano)"
   ],
   [
    "Sensores de rival",
    "2 × VL53L0X (hasta 80 cm en el dohyo)"
   ],
   [
    "Sensores de borde",
    "2 × QRE1113 en las esquinas delanteras"
   ],
   [
    "Motores",
    "2 × N20 6 V alta potencia"
   ],
   [
    "Arranque",
    "Módulo IR reglamentario (protocolo RC5)"
   ],
   [
    "Batería",
    "LiPo 2S 450 mAh"
   ],
   [
    "Masa",
    "≈ 480 g con lastre"
   ]
  ],
  "aprende": [
   "Máquina de estados de combate: buscar, atacar, esquivar el borde",
   "Prioridad de sensores (el borde manda sobre el rival)",
   "Tracción, centro de gravedad y lastre",
   "Cumplir un reglamento: medidas, peso y arranque",
   "Estrategias de salida y su elección antes del combate"
  ],
  "energia": "En empuje frente al rival los motores se acercan al bloqueo (≈ 1,5 A cada uno). El TB6612 aguanta 3,2 A de pico, pero se calienta: los combates duran 3 minutos y el driver lleva una pequeña zona de cobre de disipación. Herramientas necesarias Soldador, estaño, lima para la cuchilla.",
  "herramientas": "Soldador, estaño, lima para la cuchilla.",
  "caja": [
   [
    "Arduino Nano compatible",
    1
   ],
   [
    "Driver TB6612FNG",
    1
   ],
   [
    "Motor N20 6 V alta potencia",
    2
   ],
   [
    "Sensor de distancia VL53L0X",
    2
   ],
   [
    "Sensor de línea QRE1113",
    2
   ],
   [
    "Batería LiPo 2S 450 mAh",
    1
   ],
   [
    "Rueda de silicona",
    2
   ],
   [
    "Cuchilla de acero cortada a láser",
    1
   ],
   [
    "PCB del robot",
    1
   ],
   [
    "Chasis impreso en 3D (PETG)",
    1
   ],
   [
    "Módulo de arranque IR",
    1
   ],
   [
    "Conectores y tornillería",
    1
   ],
   [
    "Caja y guía impresa",
    1
   ]
  ],
  "seguridad": "La cuchilla corta: transportar el robot con protector. Cumplir siempre los 5 segundos de espera reglamentarios.",
  "ampliaciones": [
   "Motores Pololu HPCB originales",
   "Cuchilla con borde de acero templado",
   "Sensores laterales y traseros para defensa"
  ],
  "tutorial": "Tutorial de minisumo"
 },
 {
  "id": "antweight",
  "nombre": "Antweight 150 g",
  "nivel": "Combate",
  "modelo": "antweight",
  "intro": "Robot de combate de 150 g con cuña y elevador. La emisora no va incluida.",
  "specs": [
   [
    "Categoría",
    "Antweight 150 g (UK Ant Weight / CombatBots)"
   ],
   [
    "Control",
    "Radio 2,4 GHz AFHDS 2A (FlySky)"
   ],
   [
    "Electrónica",
    "Malenki Nano: receptor + 3 variadores"
   ],
   [
    "Tracción",
    "2 × N20 6 V 1000 rpm"
   ],
   [
    "Arma",
    "Cuña y elevador con un N20"
   ],
   [
    "Batería",
    "LiPo 2S 180 mAh, ≈ 3 combates"
   ],
   [
    "Chasis",
    "TPU impreso, absorbe impactos"
   ],
   [
    "Masa",
    "≈ 145 g"
   ]
  ],
  "aprende": [
   "Diseño para el impacto: materiales flexibles y uniones",
   "Radio control, mezclas de canales y failsafe",
   "Presupuesto de masa al gramo",
   "Mantenimiento entre combates",
   "Normas de seguridad en la arena"
  ],
  "energia": "Tres N20 de 1000 rpm pueden pedir 4 A bloqueados entre todos: la Malenki Nano admite ≈ 1,5 A por canal. Una LiPo de 180 mAh da para unos tres combates de 3 minutos. Herramientas necesarias Soldador, estaño, impresora 3D con TPU.",
  "herramientas": "Soldador, estaño, impresora 3D con TPU.",
  "caja": [
   [
    "Malenki Nano (variador + receptor)",
    1
   ],
   [
    "Motor N20 6 V 1000 rpm (tracción)",
    2
   ],
   [
    "Motor N20 para el elevador",
    1
   ],
   [
    "Batería LiPo 2S 180 mAh",
    1
   ],
   [
    "Chasis y ruedas impresos en TPU (~60 g)",
    1
   ],
   [
    "Interruptor, conectores JST y cables",
    1
   ],
   [
    "Caja y guía impresa",
    1
   ]
  ],
  "seguridad": "Solo en arena cerrada, con gafas y armado dentro de la arena. Interruptor de corte accesible desde fuera. La emisora no va incluida.",
  "ampliaciones": [
   "Arma activa (ver kit spinner)",
   "Chasis de policarbonato y titanio",
   "Telemetría de batería en la emisora"
  ],
  "tutorial": "Tutorial de robots de combate"
 },
 {
  "id": "spinner",
  "nombre": "Antweight spinner",
  "nivel": "Combate",
  "modelo": "spinner",
  "intro": "Antweight de 150 g con arma giratoria brushless. El más espectacular, y el que más cuidado pide.",
  "specs": [
   [
    "Categoría",
    "Antweight 150 g con arma giratoria"
   ],
   [
    "Control",
    "Radio 2,4 GHz AFHDS 2A"
   ],
   [
    "Tracción",
    "2 × N20 1000 rpm vía Malenki Nano"
   ],
   [
    "Arma",
    "Brushless 1806 750 kV + barra de acero"
   ],
   [
    "Velocidad del arma",
    "≈ 5000 rpm (2S, sin carga ≈ 5500 rpm)"
   ],
   [
    "Energía en el arma",
    "≈ 1,5–3 J según barra o disco"
   ],
   [
    "Batería",
    "LiPo 2S 300 mAh"
   ],
   [
    "Masa",
    "≈ 148 g"
   ]
  ],
  "aprende": [
   "Energía cinética de un arma: E = ½·I·ω²",
   "Motores brushless y variadores ESC",
   "Equilibrado de piezas giratorias",
   "Efecto giroscópico al girar el robot",
   "Seguridad con energías peligrosas"
  ],
  "energia": "El brushless pide 6–10 A al acelerar el arma: el ESC de 12 A y la LiPo de 300 mAh (≥ 30C) lo cubren. La tracción y el arma juntas dejan unos dos combates por carga. Herramientas necesarias Soldador, estaño, impresora 3D con TPU, llave para el arma.",
  "herramientas": "Soldador, estaño, impresora 3D con TPU, llave para el arma.",
  "caja": [
   [
    "Malenki Nano (variador + receptor)",
    1
   ],
   [
    "Motor N20 6 V 1000 rpm (tracción)",
    2
   ],
   [
    "Motor brushless 1806 para el arma",
    1
   ],
   [
    "Variador brushless 12 A",
    1
   ],
   [
    "Batería LiPo 2S 300 mAh",
    1
   ],
   [
    "Barra o disco de acero cortado a láser",
    1
   ],
   [
    "Chasis y ruedas impresos en TPU",
    1
   ],
   [
    "Conectores, interruptor y cables",
    1
   ],
   [
    "Caja y guía impresa",
    1
   ]
  ],
  "seguridad": "Arma peligrosa: armar solo dentro de la arena cerrada, con gafas y sin nadie cerca. Nunca encender en la mesa con la barra montada. La emisora no va incluida.",
  "ampliaciones": [
   "Disco de acero templado o titanio",
   "Motor 2204 para más energía",
   "Chasis de policarbonato"
  ],
  "tutorial": "Tutorial de robots de combate"
 }
];
