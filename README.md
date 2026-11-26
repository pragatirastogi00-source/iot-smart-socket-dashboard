# IoT Smart Socket Dashboard

An IoT-based Smart Socket Monitoring and Control Dashboard that enables users to monitor electrical parameters and manage socket status through a web-based interface.

## Technology Stack

### Frontend
- React.js
- Vite
- Tailwind CSS
- Recharts
- Lucide React

### Backend
- Python
- FastAPI
- REST APIs (HTTP communication)

### Hardware
- ESP8266 NodeMCU
- Voltage sensor
- Current sensor
- Temperature sensor

## Features

- Real-time sensor data monitoring.
- Voltage, current, power, and temperature display.
- Interactive dashboard.
- Socket status monitoring and control.
- Visual representation of sensor readings.
- Safety alerts and status indicators.

## System Architecture

ESP8266 and sensors → HTTP requests → FastAPI backend → React dashboard

## Running the Project

### 1. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

### 2. Start the Backend

Activate your Python virtual environment, then run:

```bash
uvicorn main:app --reload
```

The backend command assumes your FastAPI application entry point is `main.py`. Adjust it if your filename is different.