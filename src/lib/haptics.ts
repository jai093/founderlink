import { Haptics, ImpactStyle } from '@capacitor/haptics';

export const triggerHeartbeat = async (rssi: number) => {
  try {
    // If really close, slight heavy pulse
    if (rssi > -50) {
      await Haptics.impact({ style: ImpactStyle.Medium });
    } else if (rssi > -70) {
      // Further away but detected
      await Haptics.impact({ style: ImpactStyle.Light });
    }
  } catch (e) {
    // Ignore, might be on web
  }
};

export const triggerSnap = async () => {
  try {
    await Haptics.impact({ style: ImpactStyle.Heavy });
    // Double pulse for completion effect
    setTimeout(() => {
      Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => {});
    }, 150);
  } catch (e) {
    // Ignore, might be on web
  }
};

export const triggerError = async () => {
  try {
    await Haptics.notification({ type: 'WARNING' as any });
  } catch (e) {
    // Ignore
  }
};
