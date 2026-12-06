/* English text for the kits (js/kits.js). Only loaded on en/tienda.html.
   "nivel" stays in Spanish because the level filter uses it; it is shown through NIVEL_EN. */
const NIVEL_EN = { "Iniciación": "Beginner", "Intermedio": "Intermediate", "Avanzado": "Advanced", "Combate": "Combat" };
const KITS_EN = {
  arduino: {
    nombre: "Arduino from scratch",
    intro: "Everything you need to follow the book on the website chapter by chapter, with no soldering.",
    specs: [["Board", "Arduino Uno compatible (ATmega328P, 16 MHz, 5 V)"], ["Power", "5 V USB from the computer"], ["Assembly", "Breadboard, no soldering"], ["Recommended age", "12 and up"], ["Time", "10 one-hour sessions (one chapter per session)"], ["Kit weight", "≈ 300 g boxed"]],
    aprende: ["Structure of a program: setup() and loop(), variables and functions", "Digital inputs (push buttons) and analogue inputs (potentiometer, LDR)", "Outputs: LED, PWM, buzzer and servo", "Measuring distance with ultrasound and timing without blocking using millis()", "State machines: the basis of any competition robot"],
    energia: "The Uno draws up to 500 mA from USB. The SG90 servo pulls 600–700 mA peaks when it starts: if the board resets when it moves, power the servo from 4 AA batteries with a common GND.",
    herramientas: "None: everything goes on the breadboard.",
    caja: ["Arduino Uno compatible board (CH340) + USB cable", "400-point breadboard", "40 dupont wires", "LEDs (20) and resistors (40)", "4 push buttons, potentiometer, buzzer and LDR", "SG90 servo", "HC-SR04 ultrasonic sensor", "Box and card with a QR code to the book"],
    seguridad: "No special risks. Don't short 5 V to GND; always use a resistor with LEDs.",
    ampliaciones: ["16×2 I2C LCD screen", "HC-05 Bluetooth module to control it from your phone", "Move on to the line-follower kit with the same code"],
    tutorial: "The book \"Arduino desde cero\" (in Spanish), chapter by chapter"
  },
  avionica: {
    nombre: "Rocket avionics",
    intro: "Flight computer: it measures altitude and acceleration, saves the data to microSD and deploys the parachute with a servo.",
    specs: [["Microcontroller", "ATmega328P (Arduino Nano), 16 MHz"], ["Sensors", "BMP280 barometer (±1 m relative), MPU-6050 IMU (±16 g, ±2000 °/s)"], ["Logging", "FAT32 microSD, 50 samples/s"], ["Recovery", "Micro servo that releases the nose cone at apogee"], ["Power", "2S 300 mAh LiPo → Nano regulator"], ["Endurance", "≈ 3 h waiting on the pad"], ["Mass", "≈ 45 g without battery, ≈ 65 g with it"], ["Minimum rocket diameter", "38 mm inside"]],
    aprende: ["Reading I2C and SPI sensors and fusing them", "Detecting lift-off, apogee and landing with a state machine", "Filtering altitude (moving average and complementary filter)", "Logging data at high rate to microSD", "Designing a reliable recovery system"],
    energia: "Average draw ≈ 60 mA (Nano 20 mA, SD 30 mA while writing, sensors 5 mA). 300 mAh gives about 3 useful hours on the pad plus the flight. The servo only acts once.",
    herramientas: "Soldering iron, solder and wire strippers.",
    caja: ["Arduino Nano compatible", "BMP280 barometer", "MPU-6050 accelerometer and gyroscope", "microSD module + 8 GB card", "Micro servo for the parachute", "Buzzer to find it", "2S 300 mAh LiPo battery", "Switch, connectors and perfboard", "Box and printed guide"],
    seguridad: "Charge the LiPo with a balance charger in a fireproof bag. The kit includes no pyrotechnic charges: for motorised rockets, follow the rules in the licences document (P1/P2 motors, AESA permit and NOTAM).",
    ampliaciones: ["Ra-02 LoRa module for live telemetry to the ground station kit", "GPS to recover the rocket", "Dual deployment (drogue + main) with a second servo"],
    tutorial: "Rocket tutorial"
  },
  siguelineas: {
    nombre: "PID line follower",
    intro: "The robot from the PID tutorial, ready for the track. You solder it in an afternoon.",
    specs: [["Microcontroller", "ATmega328P (Arduino Nano)"], ["Sensors", "Strip of 8 analogue IR sensors (QTR-8A)"], ["Motors", "2 × N20 6 V 600 rpm, metal gearbox"], ["Driver", "TB6612FNG, 1.2 A per channel"], ["Speed", "0.8–1.2 m/s with 32 mm wheels"], ["Control loop", "PID at 1 kHz"], ["Battery", "2S 450 mAh LiPo, ≈ 25 min on the track"], ["Mass", "≈ 120 g"]],
    aprende: ["Reading a sensor strip and calculating the line position", "Calibrating each sensor's minimum and maximum", "Tuning a real PID (Kp, Ki, Kd) and understanding each term", "Driving motors with PWM and an H-bridge", "Designing a simple PCB and having it made"],
    energia: "Each N20 draws ≈ 70 mA running and up to 1.5 A stalled. The TB6612 handles 1.2 A continuous per channel (3.2 A peak): enough if the robot doesn't get stuck. 450 mAh gives about 25 minutes of testing.",
    herramientas: "Soldering iron, solder, small screwdriver.",
    caja: ["Arduino Nano compatible", "TB6612FNG motor driver", "N20 6 V 600 rpm motor (metal gearbox)", "N20 wheels + caster", "Strip of 8 IR sensors (QTR-8A type)", "2S 450 mAh LiPo battery", "Robot PCB", "3D-printed chassis (PLA, ~40 g)", "Switch, connectors and screws", "Box and printed guide"],
    seguridad: "LiPo: don't discharge below 3.3 V per cell; the code measures the voltage and stops the robot. Always charge under supervision.",
    ampliaciones: ["Suction fan (\"Siguelíneas PID II\" tutorial)", "Encoders to map the track", "Switch to an ESP32 for Wi-Fi PID telemetry"],
    tutorial: "\"Siguelíneas PID\" tutorial"
  },
  estacion: {
    nombre: "LoRa ground station",
    intro: "It receives telemetry from the satellite or the rocket over LoRa and points its Yagi antenna on its own with two servos.",
    specs: [["Microcontroller", "ESP32 (240 MHz, Wi-Fi and Bluetooth)"], ["Radio", "LoRa SX1278 433 MHz, SF7–SF12, down to −148 dBm"], ["Antenna", "7-element Yagi, ≈ 10 dBi"], ["Tracking", "Pan-tilt with 2 MG996R servos, 0–180°"], ["Display", "0.96\" 128×64 OLED"], ["Range", "5–15 km line of sight (SF10)"], ["Power", "5 V 3 A supply"], ["Data output", "USB serial and a web page over Wi-Fi"]],
    aprende: ["How LoRa works: spreading factor, bandwidth, RSSI and SNR", "Designing and building a Yagi antenna", "Calculating azimuth and elevation from two GPS positions", "Controlling servos precisely", "Serving a web page from the ESP32"],
    energia: "Each MG996R pulls up to 1.5 A when starting: that is why the supply is 3 A and the servos are powered directly from it, not from the ESP32's regulator. The ESP32 and the radio draw ≈ 150 mA.",
    herramientas: "Soldering iron, saw for the wooden boom, drill.",
    caja: ["ESP32 DevKitC (or compatible)", "Ra-02 433 MHz LoRa module", "433 MHz Yagi antenna materials (rod and boom)", "MG996R servo", "3D-printed pan-tilt mount", "0.96\" OLED display", "5 V 3 A power supply", "Wires and connectors", "Box and printed guide"],
    seguridad: "433 MHz is an ISM band: up to 10 mW EIRP and a 10 % duty cycle. More power needs an amateur radio licence (see the licences document).",
    ampliaciones: ["Low-noise amplifier (LNA) for more range", "Stepper motor rotator for heavy antennas", "Receiving real satellites with an SDR"],
    tutorial: "\"Antenas y LoRa\" and \"Estación de tierra\" tutorials"
  },
  cansat: {
    nombre: "CanSat satellite",
    intro: "A satellite in a can: pressure, temperature, attitude and GPS, all sent over LoRa and saved to microSD.",
    specs: [["Format", "66 mm × 115 mm can, ≤ 350 g (ESA CanSat rules)"], ["Microcontroller", "ESP32"], ["Sensors", "BMP280, MPU-6050, NEO-6M GPS"], ["Radio", "LoRa 433 MHz, 1 packet/s"], ["Logging", "microSD, 10 samples/s"], ["Battery", "1S 1000 mAh LiPo, ≈ 4 h"], ["Recovery", "Parachute for 8–11 m/s"], ["Mass", "≈ 230 g with structure"]],
    aprende: ["Fitting several sensors and a radio into a minimal volume", "Designing a satellite's mass and power budget", "Sizing the parachute for a descent speed", "Formatting compact telemetry (binary packets with CRC)", "Working like a space mission team"],
    energia: "Average draw ≈ 180 mA (ESP32 80 mA with Wi-Fi off, GPS 45 mA, LoRa 40 mA average). 1000 mAh gives ≈ 4–5 h: plenty for the wait and the flight.",
    herramientas: "Soldering iron, solder, 3D printer (structure).",
    caja: ["ESP32 DevKitC (or compatible)", "BMP280 barometer", "MPU-6050 accelerometer and gyroscope", "u-blox NEO-6M GPS with antenna", "Ra-02 433 MHz LoRa module + antenna", "microSD module + 8 GB card", "1S 1000 mAh LiPo + TP4056 charger", "Printed can structure (PETG)", "Fabric parachute", "Connectors and screws", "Box and printed guide"],
    seguridad: "Respect the maximum mass and only launch at authorised events (rocket or drone with a registered operator). The LiPo is protected and secured: a hard landing can't knock it loose.",
    ampliaciones: ["Secondary mission: camera, CO₂ or radiation sensor", "Guided parachute", "Move on to the tutorial's 1U CubeSat format"],
    tutorial: "\"Satélite (CubeSat)\" tutorial"
  },
  micromouse: {
    nombre: "Maze (micromouse)",
    intro: "A robot that maps and solves the maze: three distance sensors and encoder motors to count cells.",
    specs: [["Microcontroller", "ESP32 (dual core)"], ["Sensors", "3 × VL53L0X ToF (up to 2 m, ±3 %)"], ["Motors", "2 × N20 300 rpm with magnetic encoder (12 pulses/rev)"], ["Resolution", "≈ 0.03 mm per pulse at the wheel"], ["Size", "≈ 95 × 95 mm (180 mm cell)"], ["Algorithm", "Flood fill"], ["Battery", "2S 450 mAh LiPo, ≈ 30 min"], ["Mass", "≈ 140 g"]],
    aprende: ["Odometry with encoders and interrupts", "Speed and position control with PID", "Representing a maze in memory and solving it with flood fill", "Several I2C sensors with the same address (XSHUT)", "Exploration strategy and the fast run"],
    energia: "The VL53L0X draw ≈ 20 mA each while measuring; the ESP32 ≈ 80 mA; the motors 100–300 mA running. Total ≈ 0.5 A average: 30 minutes of exploring per charge.",
    herramientas: "Soldering iron, solder, small screwdriver.",
    caja: ["ESP32 DevKitC (or compatible)", "TB6612FNG driver", "N20 6 V 300 rpm motor with encoder", "VL53L0X distance sensor", "2S 450 mAh LiPo battery", "N20 wheels", "Robot PCB", "3D-printed chassis (PLA)", "Connectors and screws", "Box and printed guide"],
    seguridad: "Same as the other LiPo robots: low-voltage cut-off and supervised charging.",
    ampliaciones: ["Swap the VL53L0X for analogue Sharp sensors", "Gyroscope for exact turns", "Suction fan for fast cornering"],
    tutorial: "Maze tutorial with flood fill"
  },
  minisumo: {
    nombre: "Minisumo 500 g",
    intro: "A rules-compliant minisumo robot with ToF distance sensors, a steel blade and a start module.",
    specs: [["Category", "Minisumo: 10 × 10 cm, ≤ 500 g"], ["Microcontroller", "ATmega328P (Arduino Nano)"], ["Opponent sensors", "2 × VL53L0X (up to 80 cm in the dohyo)"], ["Edge sensors", "2 × QRE1113 at the front corners"], ["Motors", "2 × high-power N20 6 V"], ["Start", "Rules-compliant IR module (RC5 protocol)"], ["Battery", "2S 450 mAh LiPo"], ["Mass", "≈ 480 g with ballast"]],
    aprende: ["Combat state machine: search, attack, avoid the edge", "Sensor priority (the edge overrides the opponent)", "Traction, centre of gravity and ballast", "Meeting the rules: size, weight and start", "Opening strategies and choosing one before the fight"],
    energia: "When pushing the opponent the motors get close to stall (≈ 1.5 A each). The TB6612 handles 3.2 A peak, but it heats up: fights last 3 minutes and the driver has a small copper area to dissipate heat.",
    herramientas: "Soldering iron, solder, file for the blade.",
    caja: ["Arduino Nano compatible", "TB6612FNG driver", "High-power N20 6 V motor", "VL53L0X distance sensor", "QRE1113 line sensor", "2S 450 mAh LiPo battery", "Silicone wheel", "Laser-cut steel blade", "Robot PCB", "3D-printed chassis (PETG)", "IR start module", "Connectors and screws", "Box and printed guide"],
    seguridad: "The blade is sharp: carry the robot with a guard. Always respect the mandatory 5-second wait.",
    ampliaciones: ["Original Pololu HPCB motors", "Blade with a hardened steel edge", "Side and rear sensors for defence"],
    tutorial: "Minisumo tutorial"
  },
  antweight: {
    nombre: "Antweight 150 g",
    intro: "A 150 g combat robot with a wedge and a lifter. The transmitter is not included.",
    specs: [["Category", "Antweight 150 g (UK Ant Weight / CombatBots)"], ["Control", "2.4 GHz AFHDS 2A radio (FlySky)"], ["Electronics", "Malenki Nano: receiver + 3 speed controllers"], ["Drive", "2 × N20 6 V 1000 rpm"], ["Weapon", "Wedge and lifter with an N20"], ["Battery", "2S 180 mAh LiPo, ≈ 3 fights"], ["Chassis", "Printed TPU, absorbs impacts"], ["Mass", "≈ 145 g"]],
    aprende: ["Designing for impact: flexible materials and joints", "Radio control, channel mixing and failsafe", "Mass budget down to the gram", "Maintenance between fights", "Arena safety rules"],
    energia: "Three 1000 rpm N20s can pull 4 A together when stalled: the Malenki Nano handles ≈ 1.5 A per channel. A 180 mAh LiPo lasts about three 3-minute fights.",
    herramientas: "Soldering iron, solder, 3D printer with TPU.",
    caja: ["Malenki Nano (speed controller + receiver)", "N20 6 V 1000 rpm motor (drive)", "N20 motor for the lifter", "2S 180 mAh LiPo battery", "Chassis and wheels printed in TPU (~60 g)", "Switch, JST connectors and wires", "Box and printed guide"],
    seguridad: "Only in a closed arena, with safety glasses, and armed inside the arena. Kill switch reachable from outside. The transmitter is not included.",
    ampliaciones: ["Active weapon (see the spinner kit)", "Polycarbonate and titanium chassis", "Battery telemetry on the transmitter"],
    tutorial: "Combat robot tutorial"
  },
  spinner: {
    nombre: "Antweight spinner",
    intro: "A 150 g antweight with a brushless spinning weapon. The most spectacular one, and the one that needs the most care.",
    specs: [["Category", "Antweight 150 g with a spinning weapon"], ["Control", "2.4 GHz AFHDS 2A radio"], ["Drive", "2 × N20 1000 rpm via Malenki Nano"], ["Weapon", "1806 750 kV brushless + steel bar"], ["Weapon speed", "≈ 5000 rpm (2S, ≈ 5500 rpm unloaded)"], ["Weapon energy", "≈ 1.5–3 J depending on bar or disc"], ["Battery", "2S 300 mAh LiPo"], ["Mass", "≈ 148 g"]],
    aprende: ["Kinetic energy of a weapon: E = ½·I·ω²", "Brushless motors and ESCs", "Balancing spinning parts", "Gyroscopic effect when turning the robot", "Safety with dangerous energies"],
    energia: "The brushless motor pulls 6–10 A while spinning up the weapon: the 12 A ESC and the 300 mAh LiPo (≥ 30C) cover it. Drive and weapon together leave about two fights per charge.",
    herramientas: "Soldering iron, solder, 3D printer with TPU, wrench for the weapon.",
    caja: ["Malenki Nano (speed controller + receiver)", "N20 6 V 1000 rpm motor (drive)", "1806 brushless motor for the weapon", "12 A brushless speed controller", "2S 300 mAh LiPo battery", "Laser-cut steel bar or disc", "Chassis and wheels printed in TPU", "Connectors, switch and wires", "Box and printed guide"],
    seguridad: "Dangerous weapon: arm it only inside the closed arena, with safety glasses and nobody nearby. Never power it on the table with the bar fitted. The transmitter is not included.",
    ampliaciones: ["Hardened steel or titanium disc", "2204 motor for more energy", "Polycarbonate chassis"],
    tutorial: "Combat robot tutorial"
  }
};
if (document.documentElement.lang === "en" && typeof KITS !== "undefined") {
  KITS.forEach((k) => {
    const en = KITS_EN[k.id];
    if (!en) return;
    // la caja conserva las unidades de kits.js; solo cambian los nombres
    const caja = k.caja.map(([n, u], i) => [en.caja[i] || n, u]);
    Object.assign(k, en, { caja });
  });
}
