import { BleClient, dataViewToText, textToDataView } from '@capacitor-community/bluetooth-le';

// Custom unique Service UUID for FounderLink Zap
export const FOUNDERLINK_SERVICE_UUID = '1a2b3c4d-1111-2222-3333-4a5b6c7d8e9f';
const USER_ID_CHARACTERISTIC = '1a2b3c4d-1111-2222-3333-4a5b6c7d8e9e';

// Keep track of moving averages for RSSI smoothing
const rssiHistory: Record<string, number[]> = {};

/**
 * Calculates a Weighted Moving Average for an array of RSSI readings.
 * Recent readings are weighted heavier to make it feel responsive but stable.
 */
function calculateWMA(values: number[]): number {
  if (values.length === 0) return -100;
  let weightedSum = 0;
  let weightTotal = 0;
  for (let i = 0; i < values.length; i++) {
    const weight = i + 1; // Latest values have higher weight
    weightedSum += values[i] * weight;
    weightTotal += weight;
  }
  return weightedSum / weightTotal;
}

export type ScanResultCallback = (uid: string, smoothedRssi: number) => void;

import { toast } from 'sonner';

/**
 * Scans for devices broadcasting the FounderLink Service UUID.
 */
export async function startScanning(onDiscover: ScanResultCallback) {
  try {
    await BleClient.initialize();
    // We intentionally omit the services filter to scan EVERYTHING
    await BleClient.requestLEScan(
      {
        allowDuplicates: true,
      },
      (result) => {
        // Extract UID (Implementation varies based on whether it is in manufacturer data or local name)
        // For this architecture, we usually assume the UID is broadcasted in the name for simplicity of testing
        // or we connect briefly to read the characteristic.
        
        let targetUid = result.localName || result.device.name; 
        if (!targetUid) {
           // Help debug missing payloads
           onDiscover(`Unknown_MAC_${result.device.deviceId}`, result.rssi);
           return;
        }

        // Update RSSI history
        if (!rssiHistory[targetUid]) {
          rssiHistory[targetUid] = [];
        }
        
        rssiHistory[targetUid].push(result.rssi);
        if (rssiHistory[targetUid].length > 5) {
          rssiHistory[targetUid].shift(); // Keep only last 5 readings
        }

        const smoothedRssi = calculateWMA(rssiHistory[targetUid]);
        
        onDiscover(targetUid, smoothedRssi);
      }
    );
  } catch (error: any) {
    console.warn("BLE Scanning failed:", error);
    toast.error("BLE Scanning failed. Please enable Bluetooth/Location permissions.");
  }
}

/**
 * Stop scanning and advertising.
 */
export async function stopBle() {
  try {
    await BleClient.stopLEScan();
    // Clear history
    for (const key in rssiHistory) delete rssiHistory[key];
  } catch (e) {
    // ignore
  }
}


