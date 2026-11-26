import React, { useState, useEffect, useCallback } from 'react';

import {
  Zap,
  Thermometer,
  Activity,
  Gauge,
  Wifi,
  WifiOff,
  AlertTriangle,
  CheckCircle2,
  Power,
  ShieldCheck,
  ShieldAlert,
  RefreshCw,
  Bell,
  BellOff
} from 'lucide-react';

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';


// ==========================================
// BACKEND
// ==========================================

// Frontend and backend run on the same laptop.
const API_BASE ='http://10.72.64.69:8000';


export default function App() {

  // ========================================
  // SENSOR DATA
  // ========================================

  const [telemetry, setTelemetry] = useState({

    temperature: 0,

    current: 0,

    voltage: 0,

    status: 'WAITING',

    red_led: false,

    green_led: false,

    yellow_led: false,

    alarm_acknowledged: false,

    main_switch: false,

    timestamp: null

  });


  // ========================================
  // CONNECTION
  // ========================================

  const [connected, setConnected] = useState(false);

  const [lastUpdated, setLastUpdated] = useState(null);


  // ========================================
  // MAIN SWITCH
  // ========================================

  const [mainSwitch, setMainSwitch] = useState(false);

  const [switchLoading, setSwitchLoading] = useState(false);


  // ========================================
  // NOTIFICATION
  // ========================================

  const [notification, setNotification] = useState(null);

  const [ackLoading, setAckLoading] = useState(false);


  // ========================================
  // CHART HISTORY
  // ========================================

  const [history, setHistory] = useState([]);


  // ========================================
  // FETCH SENSOR DATA
  // ========================================

  const fetchSensorData = useCallback(async () => {

    try {

      const response = await fetch(
        `${API_BASE}/latest-data`
      );

      if (!response.ok) {
        throw new Error('Backend unavailable');
      }

      const data = await response.json();


      setTelemetry({

        temperature: data.temperature ?? 0,

        current: data.current ?? 0,

        voltage: data.voltage ?? 0,

        status: (data.status || 'WAITING').toUpperCase(),

        red_led: !!data.red_led,

        green_led: !!data.green_led,

        yellow_led: !!data.yellow_led,

        alarm_acknowledged: !!data.alarm_acknowledged,

        main_switch: !!data.main_switch,

        timestamp: data.timestamp

      });


      setMainSwitch(!!data.main_switch);

      setConnected(true);

      setLastUpdated(Date.now());


      // Update graph history

      if (data.timestamp) {

        setHistory(prev => {

          const point = {

            time: new Date(
              data.timestamp
            ).toLocaleTimeString(),

            temperature: data.temperature ?? 0,

            current: data.current ?? 0,

            voltage: data.voltage ?? 0

          };

          return [...prev, point].slice(-30);

        });

      }


    } catch (error) {

      console.error('Backend error:', error);

      setConnected(false);

    }

  }, []);


  // Poll every 2 seconds

  useEffect(() => {

    fetchSensorData();

    const interval = setInterval(
      fetchSensorData,
      2000
    );

    return () => clearInterval(interval);

  }, [fetchSensorData]);


  // ========================================
  // MAIN SWITCH CONTROL
  // ========================================

  const handleMainSwitch = async () => {

    if (switchLoading || !connected) {
      return;
    }

    setSwitchLoading(true);

    try {

      const targetState = !mainSwitch;

      const response = await fetch(
        `${API_BASE}/main-switch`,
        {
          method: 'POST',

          headers: {
            'Content-Type': 'application/json'
          },

          body: JSON.stringify({
            on: targetState
          })
        }
      );


      if (!response.ok) {
        throw new Error('Switch command failed');
      }


      setMainSwitch(targetState);


      // Refresh sensor/LED state
      setTimeout(fetchSensorData, 500);


    } catch (error) {

      console.error(error);

      alert('Unable to communicate with backend.');

    } finally {

      setSwitchLoading(false);

    }

  };


  // ========================================
  // ACKNOWLEDGE RED LED
  // ========================================

  const handleAcknowledgeAlarm = async () => {

    if (ackLoading) return;

    setAckLoading(true);

    try {

      const response = await fetch(
        `${API_BASE}/acknowledge-alarm`,
        {
          method: 'POST'
        }
      );


      const result = await response.json();


      if (!response.ok || !result.acknowledged) {

        throw new Error(
          result.message || 'Unable to acknowledge alarm'
        );

      }


      await fetchSensorData();


    } catch (error) {

      console.error(error);

      alert(error.message || 'Unable to acknowledge alarm.');

    } finally {

      setAckLoading(false);

    }

  };


  // ========================================
  // SYSTEM STATES
  // ========================================

  const isAbnormal =
    telemetry.status === 'ABNORMAL';

  const isNormal =
    telemetry.status === 'NORMAL';


  // ========================================
  // DASHBOARD
  // ========================================

  return (

    <div className="min-h-screen bg-slate-950 text-white">

      {/* ================================== */}
      {/* HEADER */}
      {/* ================================== */}

      <header className="bg-slate-900 border-b border-slate-800 px-6 py-5">

        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">

          <div className="flex items-center gap-3">

            <div className="bg-cyan-600 p-3 rounded-xl">

              <Zap size={25} />

            </div>

            <div>

              <h1 className="text-xl font-bold">

                Smart Switch

              </h1>

              <p className="text-xs text-slate-400">

                ESP8266 IoT Smart Socket Dashboard

              </p>

            </div>

          </div>


          <div
            className={`flex items-center gap-2 px-4 py-2 rounded-xl border ${
              connected
                ? 'bg-emerald-950 border-emerald-500/40'
                : 'bg-rose-950 border-rose-500/40'
            }`}
          >

            {connected ? (
              <Wifi className="text-emerald-400" />
            ) : (
              <WifiOff className="text-rose-400" />
            )}

            <span className="text-sm font-semibold">

              {connected
                ? 'ESP8266 CONNECTED'
                : 'DISCONNECTED'}

            </span>

          </div>

        </div>

      </header>


      {/* ================================== */}
      {/* MAIN CONTENT */}
      {/* ================================== */}

      <main className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">


        {/* ================================== */}
        {/* ABNORMAL NOTIFICATION */}
        {/* ================================== */}

        {isAbnormal && (

          <section className="bg-rose-950/60 border-2 border-rose-500 rounded-2xl p-5 shadow-xl shadow-rose-950/30">

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">

              <div className="flex gap-4">

                <div className="bg-rose-500 p-3 rounded-xl h-fit">

                  <AlertTriangle size={30} />

                </div>

                <div>

                  <h2 className="text-xl font-bold text-rose-300">

                    ABNORMAL CONDITIONS DETECTED!

                  </h2>

                  <p className="text-sm text-rose-200 mt-2">

                    The ESP8266 has detected an abnormal sensor condition.

                    The Green and Yellow LEDs have been switched OFF.

                  </p>

                  <div className="mt-3 text-sm text-rose-100 space-y-1">

                    <p>
                      Temperature: {telemetry.temperature.toFixed(1)} °C
                    </p>

                    <p>
                      Current sensor output: {telemetry.current.toFixed(3)} V
                    </p>

                    <p>
                      Voltage sensor output: {telemetry.voltage.toFixed(3)} V
                    </p>

                  </div>

                </div>

              </div>


              {/* RED LED ACKNOWLEDGEMENT */}

              <div className="w-full sm:w-auto">

                {telemetry.alarm_acknowledged ? (

                  <div className="bg-slate-900 border border-rose-500/40 rounded-xl px-5 py-4 text-center">

                    <BellOff className="mx-auto mb-2 text-rose-300" />

                    <p className="font-bold text-rose-200">

                      RED LED ACKNOWLEDGED

                    </p>

                    <p className="text-xs text-slate-400 mt-1">

                      Abnormal condition is still active.

                    </p>

                  </div>

                ) : (

                  <button
                    onClick={handleAcknowledgeAlarm}
                    disabled={ackLoading}
                    className="w-full sm:w-auto bg-rose-500 hover:bg-rose-400 text-white font-bold px-5 py-4 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50"
                  >

                    <BellOff size={20} />

                    {ackLoading
                      ? 'Processing...'
                      : 'TURN OFF RED LED'}

                  </button>

                )}

              </div>

            </div>

          </section>

        )}


        {/* ================================== */}
        {/* NORMAL STATUS */}
        {/* ================================== */}

        {!isAbnormal && (

          <section
            className={`rounded-2xl border p-5 flex items-center gap-4 ${
              isNormal
                ? 'bg-emerald-950/40 border-emerald-500/40'
                : 'bg-slate-900 border-slate-700'
            }`}
          >

            <div className="p-3 rounded-xl bg-emerald-500/20">

              {isNormal ? (
                <ShieldCheck className="text-emerald-400" size={27} />
              ) : (
                <Activity className="text-slate-400" size={27} />
              )}

            </div>

            <div>

              <h2 className="font-bold text-lg">

                {isNormal
                  ? 'SYSTEM NORMAL'
                  : 'WAITING FOR SENSOR DATA'}

              </h2>

              <p className="text-sm text-slate-400">

                {isNormal
                  ? 'All monitored conditions are within configured limits.'
                  : 'Waiting for the ESP8266 to send sensor readings.'}

              </p>

            </div>

          </section>

        )}


        {/* ================================== */}
        {/* MAIN SWITCH */}
        {/* ================================== */}

        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6">

          <div className="flex flex-col md:flex-row items-center justify-between gap-6">

            <div>

              <h2 className="text-xl font-bold">

                Main Switch Control

              </h2>

              <p className="text-sm text-slate-400 mt-2">

                Turn ON to activate the Yellow LED.

                The Green LED indicates normal system conditions.

              </p>

            </div>


            <div className="flex items-center gap-5">

              <span
                className={`font-bold ${
                  mainSwitch
                    ? 'text-emerald-400'
                    : 'text-slate-400'
                }`}
              >

                {mainSwitch ? 'ON' : 'OFF'}

              </span>


              <button
                onClick={handleMainSwitch}
                disabled={!connected || switchLoading}
                aria-label="Main switch"
                aria-pressed={mainSwitch}
                className={`relative w-20 h-11 rounded-full transition-all duration-300 ${
                  mainSwitch
                    ? 'bg-emerald-500'
                    : 'bg-slate-700'
                } disabled:opacity-50`}
              >

                <span
                  className={`absolute top-1 w-9 h-9 bg-white rounded-full shadow-md transition-all duration-300 ${
                    mainSwitch
                      ? 'left-10'
                      : 'left-1'
                  }`}
                />

              </button>

            </div>

          </div>


          {isAbnormal && (

            <p className="mt-4 text-xs text-rose-300">

              Safety override active: the Yellow LED remains OFF until
              the abnormal condition is resolved.

            </p>

          )}

        </section>


        {/* ================================== */}
        {/* SENSOR READINGS */}
        {/* ================================== */}

        <section>

          <h2 className="text-lg font-bold mb-4">

            Live Sensor Readings

          </h2>


          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">


            {/* TEMPERATURE */}

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">

              <div className="flex justify-between">

                <div>

                  <p className="text-xs text-slate-400 uppercase">

                    Temperature

                  </p>

                  <p className="text-3xl font-bold mt-3">

                    {telemetry.temperature.toFixed(1)} °C

                  </p>

                </div>

                <Thermometer
                  size={28}
                  className="text-rose-400"
                />

              </div>

              <p className="text-xs text-slate-500 mt-4">

                DHT11 Sensor

              </p>

            </div>


            {/* CURRENT */}

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">

              <div className="flex justify-between">

                <div>

                  <p className="text-xs text-slate-400 uppercase">

                    Current Sensor Output

                  </p>

                  <p className="text-3xl font-bold mt-3">

                    {telemetry.current.toFixed(3)} V

                  </p>

                </div>

                <Activity
                  size={28}
                  className="text-cyan-400"
                />

              </div>

              <p className="text-xs text-slate-500 mt-4">

                ADS1115 Channel A0

              </p>

            </div>


            {/* VOLTAGE */}

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">

              <div className="flex justify-between">

                <div>

                  <p className="text-xs text-slate-400 uppercase">

                    Voltage Sensor Output

                  </p>

                  <p className="text-3xl font-bold mt-3">

                    {telemetry.voltage.toFixed(3)} V

                  </p>

                </div>

                <Gauge
                  size={28}
                  className="text-blue-400"
                />

              </div>

              <p className="text-xs text-slate-500 mt-4">

                ADS1115 Channel A1

              </p>

            </div>

          </div>

        </section>


        {/* ================================== */}
        {/* HARDWARE LED STATUS */}
        {/* ================================== */}

        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5">

          <h2 className="text-lg font-bold mb-5">

            Hardware LED Status

          </h2>


          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">


            {/* RED */}

            <div className="flex items-center gap-3">

              <span
                className={`w-5 h-5 rounded-full ${
                  telemetry.red_led
                    ? 'bg-red-500 shadow-lg shadow-red-500/50'
                    : 'bg-slate-700'
                }`}
              />

              <div>

                <p className="font-semibold">
                  Red LED
                </p>

                <p className="text-xs text-slate-400">
                  D3 — {telemetry.red_led ? 'ON' : 'OFF'}
                </p>

              </div>

            </div>


            {/* GREEN */}

            <div className="flex items-center gap-3">

              <span
                className={`w-5 h-5 rounded-full ${
                  telemetry.green_led
                    ? 'bg-green-500 shadow-lg shadow-green-500/50'
                    : 'bg-slate-700'
                }`}
              />

              <div>

                <p className="font-semibold">
                  Green LED
                </p>

                <p className="text-xs text-slate-400">
                  D7 — {telemetry.green_led ? 'ON' : 'OFF'}
                </p>

              </div>

            </div>


            {/* YELLOW */}

            <div className="flex items-center gap-3">

              <span
                className={`w-5 h-5 rounded-full ${
                  telemetry.yellow_led
                    ? 'bg-yellow-400 shadow-lg shadow-yellow-400/50'
                    : 'bg-slate-700'
                }`}
              />

              <div>

                <p className="font-semibold">
                  Yellow LED
                </p>

                <p className="text-xs text-slate-400">
                  D8 — {telemetry.yellow_led ? 'ON' : 'OFF'}
                </p>

              </div>

            </div>

          </div>

        </section>


        {/* ================================== */}
        {/* CHARTS */}
        {/* ================================== */}

        <section>

          <h2 className="text-lg font-bold mb-4">

            Sensor Monitoring History

          </h2>


          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">


            {/* TEMPERATURE */}

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">

              <h3 className="font-semibold mb-4">

                Temperature History

              </h3>

              <div className="h-64">

                <ResponsiveContainer width="100%" height="100%">

                  <LineChart data={history}>

                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#334155"
                    />

                    <XAxis
                      dataKey="time"
                      stroke="#94a3b8"
                      tick={{ fontSize: 10 }}
                    />

                    <YAxis
                      stroke="#94a3b8"
                      tick={{ fontSize: 10 }}
                    />

                    <Tooltip />

                    <Line
                      dataKey="temperature"
                      stroke="#fb7185"
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive={false}
                    />

                  </LineChart>

                </ResponsiveContainer>

              </div>

            </div>


            {/* CURRENT */}

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">

              <h3 className="font-semibold mb-4">

                Current Sensor Output History

              </h3>

              <div className="h-64">

                <ResponsiveContainer width="100%" height="100%">

                  <LineChart data={history}>

                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#334155"
                    />

                    <XAxis
                      dataKey="time"
                      stroke="#94a3b8"
                      tick={{ fontSize: 10 }}
                    />

                    <YAxis
                      stroke="#94a3b8"
                      tick={{ fontSize: 10 }}
                    />

                    <Tooltip />

                    <Line
                      dataKey="current"
                      stroke="#22d3ee"
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive={false}
                    />

                  </LineChart>

                </ResponsiveContainer>

              </div>

            </div>


            {/* VOLTAGE */}

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 lg:col-span-2">

              <h3 className="font-semibold mb-4">

                Voltage Sensor Output History

              </h3>

              <div className="h-64">

                <ResponsiveContainer width="100%" height="100%">

                  <LineChart data={history}>

                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#334155"
                    />

                    <XAxis
                      dataKey="time"
                      stroke="#94a3b8"
                      tick={{ fontSize: 10 }}
                    />

                    <YAxis
                      stroke="#94a3b8"
                      tick={{ fontSize: 10 }}
                    />

                    <Tooltip />

                    <Line
                      dataKey="voltage"
                      stroke="#60a5fa"
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive={false}
                    />

                  </LineChart>

                </ResponsiveContainer>

              </div>

            </div>

          </div>

        </section>


        {/* ================================== */}
        {/* FOOTER */}
        {/* ================================== */}

        <footer className="text-center text-xs text-slate-500 py-5">

          IoT Smart Energy Monitoring System

          <br />

          ESP8266 | DHT11 | ADS1115 | FastAPI | React

        </footer>


      </main>

    </div>

  );

}