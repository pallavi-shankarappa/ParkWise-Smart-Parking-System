
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <Servo.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);
Servo myservo;

// Sensor and servo pins
const int IR1 = 2;       // Entry sensor
const int IR2 = 3;       // Exit sensor
const int SERVO_PIN = 4;

// Parking capacity
const int TOTAL_SLOTS = 4;
int Slot = TOTAL_SLOTS;

// Servo positions
const int OPEN_ANGLE = 0;
const int CLOSE_ANGLE = 100;

// Sensor settings
const int DETECTED = LOW;
const unsigned long SENSOR_DEBOUNCE_MS = 60;
const unsigned long CLEAR_TIME_MS = 300;

// Sensor stability variables
int stableIR1 = HIGH;
int stableIR2 = HIGH;

int lastRawIR1 = HIGH;
int lastRawIR2 = HIGH;

unsigned long lastChangeIR1 = 0;
unsigned long lastChangeIR2 = 0;

// State machine
enum State {
  WAITING,
  ENTRY_WAIT,
  EXIT_WAIT,
  WAIT_CLEAR,
  PARKING_FULL
};

State currentState = WAITING;

unsigned long clearStartTime = 0;
bool clearTimerStarted = false;

// Send slot count to dashboard
void sendSlots() {
  Serial.print("SLOTS,");
  Serial.println(Slot);
}

// LCD display
void displaySlots() {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("WELCOME!");
  lcd.setCursor(0, 1);
  lcd.print("Slot Left: ");
  lcd.print(Slot);
}

// Open gate
void openGate() {
  myservo.write(OPEN_ANGLE);
  Serial.println("GATE,OPEN");
}

// Close gate
void closeGate() {
  myservo.write(CLOSE_ANGLE);
  Serial.println("GATE,CLOSED");
}

// Update sensor with debounce
void updateSensor(
  int pin,
  int &stableState,
  int &lastRawState,
  unsigned long &lastChangeTime
) {
  int rawState = digitalRead(pin);

  if (rawState != lastRawState) {
    lastRawState = rawState;
    lastChangeTime = millis();
  }

  if (millis() - lastChangeTime >= SENSOR_DEBOUNCE_MS) {
    stableState = lastRawState;
  }
}

void setup() {
  Serial.begin(9600);

  pinMode(IR1, INPUT_PULLUP);
  pinMode(IR2, INPUT_PULLUP);

  stableIR1 = digitalRead(IR1);
  stableIR2 = digitalRead(IR2);

  lastRawIR1 = stableIR1;
  lastRawIR2 = stableIR2;

  lcd.init();
  lcd.backlight();

  myservo.attach(SERVO_PIN);
  closeGate();

  lcd.setCursor(0, 0);
  lcd.print("ARDUINO PARKING");
  lcd.setCursor(0, 1);
  lcd.print("SYSTEM STARTING");

  delay(2000);

  displaySlots();

  sendSlots();

  Serial.print("READY,");
  Serial.println(Slot);
}

void loop() {

  // Read both sensors
  updateSensor(
    IR1, stableIR1, lastRawIR1, lastChangeIR1
  );

  updateSensor(
    IR2, stableIR2, lastRawIR2, lastChangeIR2
  );

  bool entryDetected = (stableIR1 == DETECTED);
  bool exitDetected = (stableIR2 == DETECTED);

  switch (currentState) {

    // WAITING FOR VEHICLE
    case WAITING:

      if (entryDetected && !exitDetected) {

        if (Slot > 0) {
          openGate();

          lcd.clear();
          lcd.setCursor(0, 0);
          lcd.print("VEHICLE ENTERING");
          lcd.setCursor(0, 1);
          lcd.print("GATE OPEN");

          currentState = ENTRY_WAIT;
        }
        else {
          closeGate();

          lcd.clear();
          lcd.setCursor(0, 0);
          lcd.print("SORRY!");
          lcd.setCursor(0, 1);
          lcd.print("PARKING FULL");

          Serial.println("FULL");

          currentState = PARKING_FULL;
        }
      }

      else if (exitDetected && !entryDetected) {

        openGate();

        lcd.clear();
        lcd.setCursor(0, 0);
        lcd.print("VEHICLE EXITING");
        lcd.setCursor(0, 1);
        lcd.print("GATE OPEN");

        currentState = EXIT_WAIT;
      }

      break;

    // VEHICLE ENTERING
    case ENTRY_WAIT:

      if (exitDetected) {

        if (Slot > 0) {
          Slot--;
        }

        lcd.clear();
        lcd.setCursor(0, 0);
        lcd.print("VEHICLE ENTERED");
        lcd.setCursor(0, 1);
        lcd.print("Slot Left: ");
        lcd.print(Slot);

        sendSlots();

        Serial.print("EVENT,ENTRY,");
        Serial.println(TOTAL_SLOTS - Slot);

        currentState = WAIT_CLEAR;
        clearTimerStarted = false;
      }

      break;

    // VEHICLE EXITING
    case EXIT_WAIT:

      if (entryDetected) {

        if (Slot < TOTAL_SLOTS) {
          Slot++;
        }

        lcd.clear();
        lcd.setCursor(0, 0);
        lcd.print("VEHICLE EXITED");
        lcd.setCursor(0, 1);
        lcd.print("Slot Left: ");
        lcd.print(Slot);

        sendSlots();

        Serial.print("EVENT,EXIT,");
        Serial.println(TOTAL_SLOTS - Slot + 1);

        currentState = WAIT_CLEAR;
        clearTimerStarted = false;
      }

      break;

    // WAIT UNTIL BOTH SENSORS ARE CLEAR
    case WAIT_CLEAR:

      if (!entryDetected && !exitDetected) {

        if (!clearTimerStarted) {
          clearStartTime = millis();
          clearTimerStarted = true;
        }

        if (millis() - clearStartTime >= CLEAR_TIME_MS) {

          closeGate();

          currentState = WAITING;
          clearTimerStarted = false;

          displaySlots();
        }
      }
      else {
        clearTimerStarted = false;
      }

      break;

    // PARKING FULL
    case PARKING_FULL:

      if (!entryDetected && !exitDetected) {
        currentState = WAITING;
        displaySlots();
      }

      break;
  }

  delay(10);
}
