# ParkWise – Smart Parking Management System

An Arduino-based smart parking management system that automates vehicle entry and exit using IR sensors and a servo motor. It also provides a real-time web dashboard to monitor parking availability, gate status, and vehicle activity through USB serial communication.

## Project Overview

ParkWise is designed to simplify parking management by automating vehicle counting and gate operations.

The system uses two IR sensors to detect vehicle movement at the entrance and exit. An Arduino Uno processes the sensor inputs, updates the available parking count, controls the servo motor, and displays parking information on an LCD. A web-based dashboard receives status updates from the Arduino through USB serial communication.

## Features

- **Automatic Vehicle Detection:** Uses IR sensors to detect vehicle entry and exit.
- **Parking Slot Management:** Tracks available and occupied parking spaces.
- **Automatic Gate Control:** Uses an SG90 servo motor to open and close the parking gate.
- **LCD Display:** Displays parking availability and system status.
- **Web Dashboard:** Provides a dark-themed interface for monitoring parking information.
- **USB Serial Communication:** Transfers real-time status updates from Arduino to the browser.
- **Parking Full Detection:** Prevents vehicle entry when all parking spaces are occupied.
- **Event Monitoring:** Displays vehicle entry and exit events on the dashboard.

## Technologies Used

| Component | Technology |
|---|---|
| Programming Language | C++ |
| Microcontroller | Arduino Uno |
| Vehicle Detection | IR Sensors |
| Gate Control | SG90 Servo Motor |
| Display | LCD with I2C |
| Frontend | HTML, CSS, JavaScript |
| Communication | USB Serial Communication |
| Browser API | Web Serial API |

## Project Structure

```text
Smart-Parking-Management-System/
│
├── dashboard/
│   ├── index.html
│   ├── style.css
│   └── app.js
│
├── arduino/
│   └── SmartParking_USB.ino
│
└── README.md
```

## System Architecture

```text
       Entry IR Sensor
              |
              |
       Exit IR Sensor
              |
              v
         Arduino Uno
          (C++)
              |
       +------+------+ 
       |      |      |
       v      v      v
      LCD   Servo  USB Serial
                      |
                      v
                Web Dashboard
                      |
                      v
              Parking Information
```

### Working Principle

1. The entry and exit IR sensors detect vehicle movement.
2. The Arduino processes sensor signals and determines the vehicle's direction based on the sensor sequence.
3. The available parking count is updated.
4. The servo motor controls the entry/exit gate.
5. The LCD displays the current parking information.
6. The Arduino sends status messages through USB serial communication.
7. The browser receives and processes these messages using the Web Serial API.
8. The dashboard updates parking availability, gate status, and vehicle activity.

## Hardware Requirements

- Arduino Uno
- 2 IR Obstacle Detection Sensors
- SG90 Servo Motor
- 16x2 LCD with I2C module
- Breadboard
- Jumper Wires
- USB Cable
- Regulated 5V external power supply for the servo, if required

## Circuit Connections

| Hardware Component | Arduino Pin |
|---|---|
| Entry IR Sensor OUT | D2 |
| Exit IR Sensor OUT | D3 |
| SG90 Servo Signal | D4 |
| LCD SDA | A4 |
| LCD SCL | A5 |
| LCD VCC | 5V (suitable supply) |
| LCD GND | GND |

### Servo Motor Power Connection

- Red wire: Regulated 5V supply.
- Brown wire: GND.
- Orange/Yellow wire: Arduino D4.
- Connect the external power supply GND to Arduino GND to maintain a common ground.

**Important:** Avoid powering the SG90 servo directly from the Arduino Uno 5V pin if it causes board resets, servo jitter, or unstable USB communication. Use a regulated 5V supply with adequate current capacity.

## Software Setup and Execution

### 1. Upload the Arduino Program

1. Install and open Arduino IDE.
2. Open `arduino/SmartParking_USB.ino`.
3. Connect Arduino Uno to your computer using USB.
4. Select **Arduino Uno** under Tools → Board.
5. Select the correct COM port under Tools → Port.
6. Upload the sketch.

### 2. Start the Web Dashboard

Open a terminal inside the `dashboard` directory and execute:

```bash
python -m http.server 8000
```

### 3. Open the Dashboard

Open Google Chrome or Microsoft Edge and visit:

```text
http://localhost:8000
```

### 4. Connect Arduino

1. Click the **Connect Arduino** button.
2. Select the Arduino Uno COM port.
3. Allow the browser to access the serial port.
4. Test the entry and exit IR sensors.
5. Observe parking updates on the dashboard.

**Note:** Close Arduino IDE Serial Monitor and Serial Plotter before connecting through the browser because the serial port is normally available to only one application at a time.

Web Serial API requires a supported desktop browser such as Chrome or Edge and a secure context such as `localhost` or HTTPS. Opening the dashboard directly through a `file://` URL may not work.

## Serial Communication Protocol

The Arduino communicates with the dashboard at **9600 baud**.

Each message is newline-terminated.

| Serial Message | Description |
|---|---|
| `READY,4` | Indicates that the system has started with four available spaces. |
| `SLOTS,3` | Updates the available parking count. |
| `EVENT,ENTRY,1` | Indicates a vehicle entry event. |
| `EVENT,EXIT,1` | Indicates a vehicle exit event. |
| `GATE,OPEN` | Indicates that the gate has been commanded to open. |
| `GATE,CLOSED` | Indicates that the gate has been commanded to close. |
| `FULL` | Indicates that entry is blocked because parking is full. |

The browser reads and processes these messages to update the dashboard.

The Arduino remains responsible for controlling the LCD and servo motor. The browser does not send commands to control the servo.

## Important Implementation Notes

- The system uses two IR sensors positioned sequentially to determine vehicle movement direction.
- Confirm that the sensors output HIGH when clear and LOW when an object is detected. If the sensor modules behave differently, adjust the `DETECTED` configuration in the Arduino sketch.
- The direction-detection logic assumes that vehicles pass through the sensors in the correct sequence. Test the system with one vehicle at a time.
- The system maintains a parking slot count rather than independently detecting all four physical parking bays.
- The dashboard visualizes occupied spaces as the first N parking cards based on the count. It cannot identify the exact physical parking bay using only two entry/exit sensors.

## Future Enhancements

- Integrate individual sensors for each parking space.
- Add RFID-based vehicle identification.
- Implement cloud-based parking data storage.
- Add mobile notifications for parking availability.
- Introduce online parking reservation functionality.
- Add historical parking analytics and reports.

## Learning Outcomes

Through this project, I gained practical experience in:

- C++ programming and Arduino development.
- Sensor interfacing and hardware integration.
- State-based control logic.
- Servo motor and LCD interfacing.
- USB serial communication.
- JavaScript and Web Serial API.
- Developing a web dashboard for hardware monitoring.

## Author

**Pallavi S.**

Computer Science and Engineering

Dr. Ambedkar Institute of Technology, Bengaluru

---

**Project:** ParkWise – Smart Parking Management System